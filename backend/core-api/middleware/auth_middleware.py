"""
backend/core-api/middleware/auth_middleware.py
Multi-Tenant Authentication, Central RBAC Authorization, and Module Entitlement Middleware.
"""
from __future__ import annotations

import json
import logging
import os
import secrets
import uuid
from typing import Callable, Dict, Optional, Set, Tuple

import jwt
from fastapi import HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from database_adapter import get_unified_connection

logger = logging.getLogger("AuthMiddleware")

_ENV         = os.getenv("ENVIRONMENT", "development").strip().lower()
_IS_PROD     = _ENV in {"production", "staging"}

_KNOWN_WEAK_DEFAULTS = {
    "tradewolf-super-secret-system-key-for-jwt-signing-2026",
    "tradewolf-os-super-secret-production-grade-key-2026",
    "tradewolf-super-secret-jwt-hmac-key-change-in-production",
    "tw-internal-worker-hmac-2026",
}

_raw_jwt = os.getenv("JWT_SECRET_KEY", "").strip()
_raw_worker = os.getenv("INTERNAL_WORKER_SECRET", "").strip()

if _IS_PROD:
    _failed = []
    if len(_raw_jwt) < 32 or _raw_jwt in _KNOWN_WEAK_DEFAULTS:
        logger.critical("FATAL: JWT_SECRET_KEY is missing, weak, or default in PRODUCTION/STAGING.")
        _failed.append("JWT_SECRET_KEY")
    if len(_raw_worker) < 32 or _raw_worker in _KNOWN_WEAK_DEFAULTS:
        logger.critical("FATAL: INTERNAL_WORKER_SECRET is missing, weak, or default in PRODUCTION/STAGING.")
        _failed.append("INTERNAL_WORKER_SECRET")
    if _failed:
        raise RuntimeError(
            f"SECURITY HALT: Production/staging server refuses to start without strong secrets. "
            f"Set {', '.join(_failed)} environment variables (>=32 random chars)."
        )
    JWT_SECRET_KEY = _raw_jwt
    INTERNAL_WORKER_SECRET = _raw_worker
else:
    JWT_SECRET_KEY = _raw_jwt if (_raw_jwt and _raw_jwt not in _KNOWN_WEAK_DEFAULTS) else secrets.token_urlsafe(48)
    INTERNAL_WORKER_SECRET = _raw_worker if (_raw_worker and _raw_worker not in _KNOWN_WEAK_DEFAULTS) else secrets.token_urlsafe(48)

JWT_ALGORITHM = "HS256"
DEFAULT_FALLBACK_ORG_ID = "00000000-0000-0000-0000-000000000001"


STRICT_PROTECTED_PREFIXES: Tuple[str, ...] = (
    "/api/v1/health-score",
    "/api/v1/ai-saved-you",
    "/api/v1/approvals",
    "/api/v1/sales/invoices",
)

ROLE_FORBIDDEN_PERMISSIONS: Dict[str, Set[str]] = {
    "ASSISTANT_VIEWER": {
        "inventory.adjust", "inventory.create", "orders.create",
        "invoices.create", "approvals.resolve", "payments.initiate", "finance.write",
    },
    "CTO_IT_ADMIN": {
        "invoices.create", "payments.initiate", "hr.payroll.manage", "finance.write",
    },
    "SALES_EXECUTIVE": {
        "approvals.resolve", "payments.refund", "hr.payroll.manage",
    },
    "INVENTORY_OFFICER": {
        "approvals.resolve", "payments.initiate", "invoices.create",
    },
}

ROUTE_POLICY_MAP: Tuple[Tuple[str, Set[str], str, str], ...] = (
    ("/api/v1/scanner/commit-inventory", {"POST"},           "inventory.adjust",   "smart_scanner"),
    ("/api/v1/scanner/",                 {"POST"},           "inventory.create",   "smart_scanner"),
    ("/api/v1/sales/invoices",           {"POST"},           "invoices.create",    "digital_invoicing"),
    ("/api/v1/approvals/",               {"POST"},           "approvals.resolve",  "governance_approvals"),
    ("/api/v1/orders",                   {"POST","PUT","DELETE"}, "orders.create", "order_ledger"),
    ("/api/v1/market/",                  {"GET","POST"},     "market.read",        "market_intelligence"),
    ("/api/v1/suppliers/",               {"GET","POST"},     "suppliers.read",     "supplier_radar"),
    ("/api/v1/analytics/",               {"GET","POST"},     "analytics.read",     "business_analytics"),
    ("/api/v1/risk/",                    {"GET","POST"},     "risk.simulate",      "risk_simulator"),
    ("/api/v1/validator/",               {"POST"},           "strategy.validate",  "idea_validator"),
)

MODULE_ALIASES: Dict[str, Set[str]] = {
    "smart_scanner": {"smart_scanner", "ai.smart_memo_scanner", "commerce.inventory_stock"},
    "digital_invoicing": {"digital_invoicing", "services.projects_billing", "invoicing"},
    "governance_approvals": {"governance_approvals", "security.aegis_baseline", "core.command_center"},
    "order_ledger": {"order_ledger", "commerce.baki_ledger", "orders"},
    "market_intelligence": {"market_intelligence", "ai.live_market_terminal", "market"},
    "supplier_radar": {"supplier_radar", "ai.supplier_trust_radar", "suppliers"},
    "business_analytics": {"business_analytics", "analytics", "core.command_center"},
    "risk_simulator": {"risk_simulator", "ai.capital_risk_shield", "risk"},
    "idea_validator": {"idea_validator", "strategy.validate", "validator"},
}


def enforce_rbac_and_entitlement(request: Request) -> None:
    path   = request.url.path
    method = request.method.upper()

    token_org_id   = getattr(request.state, "token_org_id", None)
    header_org_id  = request.headers.get("X-Org-ID")
    if token_org_id and header_org_id and header_org_id.strip() != token_org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"CROSS_TENANT_IDOR_BLOCKED: Token org_id '{token_org_id}' does not match X-Org-ID '{header_org_id}'.",
        )

    # Strictly derive actor_role from verified JWT state, deny-by-default
    # X-Actor-Role header is completely ignored to prevent privilege escalation (F1 / CWE-269/284)
    actor_role = (
        getattr(request.state, "role", None)
        or "ASSISTANT_VIEWER"
    ).strip().upper()

    effective_org_id = (
        token_org_id
        or (header_org_id.strip() if header_org_id else None)
        or getattr(request.state, "org_id", DEFAULT_FALLBACK_ORG_ID)
    )

    for prefix, methods, req_perm, req_module in ROUTE_POLICY_MAP:
        if path.startswith(prefix) and method in methods:
            forbidden_perms = ROLE_FORBIDDEN_PERMISSIONS.get(actor_role, set())
            if req_perm in forbidden_perms:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"RBAC_PERMISSION_DENIED (PRIVILEGE_ESCALATION_BLOCKED): Role '{actor_role}' is not authorized for '{req_perm}' on {path}.",
                )

            disabled_header = request.headers.get("X-Disabled-Modules", "")
            if disabled_header:
                disabled_set = {m.strip() for m in disabled_header.split(",") if m.strip()}
                if req_module in disabled_set:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"MODULE_ENTITLEMENT_DENIED: Module '{req_module}' is disabled for organization '{effective_org_id}'.",
                    )

            try:
                conn = get_unified_connection()
                row  = conn.execute(
                    "SELECT enabled_modules FROM tenant_workspaces WHERE org_id = ?",
                    (effective_org_id,),
                ).fetchone()
                conn.close()
                if row and row["enabled_modules"]:
                    mods = json.loads(row["enabled_modules"])
                    if isinstance(mods, list) and len(mods) > 0:
                        aliases = MODULE_ALIASES.get(req_module, {req_module})
                        allowed = ("*" in mods) or any(m in mods for m in aliases) or (req_module in mods)
                        if not allowed:
                            raise HTTPException(
                                status_code=status.HTTP_403_FORBIDDEN,
                                detail=f"MODULE_ENTITLEMENT_DENIED: Organization '{effective_org_id}' lacks entitlement for module '{req_module}'.",
                            )
            except HTTPException:
                raise
            except Exception as db_err:
                logger.error(
                    "AUTH_ENGINE_UNAVAILABLE: Module entitlement DB check failed for org=%s: %s",
                    effective_org_id, db_err,
                )
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="AUTH_ENGINE_UNAVAILABLE: Authorization service temporarily unavailable. Request denied for safety.",
                )
            break


class TenantContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        path = request.url.path

        # ── Stage 0: Passthrough (OPTIONS, docs, healthz, static) ──────────
        if (
            request.method == "OPTIONS"
            or path in {"/healthz", "/docs", "/openapi.json", "/redoc"}
            or path.startswith("/docs")
            or path.startswith("/static")
        ):
            return await call_next(request)

        # ── Stage 1: Extract auth inputs ────────────────────────────────────
        auth_header          = request.headers.get("Authorization")
        explicit_org_header  = request.headers.get("X-Org-ID")
        worker_key_header    = request.headers.get("X-Internal-Worker-Key")
        require_strict_bearer = (
            request.headers.get("X-Enforce-Bearer-Only", "").lower() == "true"
            or os.getenv("ENFORCE_STRICT_BEARER", "false").lower() == "true"
        )

        # ── Stage 2: Initialise resolved state (MUST be before any use) ────
        resolved_org_id:  Optional[str] = None
        resolved_user_id: Optional[str] = None
        # Deny-by-default: unauthenticated requests strictly default to least privilege ASSISTANT_VIEWER
        resolved_role:    str           = "ASSISTANT_VIEWER"
        token_org_id:     Optional[str] = None
        token_role:       Optional[str] = None

        # ── Stage 3: Bearer JWT ─────────────────────────────────────────────
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload        = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
                resolved_org_id  = payload.get("org_id")
                token_org_id     = resolved_org_id
                resolved_user_id = payload.get("sub")
                token_role       = payload.get("role", "OWNER_FOUNDER")
                resolved_role    = token_role

                # ── Session & Membership Revocation Check ──
                from database_adapter import is_session_revoked, get_server_side_membership
                token_jti = payload.get("jti")
                if is_session_revoked(resolved_user_id, resolved_org_id, token_jti):
                    return JSONResponse(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        content={"error": "SESSION_REVOKED", "message": "Session or organization membership has been revoked."},
                    )

                db_mem = get_server_side_membership(resolved_user_id, resolved_org_id)
                if db_mem:
                    if not db_mem.get("is_active"):
                        return JSONResponse(
                            status_code=status.HTTP_403_FORBIDDEN,
                            content={"error": "MEMBERSHIP_DEACTIVATED", "message": "User membership in this organization is deactivated."},
                        )
                    resolved_role = db_mem.get("role_key", resolved_role)

                if (
                    explicit_org_header
                    and resolved_org_id
                    and explicit_org_header.strip() != resolved_org_id
                ):
                    return JSONResponse(
                        status_code=status.HTTP_403_FORBIDDEN,
                        content={
                            "error": "CROSS_TENANT_IDOR_BLOCKED",
                            "message": (
                                f"Security violation: Token org_id '{resolved_org_id}' "
                                f"does not match header X-Org-ID '{explicit_org_header.strip()}'."
                            ),
                        },
                    )
            except jwt.ExpiredSignatureError:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"error": "AUTH_EXPIRED", "message": "Authentication session has expired."},
                )
            except jwt.InvalidTokenError:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"error": "INVALID_TOKEN", "message": "Malformed or invalid Bearer token."},
                )

        # ── Stage 4: X-Org-ID header (internal workers) ─────────────────────
        elif explicit_org_header:
            try:
                parsed_uuid = uuid.UUID(explicit_org_header.strip())
                if worker_key_header is not None and not secrets.compare_digest(
                    worker_key_header, INTERNAL_WORKER_SECRET
                ):
                    return JSONResponse(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        content={"error": "INVALID_WORKER_KEY", "message": "Invalid internal worker authentication key."},
                    )
                if require_strict_bearer and not (
                    worker_key_header
                    and secrets.compare_digest(worker_key_header, INTERNAL_WORKER_SECRET)
                ):
                    return JSONResponse(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        content={
                            "error": "BEARER_TOKEN_REQUIRED",
                            "message": "Unauthenticated X-Org-ID header is blocked without Bearer JWT or Worker Key.",
                        },
                    )
                resolved_org_id  = str(parsed_uuid)
                resolved_user_id = "internal-service-worker"
                if worker_key_header and secrets.compare_digest(worker_key_header, INTERNAL_WORKER_SECRET):
                    resolved_role = "OWNER_FOUNDER"
            except ValueError:
                return JSONResponse(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    content={"error": "INVALID_ORG_ID", "message": "X-Org-ID must be a valid UUID."},
                )

        # ── Stage 5: Strict protected prefix gate ───────────────────────────
        if any(path.startswith(p) for p in STRICT_PROTECTED_PREFIXES):
            if not resolved_org_id:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={
                        "error": "UNAUTHORIZED_TENANT",
                        "message": "Missing valid Bearer JWT or authenticated tenant context.",
                    },
                )

        # ── Stage 6: Populate request.state for downstream handlers ─────────
        request.state.org_id       = resolved_org_id or DEFAULT_FALLBACK_ORG_ID
        request.state.token_org_id = token_org_id
        request.state.token_role   = token_role
        request.state.user_id      = resolved_user_id or "anonymous-tenant-user"
        request.state.role         = resolved_role

        # ── Stage 7: RBAC + module entitlement ──────────────────────────────
        try:
            enforce_rbac_and_entitlement(request)
        except HTTPException as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={"detail": exc.detail, "error": "POLICY_ENFORCEMENT_BLOCK"},
            )

        # ── Stage 8: Forward and inject X-Tenant-Context ────────────────────
        response = await call_next(request)
        if resolved_org_id:
            response.headers["X-Tenant-Context"] = resolved_org_id
        return response

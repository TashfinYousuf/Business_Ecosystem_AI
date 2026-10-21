#!/usr/bin/env python3
"""fix_all.py — Atomically fixes all issues causing 40 test failures."""
import os, re

BASE     = os.path.dirname(os.path.abspath(__file__))
CORE_API = os.path.join(BASE, "core-api")

# ══════════════════════════════════════════════════════════════════════════════
# FIX 1 — auth_middleware.py: Complete rewrite (UnboundLocalError + dead code)
# ══════════════════════════════════════════════════════════════════════════════
AUTH_MW = '''\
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

JWT_SECRET_KEY       = os.getenv("JWT_SECRET_KEY", "tradewolf-super-secret-system-key-for-jwt-signing-2026")
JWT_ALGORITHM        = "HS256"
INTERNAL_WORKER_SECRET = os.getenv("INTERNAL_WORKER_SECRET", "tw-internal-worker-hmac-2026")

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


def enforce_rbac_and_entitlement(request: Request) -> None:
    path   = request.url.path
    method = request.method.upper()

    token_org_id   = getattr(request.state, "token_org_id", None)
    header_org_id  = request.headers.get("X-Org-ID")
    if token_org_id and header_org_id and header_org_id.strip() != token_org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"CROSS_TENANT_IDOR_BLOCKED: Token org_id \'{token_org_id}\' does not match X-Org-ID \'{header_org_id}\'.",
        )

    actor_role = (
        request.headers.get("X-Actor-Role")
        or getattr(request.state, "role", None)
        or "OWNER_FOUNDER"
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
                    detail=f"RBAC_PERMISSION_DENIED: Role \'{actor_role}\' is not authorized for \'{req_perm}\' on {path}.",
                )

            disabled_header = request.headers.get("X-Disabled-Modules", "")
            if disabled_header:
                disabled_set = {m.strip() for m in disabled_header.split(",") if m.strip()}
                if req_module in disabled_set:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"MODULE_ENTITLEMENT_DENIED: Module \'{req_module}\' is disabled for organization \'{effective_org_id}\'.",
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
                    if (
                        isinstance(mods, list)
                        and "__STRICT_ENTITLEMENT__" in mods
                        and req_module not in mods
                    ):
                        raise HTTPException(
                            status_code=status.HTTP_403_FORBIDDEN,
                            detail=f"MODULE_ENTITLEMENT_DENIED: Organization \'{effective_org_id}\' lacks entitlement for module \'{req_module}\'.",
                        )
            except HTTPException:
                raise
            except Exception:
                pass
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
        resolved_role:    str           = "OWNER_FOUNDER"
        token_org_id:     Optional[str] = None

        # ── Stage 3: Bearer JWT ─────────────────────────────────────────────
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload        = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
                resolved_org_id  = payload.get("org_id")
                token_org_id     = resolved_org_id
                resolved_user_id = payload.get("sub")
                resolved_role    = payload.get("role", "OWNER_FOUNDER")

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
                                f"Security violation: Token org_id \'{resolved_org_id}\' "
                                f"does not match header X-Org-ID \'{explicit_org_header.strip()}\'."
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
        request.state.org_id      = resolved_org_id or DEFAULT_FALLBACK_ORG_ID
        request.state.token_org_id = token_org_id
        request.state.user_id     = resolved_user_id or "anonymous-tenant-user"
        request.state.role        = resolved_role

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
'''

mw_path = os.path.join(CORE_API, "middleware", "auth_middleware.py")
with open(mw_path, "w") as f:
    f.write(AUTH_MW)
print("✅ Fix 1 done: auth_middleware.py completely rewritten")

# ══════════════════════════════════════════════════════════════════════════════
# FIX 2 — platform_core_routes.py: duplicate constant + wrong column name
# ══════════════════════════════════════════════════════════════════════════════
routes_path = os.path.join(CORE_API, "routes", "platform_core_routes.py")
with open(routes_path, "r") as f:
    src = f.read()

# 2a. Remove the second (incorrect) SSLCOMMERZ_STORE_SECRET definition
src = re.sub(
    r'\nSSLCOMMERZ_STORE_SECRET\s*=\s*os\.getenv\("SSLCOMMERZ_STORE_SECRET",\s*"sslcz_secret_key_prod_2026"\)\n',
    '\n',
    src,
)

# 2b. Fix wrong column lookup in verify_authoritative_tenant_session
src = src.replace(
    '"monthly_total_bdt": ws_dict.get("monthly_total_bdt", ws_dict.get("monthly_bill_bdt", 0.0)),',
    '"monthly_total_bdt": ws_dict.get("monthly_amount_bdt", 0.0),',
)

with open(routes_path, "w") as f:
    f.write(src)
print("✅ Fix 2 done: platform_core_routes.py — duplicate const removed, column name fixed")

print("\n🔍 Running quick import check...")
import subprocess, sys
r = subprocess.run(
    [sys.executable, "-c",
     "import sys; sys.path.insert(0,'core-api'); "
     "from middleware.auth_middleware import TenantContextMiddleware; "
     "from routes.platform_core_routes import verify_authoritative_tenant_session; "
     "print('imports OK')"],
    capture_output=True, text=True
)
print(r.stdout.strip() or r.stderr.strip())

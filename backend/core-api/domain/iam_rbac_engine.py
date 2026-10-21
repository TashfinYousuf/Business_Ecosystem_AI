"""
backend/core-api/domain/iam_rbac_engine.py
Enterprise-Grade Identity and Access Management (IAM), Scoped RBAC/ABAC,
Maker-Checker Separation of Duties, and Instant Block Enforcement Engine.
"""

from __future__ import annotations

import hashlib
import hmac
import logging
import os
import secrets
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set

logger = logging.getLogger("EnterpriseIAM")


class InstantBlockException(PermissionError):
    """Raised immediately when a user or agent attempts an unauthorized or out-of-scope action."""
    def __init__(self, code: str, message: str, audit_metadata: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.audit_metadata = audit_metadata or {}


# Canonical Permission Registry across Operate, Grow, Connect, Automate, and Security
CANONICAL_PERMISSIONS: Set[str] = {
    "core.dashboard.read",
    "orders.read",
    "orders.create",
    "orders.update",
    "orders.cancel",
    "pos.operate",
    "kitchen.operate",
    "inventory.read",
    "inventory.adjust",
    "manufacturing.bom.manage",
    "finance.read",
    "finance.export",
    "payments.initiate",
    "payments.approve",
    "customers.dues.read",
    "customers.dues.remind",
    "suppliers.read",
    "suppliers.vet",
    "projects.manage",
    "hr.employees.read",
    "hr.payroll.manage",
    "users.invite",
    "users.roles.manage",
    "organization.settings.manage",
    "modules.entitlements.manage",
    "agents.execute",
    "agents.approve_hitl",
    "agents.manage",
    "security.incidents.read",
    "security.policies.manage",
    "security.kill_switch.trigger",
}


# 12 Enterprise & SME Role Templates (Aligned with Master Plan Section 4.2)
ROLE_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "OWNER_FOUNDER": {
        "title_bn": "মালিক / প্রতিষ্ঠাতা (Owner/Founder)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 100_000_000.0,
        "permissions": CANONICAL_PERMISSIONS,
    },
    "CEO_MD": {
        "title_bn": "সিইও / ব্যবস্থাপনা পরিচালক (CEO/MD)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 50_000_000.0,
        "permissions": CANONICAL_PERMISSIONS - {"organization.settings.manage"},
    },
    "CFO_FINANCE_LEAD": {
        "title_bn": "সিএফও / প্রধান অর্থ কর্মকর্তা (CFO)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 10_000_000.0,
        "permissions": {
            "core.dashboard.read", "finance.read", "finance.export",
            "payments.initiate", "payments.approve", "customers.dues.read",
            "customers.dues.remind", "orders.read", "inventory.read", "agents.approve_hitl",
        },
    },
    "ACCOUNTANT": {
        "title_bn": "হিসাবরক্ষক (Accountant)",
        "default_scope": "ASSIGNED_BRANCH",
        "max_approval_limit_bdt": 0.0,  # Can initiate drafts, cannot approve high-risk payments
        "permissions": {
            "core.dashboard.read", "finance.read", "payments.initiate",
            "customers.dues.read", "orders.read", "orders.create",
        },
    },
    "COO_OPERATIONS_MANAGER": {
        "title_bn": "অপারেশনস ম্যানেজার (COO/Ops Manager)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 2_000_000.0,
        "permissions": {
            "core.dashboard.read", "orders.read", "orders.create", "orders.update",
            "inventory.read", "inventory.adjust", "suppliers.read", "suppliers.vet",
            "pos.operate", "kitchen.operate", "manufacturing.bom.manage", "agents.execute",
        },
    },
    "HR_MANAGER": {
        "title_bn": "এইচআর ম্যানেজার (HR Manager)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 500_000.0,
        "permissions": {
            "core.dashboard.read", "hr.employees.read", "hr.payroll.manage", "users.invite",
        },
    },
    "CTO_IT_ADMIN": {
        "title_bn": "সিটিও / আইটি অ্যাডমিন (CTO/Tech Specialist)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 0.0,  # Strictly isolated from treasury/HR payroll approvals
        "permissions": {
            "core.dashboard.read", "agents.execute", "agents.manage",
            "security.incidents.read", "projects.manage",
        },
    },
    "SECURITY_ADMIN": {
        "title_bn": "সিকিউরিটি অ্যাডমিনিস্ট্রেটর (AEGIS Admin)",
        "default_scope": "ORGANIZATION",
        "max_approval_limit_bdt": 0.0,
        "permissions": {
            "core.dashboard.read", "security.incidents.read",
            "security.policies.manage", "security.kill_switch.trigger",
        },
    },
    "BRANCH_MANAGER": {
        "title_bn": "শাখা ব্যবস্থাপক (Branch Manager)",
        "default_scope": "ASSIGNED_BRANCH",
        "max_approval_limit_bdt": 200_000.0,
        "permissions": {
            "core.dashboard.read", "orders.read", "orders.create", "orders.update",
            "pos.operate", "kitchen.operate", "inventory.read", "inventory.adjust",
            "customers.dues.read", "customers.dues.remind",
        },
    },
    "SALES_EXECUTIVE": {
        "title_bn": "সেলস এক্সিকিউটিভ / ক্যাশিয়ার",
        "default_scope": "ASSIGNED_BRANCH",
        "max_approval_limit_bdt": 0.0,
        "permissions": {
            "core.dashboard.read", "orders.read", "orders.create",
            "pos.operate", "customers.dues.read",
        },
    },
    "INVENTORY_OFFICER": {
        "title_bn": "স্টোর কিপার / ইনভেন্টরি অফিসার",
        "default_scope": "ASSIGNED_BRANCH",
        "max_approval_limit_bdt": 0.0,
        "permissions": {
            "core.dashboard.read", "inventory.read", "inventory.adjust", "suppliers.read",
        },
    },
    "ASSISTANT_VIEWER": {
        "title_bn": "অ্যাসিস্ট্যান্ট / ভিউয়ার (Read-Only)",
        "default_scope": "ASSIGNED_RECORDS",
        "max_approval_limit_bdt": 0.0,
        "permissions": {
            "core.dashboard.read", "orders.read", "inventory.read",
        },
    },
}


@dataclass
class OrganizationMembership:
    user_id: str
    org_id: str
    role_key: str
    assigned_branch_ids: Set[str] = field(default_factory=set)
    custom_granted_permissions: Set[str] = field(default_factory=set)
    custom_revoked_permissions: Set[str] = field(default_factory=set)
    is_active: bool = True


@dataclass
class AuditChainEntry:
    event_id: str
    timestamp: str
    org_id: str
    actor_id: str
    action: str
    decision: str  # "ALLOW" or "DENY_INSTANT_BLOCK"
    reason: str
    prev_hash: str
    entry_hmac: str


class EnterpriseIAMEngine:
    """
    Enforces multi-tenant membership, role permissions, branch scopes,
    Maker-Checker separation of duties, and tamper-evident hash-chained auditing.
    """

    def __init__(self, environment: str = "production"):
        self.environment = environment.lower()
        self._memberships: Dict[str, OrganizationMembership] = {}
        self._revoked_sessions: Set[str] = set()
        self._audit_chain: List[AuditChainEntry] = []
        self._hmac_secret = os.getenv("AEGIS_LEDGER_HMAC_KEY", "aegis-x-sentinel-tamper-proof-key-2026").encode()

    def register_membership(self, membership: OrganizationMembership) -> None:
        """Binds a user identity to a specific organization with a role and branch scope."""
        if membership.role_key not in ROLE_TEMPLATES:
            raise ValueError(f"Unknown role template: {membership.role_key}")
        key = f"{membership.user_id}:{membership.org_id}"
        self._memberships[key] = membership

        # Persist to database for multi-node / restart durability
        try:
            import json
            from database_adapter import get_db_session
            now_iso = datetime.now(timezone.utc).isoformat()
            mem_id = f"mem-{membership.user_id[:8]}-{membership.org_id[:8]}"
            with get_db_session() as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO organization_memberships 
                    (membership_id, org_id, user_id, role_key, assigned_branch_ids, custom_granted_permissions, custom_revoked_permissions, is_active, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT(user_id, org_id) DO UPDATE SET
                    role_key = excluded.role_key,
                    is_active = excluded.is_active,
                    updated_at = excluded.updated_at;
                    """,
                    (
                        mem_id, membership.org_id, membership.user_id, membership.role_key,
                        json.dumps(list(membership.assigned_branch_ids)),
                        json.dumps(list(membership.custom_granted_permissions)),
                        json.dumps(list(membership.custom_revoked_permissions)),
                        1 if membership.is_active else 0,
                        now_iso, now_iso,
                    ),
                )
        except Exception as e:
            logger.debug("Database membership sync skipped or using memory: %s", str(e))

    def revoke_user_access_instantly(self, user_id: str, org_id: str, reason: str = "ADMIN_REVOCATION") -> None:
        """Immediately disables membership and records persistent revocation in database."""
        key = f"{user_id}:{org_id}"
        self._revoked_sessions.add(key)
        if key in self._memberships:
            self._memberships[key].is_active = False

        try:
            from database_adapter import revoke_user_membership_or_session
            revoke_user_membership_or_session(user_id, org_id, reason=reason, revoked_by="ADMIN")
        except Exception as e:
            logger.debug("Database revocation sync skipped: %s", str(e))

        self._append_audit_event(org_id, "SYSTEM_ADMIN", "REVOKE_MEMBERSHIP", "DENY_INSTANT_BLOCK", f"Revoked {user_id}: {reason}")

    def resolve_effective_permissions(self, user_id: str, org_id: str) -> Set[str]:
        """Computes net effective permissions combining role template and explicit overrides."""
        key = f"{user_id}:{org_id}"
        membership = self._memberships.get(key)
        if not membership or not membership.is_active or key in self._revoked_sessions:
            return set()

        template = ROLE_TEMPLATES.get(membership.role_key, {})
        base_perms = set(template.get("permissions", set()))
        effective = (base_perms | membership.custom_granted_permissions) - membership.custom_revoked_permissions
        return effective

    def authorize_action(
        self,
        user_id: str,
        target_org_id: str,
        required_permission: str,
        target_branch_id: Optional[str] = None,
        enabled_org_modules: Optional[Set[str]] = None,
        required_module: Optional[str] = None,
        transaction_amount_bdt: Optional[float] = None,
        initiated_by_user_id: Optional[str] = None,
    ) -> bool:
        """
        5-Layer Policy Enforcement & Instant Block Engine:
        1. Active Session & Org Membership check (Cross-tenant isolation)
        2. Module Entitlement check (Dynamic stack enforcement)
        3. Explicit Capability Permission check
        4. Branch/Resource Scope check
        5. Maker-Checker (Separation of Duties) & ABAC Amount Threshold check
        """
        key = f"{user_id}:{target_org_id}"

        # 1. Check Session Revocation & Cross-Tenant Membership
        if key in self._revoked_sessions:
            self._append_audit_event(target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", "REVOKED_SESSION")
            raise InstantBlockException("INSTANT_BLOCK_REVOKED", "Access revoked immediately by administrator.")

        # Check persistent database revocation
        try:
            from database_adapter import is_session_revoked
            if is_session_revoked(user_id, target_org_id):
                self._revoked_sessions.add(key)
                self._append_audit_event(target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", "REVOKED_SESSION_PERSISTENT")
                raise InstantBlockException("INSTANT_BLOCK_REVOKED", "Access revoked immediately by administrator.")
        except InstantBlockException:
            raise
        except Exception:
            pass

        membership = self._memberships.get(key)
        if not membership:
            # Fallback check against persistent database
            try:
                import json
                from database_adapter import get_server_side_membership
                db_mem = get_server_side_membership(user_id, target_org_id)
                if db_mem and db_mem.get("is_active"):
                    role = db_mem.get("role_key", "OWNER_FOUNDER")
                    branches = set(json.loads(db_mem.get("assigned_branch_ids") or "[]"))
                    granted = set(json.loads(db_mem.get("custom_granted_permissions") or "[]"))
                    revoked = set(json.loads(db_mem.get("custom_revoked_permissions") or "[]"))
                    membership = OrganizationMembership(
                        user_id=user_id,
                        org_id=target_org_id,
                        role_key=role,
                        assigned_branch_ids=branches,
                        custom_granted_permissions=granted,
                        custom_revoked_permissions=revoked,
                        is_active=bool(db_mem.get("is_active")),
                    )
                    self._memberships[key] = membership
            except Exception:
                pass

        if not membership or not membership.is_active:
            self._append_audit_event(target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", "CROSS_TENANT_OR_NO_MEMBERSHIP")
            raise InstantBlockException(
                "INSTANT_BLOCK_TENANT_ISOLATION",
                f"User '{user_id}' has no active membership in organization '{target_org_id}'.",
            )

        # 2. Check Module Entitlement (If module is disabled in customer's stack, deny API call)
        if required_module and enabled_org_modules is not None:
            if required_module not in enabled_org_modules:
                self._append_audit_event(target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", f"MODULE_DISABLED:{required_module}")
                raise InstantBlockException(
                    "INSTANT_BLOCK_MODULE_DISABLED",
                    f"Module '{required_module}' is not enabled in this organization's subscription stack.",
                )

        # 3. Check Role Permission Capability
        effective_perms = self.resolve_effective_permissions(user_id, target_org_id)
        if required_permission not in effective_perms:
            self._append_audit_event(
                target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", f"MISSING_PERMISSION:{membership.role_key}"
            )
            raise InstantBlockException(
                "INSTANT_BLOCK_UNAUTHORIZED_ROLE",
                f"Role '{membership.role_key}' is strictly blocked from executing '{required_permission}'.",
            )

        # 4. Check Branch Scope Boundary
        template = ROLE_TEMPLATES[membership.role_key]
        scope_type = template["default_scope"]
        if scope_type == "ASSIGNED_BRANCH" and target_branch_id:
            if target_branch_id not in membership.assigned_branch_ids:
                self._append_audit_event(
                    target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", f"OUT_OF_BRANCH_SCOPE:{target_branch_id}"
                )
                raise InstantBlockException(
                    "INSTANT_BLOCK_BRANCH_SCOPE",
                    f"User is restricted to branches {membership.assigned_branch_ids}, blocked from '{target_branch_id}'.",
                )

        # 5. Check Maker-Checker Separation of Duties & ABAC Financial Thresholds
        if required_permission == "payments.approve":
            if initiated_by_user_id and initiated_by_user_id == user_id and membership.role_key != "OWNER_FOUNDER":
                self._append_audit_event(
                    target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", "MAKER_CHECKER_VIOLATION"
                )
                raise InstantBlockException(
                    "INSTANT_BLOCK_SEPARATION_OF_DUTIES",
                    "Separation of Duties violation: Initiator cannot self-approve this payment.",
                )

            if transaction_amount_bdt is not None:
                max_limit = float(template.get("max_approval_limit_bdt", 0.0))
                if transaction_amount_bdt > max_limit:
                    self._append_audit_event(
                        target_org_id, user_id, required_permission, "DENY_INSTANT_BLOCK", f"ABAC_LIMIT_EXCEEDED:{transaction_amount_bdt}"
                    )
                    raise InstantBlockException(
                        "INSTANT_BLOCK_ABAC_THRESHOLD",
                        f"Transaction amount ৳{transaction_amount_bdt:,.2f} exceeds role approval limit of ৳{max_limit:,.2f}.",
                    )

        self._append_audit_event(target_org_id, user_id, required_permission, "ALLOW", "AUTHORIZED")
        return True

    def verify_otp_challenge(self, provided_otp: str, expected_cryptographic_otp: str) -> bool:
        """
        Enforces Non-Negotiable Rule #1: No fixed '1234' OTP allowed in any environment.
        """
        if provided_otp == "1234":
            raise InstantBlockException(
                "SECURITY_POLICY_VIOLATION",
                "Fixed demo OTP '1234' is strictly disabled across all environments.",
            )
        return secrets.compare_digest(provided_otp, expected_cryptographic_otp)

    def _append_audit_event(self, org_id: str, actor_id: str, action: str, decision: str, reason: str) -> None:
        """Appends a tamper-evident hash-chained security audit entry (Moat #1) and persists to DB."""
        prev_hash = self._audit_chain[-1].entry_hmac if self._audit_chain else "GENESIS_BLOCK_0000000000000000"
        timestamp = datetime.now(timezone.utc).isoformat()
        event_id = f"aud-{len(self._audit_chain) + 1:06d}"

        payload_str = f"{event_id}|{timestamp}|{org_id}|{actor_id}|{action}|{decision}|{reason}|{prev_hash}"
        entry_hmac = hmac.new(self._hmac_secret, payload_str.encode("utf-8"), hashlib.sha256).hexdigest()

        entry = AuditChainEntry(
            event_id=event_id,
            timestamp=timestamp,
            org_id=org_id,
            actor_id=actor_id,
            action=action,
            decision=decision,
            reason=reason,
            prev_hash=prev_hash,
            entry_hmac=entry_hmac,
        )
        self._audit_chain.append(entry)

        try:
            from database_adapter import get_db_session
            with get_db_session() as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO audit_chain_ledger (event_id, org_id, actor_id, action, decision, reason, prev_hash, entry_hmac, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
                    """,
                    (event_id, org_id, actor_id, action, decision, reason, prev_hash, entry_hmac, timestamp),
                )
        except Exception:
            pass


    def verify_audit_chain_integrity(self) -> bool:
        """Cryptographically verifies that no historical audit log has been tampered with."""
        prev_hash = "GENESIS_BLOCK_0000000000000000"
        for entry in self._audit_chain:
            if entry.prev_hash != prev_hash:
                return False
            payload_str = (
                f"{entry.event_id}|{entry.timestamp}|{entry.org_id}|{entry.actor_id}|"
                f"{entry.action}|{entry.decision}|{entry.reason}|{entry.prev_hash}"
            )
            expected_hmac = hmac.new(self._hmac_secret, payload_str.encode("utf-8"), hashlib.sha256).hexdigest()
            if not secrets.compare_digest(entry.entry_hmac, expected_hmac):
                return False
            prev_hash = entry.entry_hmac
        return True
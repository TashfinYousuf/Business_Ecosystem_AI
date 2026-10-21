"""
backend/tests/test_security_patch_v241.py
Regression tests for Security Patch v2.4.1:
  F1 — CWE-269/284 X-Actor-Role privilege escalation
  F2 — CWE-285 Module entitlement bypass
  F3 — CWE-390/755 Fail-open authorization
  F4 — CWE-798 Static fallback secrets in production
  F5 — CWE-362 MFS TrxID race condition / double-spend
"""

import hashlib
import json
import os
import sqlite3
import sys
import time
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import jwt
from fastapi.testclient import TestClient

CURRENT_DIR  = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from main import app
from middleware.auth_middleware import JWT_SECRET_KEY, JWT_ALGORITHM


def _make_token(org_id: str, role: str = "OWNER_FOUNDER", expired: bool = False) -> str:
    delta = timedelta(hours=-1) if expired else timedelta(hours=2)
    return jwt.encode(
        {"sub": "test@tradewolf.io", "org_id": org_id,
         "role": role, "exp": datetime.now(timezone.utc) + delta},
        JWT_SECRET_KEY, algorithm=JWT_ALGORITHM,
    )


class TestF1_XActorRoleEscalation(unittest.TestCase):
    """F1: CWE-269/284 — X-Actor-Role header must be completely ignored."""

    def setUp(self):
        self.client = TestClient(app)

    def test_x_actor_role_cannot_escalate_unauthenticated_request(self):
        """Unauthenticated + X-Actor-Role: OWNER_FOUNDER must NOT grant OWNER access."""
        resp = self.client.post(
            "/api/v1/scanner/commit-inventory",
            headers={"X-Actor-Role": "OWNER_FOUNDER"},
            json={"items": []},
        )
        # Must be 401 or 403 — never 200 or 404 (which would mean it passed auth)
        self.assertIn(
            resp.status_code, [401, 403, 422],
            f"X-Actor-Role escalation succeeded — got {resp.status_code}",
        )

    def test_x_actor_role_cannot_override_low_privilege_token(self):
        """JWT says ASSISTANT_VIEWER; X-Actor-Role: OWNER_FOUNDER must be ignored."""
        org_id = "00000000-0000-0000-0000-000000000001"
        token  = _make_token(org_id, role="ASSISTANT_VIEWER")
        resp   = self.client.post(
            "/api/v1/scanner/commit-inventory",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Actor-Role": "OWNER_FOUNDER",   # Attacker tries to escalate
            },
            json={"items": []},
        )
        # Must be 403 — ASSISTANT_VIEWER cannot adjust inventory
        self.assertIn(resp.status_code, [403, 422])
        if resp.status_code == 403:
            body = resp.json()
            self.assertIn(
                "RBAC_PERMISSION_DENIED",
                str(body.get("detail", "") or body.get("error", "")),
            )

    def test_unauthenticated_role_defaults_to_least_privilege(self):
        """No token → effective role must be ASSISTANT_VIEWER, not OWNER_FOUNDER."""
        # Hit a non-strict-protected route that uses RBAC
        resp = self.client.post(
            "/api/v1/scanner/",
            headers={"X-Org-ID": "00000000-0000-0000-0000-000000000001"},
            json={"items": []},
        )
        # 403 (RBAC block for ASSISTANT_VIEWER) is acceptable; 200 is a regression
        self.assertNotEqual(resp.status_code, 200,
            "Unauthenticated request should not have OWNER_FOUNDER access")


class TestF2_ModuleEntitlementBypass(unittest.TestCase):
    """F2: CWE-285 — Module entitlement must block without __STRICT_ENTITLEMENT__ marker."""

    def setUp(self):
        self.client = TestClient(app)

    def test_workspace_without_strict_marker_still_blocked_if_module_absent(self):
        """
        A real onboarding workspace with enabled_modules=['inventory_basic']
        must block access to 'digital_invoicing' module routes.
        """
        from middleware.auth_middleware import enforce_rbac_and_entitlement
        from fastapi import Request

        # Build a mock request targeting invoices (requires digital_invoicing module)
        scope = {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/sales/invoices",
            "query_string": b"",
            "headers": [(b"x-disabled-modules", b"")],
        }
        request = Request(scope)
        request.state.role        = "OWNER_FOUNDER"
        request.state.org_id      = "test-org-no-invoice-module"
        request.state.token_org_id = None

        # Patch DB to return modules WITHOUT digital_invoicing and WITHOUT __STRICT_ENTITLEMENT__
        with patch("middleware.auth_middleware.get_unified_connection") as mock_conn:
            mock_cursor = MagicMock()
            mock_cursor.fetchone.return_value = {
                "enabled_modules": json.dumps([
                    "inventory_basic", "order_ledger", "smart_scanner"
                    # digital_invoicing is ABSENT; no __STRICT_ENTITLEMENT__ marker
                ])
            }
            mock_conn.return_value.execute.return_value = mock_cursor
            mock_conn.return_value.close = MagicMock()

            from fastapi import HTTPException
            with self.assertRaises(HTTPException) as ctx:
                enforce_rbac_and_entitlement(request)

            self.assertEqual(ctx.exception.status_code, 403)
            self.assertIn("MODULE_ENTITLEMENT_DENIED", ctx.exception.detail)

    def test_workspace_with_module_allowed(self):
        """Workspace that has digital_invoicing module must pass entitlement check."""
        from middleware.auth_middleware import enforce_rbac_and_entitlement
        from fastapi import Request

        scope = {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/sales/invoices",
            "query_string": b"",
            "headers": [(b"x-disabled-modules", b"")],
        }
        request = Request(scope)
        request.state.role        = "OWNER_FOUNDER"
        request.state.org_id      = "test-org-with-invoicing"
        request.state.token_org_id = None

        with patch("middleware.auth_middleware.get_unified_connection") as mock_conn:
            mock_cursor = MagicMock()
            mock_cursor.fetchone.return_value = {
                "enabled_modules": json.dumps([
                    "inventory_basic", "digital_invoicing", "order_ledger"
                ])
            }
            mock_conn.return_value.execute.return_value = mock_cursor
            mock_conn.return_value.close = MagicMock()

            # Must NOT raise — module is present
            try:
                enforce_rbac_and_entitlement(request)
            except Exception as e:
                self.fail(f"Entitlement check raised unexpectedly: {e}")


class TestF3_FailClosedAuthorization(unittest.TestCase):
    """F3: CWE-390/755 — DB errors must fail closed, not open."""

    def test_db_timeout_during_module_check_returns_503_not_200(self):
        """DB connection error in entitlement check must return 503, not pass silently."""
        from middleware.auth_middleware import enforce_rbac_and_entitlement
        from fastapi import Request, HTTPException

        scope = {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/sales/invoices",
            "query_string": b"",
            "headers": [(b"x-disabled-modules", b"")],
        }
        request = Request(scope)
        request.state.role        = "OWNER_FOUNDER"
        request.state.org_id      = "test-org-db-failure"
        request.state.token_org_id = None

        with patch("middleware.auth_middleware.get_unified_connection") as mock_conn:
            # Simulate DB timeout
            mock_conn.side_effect = Exception("database is locked (timeout)")

            with self.assertRaises(HTTPException) as ctx:
                enforce_rbac_and_entitlement(request)

            # Must fail closed with 503 — NOT pass silently
            self.assertEqual(
                ctx.exception.status_code, 503,
                f"Expected 503 FAIL CLOSED, got {ctx.exception.status_code} — "
                f"authorization engine is fail-OPEN (security regression)",
            )
            self.assertIn("AUTH_ENGINE_UNAVAILABLE", ctx.exception.detail)

    def test_db_json_parse_error_during_entitlement_fails_closed(self):
        """Corrupted enabled_modules JSON must fail closed, not skip entitlement."""
        from middleware.auth_middleware import enforce_rbac_and_entitlement
        from fastapi import Request, HTTPException

        scope = {
            "type": "http",
            "method": "POST",
            "path": "/api/v1/sales/invoices",
            "query_string": b"",
            "headers": [(b"x-disabled-modules", b"")],
        }
        request = Request(scope)
        request.state.role        = "OWNER_FOUNDER"
        request.state.org_id      = "test-org-corrupt-json"
        request.state.token_org_id = None

        with patch("middleware.auth_middleware.get_unified_connection") as mock_conn:
            mock_cursor = MagicMock()
            # Corrupted JSON in database
            mock_cursor.fetchone.return_value = {"enabled_modules": "NOT_VALID_JSON{{{"}
            mock_conn.return_value.execute.return_value = mock_cursor
            mock_conn.return_value.close = MagicMock()

            with self.assertRaises(HTTPException) as ctx:
                enforce_rbac_and_entitlement(request)

            self.assertEqual(ctx.exception.status_code, 503)


class TestF4_ProductionSecretEnforcement(unittest.TestCase):
    """F4: CWE-798 — Production mode must halt on default fallback secrets."""

    def test_production_mode_with_default_jwt_secret_raises_runtime_error(self):
        """Importing auth_middleware with ENVIRONMENT=production + default JWT_SECRET_KEY must raise."""
        import importlib
        import middleware.auth_middleware as mw_module

        original_env = os.environ.copy()
        try:
            os.environ["ENVIRONMENT"] = "production"
            os.environ.pop("JWT_SECRET_KEY", None)
            os.environ.pop("INTERNAL_WORKER_SECRET", None)

            with self.assertRaises(RuntimeError) as ctx:
                importlib.reload(mw_module)

            self.assertIn("SECURITY HALT", str(ctx.exception))
            self.assertIn("JWT_SECRET_KEY", str(ctx.exception))
        finally:
            os.environ.clear()
            os.environ.update(original_env)
            importlib.reload(mw_module)

    def test_production_mode_with_real_secrets_does_not_raise(self):
        """Production mode with real env secrets must load cleanly."""
        import importlib
        import middleware.auth_middleware as mw_module

        original_env = os.environ.copy()
        try:
            os.environ["ENVIRONMENT"]           = "production"
            os.environ["JWT_SECRET_KEY"]         = "real-256bit-secret-" + uuid.uuid4().hex
            os.environ["INTERNAL_WORKER_SECRET"] = "real-worker-key-"    + uuid.uuid4().hex

            try:
                importlib.reload(mw_module)
            except RuntimeError as e:
                self.fail(f"Valid production secrets raised RuntimeError: {e}")
        finally:
            os.environ.clear()
            os.environ.update(original_env)
            importlib.reload(mw_module)

    def test_development_mode_allows_fallback_secrets(self):
        """Development mode (default) must allow fallback secrets without RuntimeError."""
        import importlib
        import middleware.auth_middleware as mw_module

        original_env = os.environ.copy()
        try:
            os.environ["ENVIRONMENT"] = "development"
            os.environ.pop("JWT_SECRET_KEY", None)
            os.environ.pop("INTERNAL_WORKER_SECRET", None)

            try:
                importlib.reload(mw_module)
            except RuntimeError as e:
                self.fail(f"Development mode should allow fallback secrets, got: {e}")
        finally:
            os.environ.clear()
            os.environ.update(original_env)
            importlib.reload(mw_module)


class TestF5_MFSTrxIDDeduplication(unittest.TestCase):
    """F5: CWE-362 — TrxID deduplication must be atomic at DB constraint level."""

    def setUp(self):
        self.client = TestClient(app)
        # Onboard a test workspace for payment tests
        resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "Dedup Test Org",
                "user_name": "Test User",
                "email": "dedup@test.com",
                "industry_id": "3_wholesale_distribution",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["smart_scanner"],
                "seat_count": 1,
                "branch_count": 1,
                "monthly_total_override_bdt": 0.0,
            },
        )
        self.org_id = resp.json().get("org_id") if resp.status_code == 200 else None

    def test_duplicate_trxid_rejected_with_409(self):
        """Same TrxID submitted twice must return 409 on second attempt."""
        if not self.org_id:
            self.skipTest("Workspace setup failed")

        trx_id = f"BK-DEDUP-{uuid.uuid4().hex[:8].upper()}"
        payload = {
            "org_id": self.org_id,
            "payment_method": "BKASH",
            "account_or_card_no": "01755839201",
            "transaction_reference": trx_id,
            "amount_bdt": 0.0,
        }

        resp1 = self.client.post("/api/v1/platform/billing/confirm-payment", json=payload)
        resp2 = self.client.post("/api/v1/platform/billing/confirm-payment", json=payload)

        # First must succeed (200 or 400 for amount — not 409)
        self.assertNotEqual(resp1.status_code, 409,
            "First TrxID submission returned 409 — that's wrong")
        # Second must be rejected
        self.assertEqual(resp2.status_code, 409,
            f"Duplicate TrxID was not rejected — got {resp2.status_code} "
            f"(double-spend vulnerability present)")
        self.assertIn("DUPLICATE_TRX", resp2.json().get("detail", ""))

    def test_different_methods_same_trxid_blocked(self):
        """Same TrxID with different payment method must also be rejected (composite constraint)."""
        if not self.org_id:
            self.skipTest("Workspace setup failed")

        trx_id = f"MULTI-{uuid.uuid4().hex[:8].upper()}"

        resp1 = self.client.post("/api/v1/platform/billing/confirm-payment", json={
            "org_id": self.org_id,
            "payment_method": "BKASH",
            "account_or_card_no": "01755839201",
            "transaction_reference": trx_id,
            "amount_bdt": 0.0,
        })
        resp2 = self.client.post("/api/v1/platform/billing/confirm-payment", json={
            "org_id": self.org_id,
            "payment_method": "NAGAD",           # Different method, same TrxID
            "account_or_card_no": "01755839201",
            "transaction_reference": trx_id,
            "amount_bdt": 0.0,
        })

        self.assertNotEqual(resp1.status_code, 409)
        self.assertEqual(resp2.status_code, 409,
            "Same TrxID with different payment method was accepted — cross-method dedup missing")

    def test_db_level_unique_index_exists(self):
        """Verify UNIQUE index exists at DB level (not just app-level pre-check)."""
        sys.path.insert(0, CORE_API_DIR)
        from database_adapter import get_unified_connection

        conn = get_unified_connection()
        indexes = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='tenant_payment_ledger';"
        ).fetchall()
        conn.close()

        index_names = [row[0] for row in indexes]
        self.assertTrue(
            any("trxid" in name.lower() or "transaction" in name.lower()
                for name in index_names),
            f"No unique index on transaction_reference found. Indexes: {index_names} — "
            f"deduplication relies only on app-level check (race condition present)",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)


"""
backend/tests/test_task01_database_and_identity.py
Comprehensive test suite for Task 01: Database & Identity Foundation.
Verifies:
1. PostgreSQL schema and migration 010 validity.
2. Production mode fail-fast (blocks silent SQLite fallback).
3. Server-side organization membership validation.
4. Direct API authorization and sensitive route protection.
5. Cross-tenant access attempt rejection (403).
6. Role privilege escalation attempt rejection (403).
7. Session and membership instant revocation behavior (401).
8. Data integrity preservation and reconciliation idempotency.
"""

import os
import sys
import unittest
import uuid
from datetime import datetime, timezone, timedelta
import jwt

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
CORE_API_DIR = os.path.join(BACKEND_DIR, "core-api")
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from fastapi.testclient import TestClient
from main import app
from middleware.auth_middleware import JWT_SECRET_KEY, JWT_ALGORITHM
from database_adapter import (
    get_db_session,
    get_server_side_membership,
    is_session_revoked,
    revoke_user_membership_or_session,
    reconcile_legacy_identities_and_memberships,
    get_sqlite_connection,
)
from domain.iam_rbac_engine import EnterpriseIAMEngine, OrganizationMembership, InstantBlockException


class TestTask01DatabaseAndIdentity(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.test_org_id = str(uuid.uuid4())
        self.test_user_id = f"usr-{uuid.uuid4().hex[:10]}"
        self.other_org_id = str(uuid.uuid4())

    def _generate_token(self, org_id: str, user_id: str, role: str = "OWNER_FOUNDER", jti: str = None) -> str:
        payload = {
            "sub": user_id,
            "org_id": org_id,
            "role": role,
            "jti": jti or str(uuid.uuid4()),
            "exp": datetime.now(timezone.utc) + timedelta(hours=2),
        }
        return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)

    def test_01_postgresql_schema_and_migration_010_files_exist_and_tables_ready(self):
        """Verifies Migration 010 schema file exists and creates required tables."""
        migration_file = os.path.join(BACKEND_DIR, "database", "migrations", "010_organization_membership_and_revocation.sql")
        self.assertTrue(os.path.exists(migration_file), "Migration 010 SQL file must exist")

        with open(migration_file, "r") as f:
            content = f.read()
            self.assertIn("CREATE TABLE IF NOT EXISTS organization_memberships", content)
            self.assertIn("CREATE TABLE IF NOT EXISTS revoked_sessions", content)
            self.assertIn("CREATE TABLE IF NOT EXISTS identity_audit_events", content)

        # Verify tables are active in database session
        with get_db_session() as conn:
            cur = conn.cursor()
            cur.execute("SELECT name FROM sqlite_master WHERE type='table';")
            tables = {r["name"] for r in cur.fetchall()}
            self.assertIn("organization_memberships", tables)
            self.assertIn("revoked_sessions", tables)
            self.assertIn("identity_audit_events", tables)

    def test_02_production_mode_blocks_silent_sqlite_fallback(self):
        """No production path may silently fall back to SQLite when PostgreSQL is required."""
        orig_env = os.environ.get("ENVIRONMENT")
        try:
            os.environ["ENVIRONMENT"] = "production"
            import database_adapter
            database_adapter.IS_PRODUCTION = True

            # Attempting to get SQLite connection in production must raise RuntimeError
            with self.assertRaises(RuntimeError) as ctx:
                database_adapter.get_sqlite_connection()
            self.assertIn("Silent fallback to SQLite is strictly blocked", str(ctx.exception))

            # Attempting to get database session without active PG in production must raise
            if not database_adapter.is_postgres_active():
                with self.assertRaises(RuntimeError) as ctx2:
                    with database_adapter.get_db_session():
                        pass
                self.assertIn("Production environment requires active PostgreSQL connection", str(ctx2.exception))
        finally:
            if orig_env is not None:
                os.environ["ENVIRONMENT"] = orig_env
            else:
                os.environ.pop("ENVIRONMENT", None)
            import database_adapter
            database_adapter.IS_PRODUCTION = False

    def test_03_authentication_and_server_side_membership_validation(self):
        """Validates that organization membership is checked server-side and deactivation blocks access."""
        mem_id = f"mem-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.now(timezone.utc).isoformat()
        with get_db_session() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO organization_memberships
                (membership_id, org_id, user_id, role_key, assigned_branch_ids, custom_granted_permissions, custom_revoked_permissions, is_active, created_at, updated_at)
                VALUES (%s, %s, %s, 'OWNER_FOUNDER', '[]', '[]', '[]', 1, %s, %s);
                """,
                (mem_id, self.test_org_id, self.test_user_id, now_iso, now_iso),
            )

        # Active membership allows access
        token = self._generate_token(self.test_org_id, self.test_user_id)
        resp = self.client.get("/api/v1/health-score", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(resp.status_code, 200)

        # Deactivate membership in database -> access blocked with 403 MEMBERSHIP_DEACTIVATED
        with get_db_session() as conn:
            cur = conn.cursor()
            cur.execute(
                "UPDATE organization_memberships SET is_active = 0 WHERE user_id = %s AND org_id = %s;",
                (self.test_user_id, self.test_org_id),
            )

        resp2 = self.client.get("/api/v1/health-score", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(resp2.status_code, 403)
        self.assertEqual(resp2.json()["error"], "MEMBERSHIP_DEACTIVATED")

    def test_04_direct_api_authorization_and_sensitive_route_protection(self):
        """Protected organization data endpoints reject unauthenticated requests with 401."""
        # Missing auth header
        resp = self.client.get("/api/v1/health-score")
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()["error"], "UNAUTHORIZED_TENANT")

        # Invalid token
        resp_bad = self.client.get("/api/v1/health-score", headers={"Authorization": "Bearer malformed.invalid.token"})
        self.assertEqual(resp_bad.status_code, 401)
        self.assertEqual(resp_bad.json()["error"], "INVALID_TOKEN")

    def test_05_cross_tenant_access_attempt_rejected(self):
        """Cross-tenant IDOR: Token for Tenant A attempting to access Tenant B is blocked with 403."""
        token_a = self._generate_token(self.test_org_id, self.test_user_id)
        resp = self.client.get(
            "/api/v1/health-score",
            headers={
                "Authorization": f"Bearer {token_a}",
                "X-Org-ID": self.other_org_id,  # Spoofed cross-tenant header
            },
        )
        self.assertEqual(resp.status_code, 403)
        self.assertEqual(resp.json()["error"], "CROSS_TENANT_IDOR_BLOCKED")

    def test_06_role_privilege_escalation_attempt_rejected(self):
        """User-controlled role header cannot elevate permissions over verified restricted token role."""
        # User has ASSISTANT_VIEWER token
        token_viewer = self._generate_token(self.test_org_id, self.test_user_id, role="ASSISTANT_VIEWER")
        
        # User attempts to pass X-Actor-Role: OWNER_FOUNDER to perform inventory mutation
        resp = self.client.post(
            "/api/v1/scanner/commit-inventory",
            headers={
                "Authorization": f"Bearer {token_viewer}",
                "X-Actor-Role": "OWNER_FOUNDER",  # Attempted escalation
            },
            json={"items": [{"item": "Cement 50kg", "qty": 10, "price": 450}]},
        )
        self.assertEqual(resp.status_code, 403)
        self.assertIn("PRIVILEGE_ESCALATION_BLOCKED", resp.json()["detail"])

    def test_07_session_and_membership_instant_revocation(self):
        """Revoked sessions or memberships are immediately rejected with 401."""
        user_id = f"usr-rev-{uuid.uuid4().hex[:8]}"
        jti = str(uuid.uuid4())
        token = self._generate_token(self.test_org_id, user_id, jti=jti)

        # Before revocation, valid request passes
        resp_before = self.client.get("/api/v1/health-score", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(resp_before.status_code, 200)

        # Admin revokes session
        revoke_user_membership_or_session(
            user_id=user_id,
            org_id=self.test_org_id,
            reason="Compromised credential reported",
            revoked_by="SECURITY_OFFICER",
            token_jti=jti,
        )

        # After revocation, immediate 401 SESSION_REVOKED
        resp_after = self.client.get("/api/v1/health-score", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(resp_after.status_code, 401)
        self.assertEqual(resp_after.json()["error"], "SESSION_REVOKED")

    def test_08_data_integrity_and_migration_reconciliation(self):
        """Data reconciliation preserves all existing user records and is idempotent."""
        test_uid = f"usr-rec-{uuid.uuid4().hex[:8]}"
        now_iso = datetime.now(timezone.utc).isoformat()

        with get_db_session() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT OR REPLACE INTO saas_user_accounts (user_id, email, full_name, password_hash, org_id, role_key, industry_id, created_at, org_name) VALUES (%s, %s, 'Reconciliation Test', 'hash123', %s, 'CFO_FINANCE_LEAD', '3_wholesale_distribution', %s, 'Reconciled Test Org');
                """,
                (test_uid, f"{test_uid}@test.tradewolf.io", self.test_org_id, now_iso),
            )

        # Run reconciliation
        result1 = reconcile_legacy_identities_and_memberships()
        self.assertEqual(result1["status"], "SUCCESS")
        self.assertGreaterEqual(result1["reconciled"], 1)

        # Verify membership exists with preserved role
        mem = get_server_side_membership(test_uid, self.test_org_id)
        self.assertIsNotNone(mem)
        self.assertEqual(mem["role_key"], "CFO_FINANCE_LEAD")
        self.assertEqual(mem["is_active"], 1)

        # Idempotency check: running reconciliation again adds 0 new records
        result2 = reconcile_legacy_identities_and_memberships()
        self.assertEqual(result2["reconciled"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
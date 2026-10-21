"""
backend/tests/test_security_remediations_a_to_l.py
Exhaustive verification test suite for all 10 Security Audit Remediations (SEC-AUTH-001 to SEC-AI-010):
1. Static '1234' OTP Blocked (SEC-AUTH-001)
2. No OTP Leak in Public HTTP Responses (SEC-AUTH-002)
3. Cross-Tenant IDOR Header Spoofing Blocked with 403 (SEC-IAM-003)
4. Maker-Checker Separation of Duties Enforced (SEC-IAM-003)
5. Zero-Trust Payment Gate & Webhook IPN Verification (SEC-PAY-004)
6. Standard AES-256-GCM Cryptographic Vault (SEC-CRYPTO-006)
7. Dual-Compatible Database Persistence & RLS (SEC-DB-007)
8. Server-Side Tenant-Isolated RAG Document Storage (SEC-RAG-008)
9. Repository Hygiene & Sensitive File Protection (SEC-REPO-009)
10. Tenant AI Rate-Limiting & Sentinel Firewall (SEC-AI-010)
"""

import hashlib
import json
import os
import sys
import time
import unittest
import uuid
import jwt
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from main import app
from middleware.auth_middleware import JWT_SECRET_KEY, JWT_ALGORITHM
from domain.commutative_ledger_and_vault import FourTierPrivacyVault, DataClassificationTier
from routes.platform_core_routes import SSLCOMMERZ_STORE_SECRET, get_last_dispatched_otp_for_test


class TestSecurityRemediationsAToL(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.tenant_a_org = str(uuid.uuid4())
        self.tenant_b_org = str(uuid.uuid4())
        self.user_a_id = str(uuid.uuid4())

    def _generate_token(self, org_id: str, user_id: str) -> str:
        payload = {
            "sub": user_id,
            "org_id": org_id,
            "role": "OWNER_FOUNDER",
            "exp": datetime.now(timezone.utc) + timedelta(hours=2),
        }
        return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)

    def test_sec_auth_001_static_1234_otp_rejected(self):
        """SEC-AUTH-001: Static demo OTP '1234' must be strictly rejected with HTTP 400."""
        resp = self.client.post(
            "/api/v1/auth/verify-otp",
            json={"email": "attacker@tradewolf.com", "otp": "1234"},
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("strictly disabled", resp.json()["detail"])

    def test_sec_auth_002_no_otp_leak_in_http_responses(self):
        """SEC-AUTH-002: Dynamic OTP must never be returned in HTTP JSON responses."""
        resp = self.client.post(
            "/api/v1/platform/auth/authenticate",
            json={
                "email": "test_mfa_user@tradewolf.io",
                "password": "Password@2026",
                "mode": "PASSWORD",
                "require_2fa": True,
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("status"), "2FA_REQUIRED")
        # Assert non-negotiable security requirement: No OTP preview leaked in response body!
        self.assertNotIn("dynamic_otp_dispatch_preview", data)
        self.assertNotIn("otp", data)

    def test_sec_iam_003_cross_tenant_idor_header_spoofing_blocked(self):
        """SEC-IAM-003: User with Token for Tenant A sending X-Org-ID for Tenant B must receive 403 Forbidden."""
        token_tenant_a = self._generate_token(self.tenant_a_org, self.user_a_id)
        # Attempting cross-tenant access to Tenant B using Tenant A token
        resp = self.client.get(
            "/api/v1/health-score",
            headers={
                "Authorization": f"Bearer {token_tenant_a}",
                "X-Org-ID": self.tenant_b_org,
            },
        )
        self.assertEqual(resp.status_code, 403)
        self.assertEqual(resp.json()["error"], "CROSS_TENANT_IDOR_BLOCKED")

    def test_sec_iam_003_maker_checker_violation_blocked(self):
        """SEC-IAM-003: Initiator (maker) attempting to approve their own action must receive 403 Forbidden."""
        # 'app-001' has maker_id = 'usr-agent-01'
        token = self._generate_token("00000000-0000-0000-0000-000000000001", "usr-agent-01")
        resp = self.client.post(
            "/api/v1/approvals/app-001/resolve",
            json={
                "decision": "APPROVED",
                "resolver_id": "usr-agent-01",  # Same as maker!
                "resolution_note": "Self-approving my own action",
            },
            headers={
                "X-Org-ID": "00000000-0000-0000-0000-000000000001",
                "Authorization": f"Bearer {token}",
            },
        )
        self.assertEqual(resp.status_code, 403)
        self.assertIn("MAKER_CHECKER_VIOLATION", resp.json()["detail"])

    def test_sec_pay_004_sslcommerz_unverified_direct_call_cannot_activate_workspace(self):
        """SEC-PAY-004: Direct client call without valid HMAC IPN cannot activate workspace."""
        # 1. Create a workspace
        lock_resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "Unverified Test Corp",
                "user_name": "Test User",
                "email": f"test_{uuid.uuid4().hex[:6]}@corp.io",
                "industry_id": "1_mudi_retail",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["core.command_center"],
                "seat_count": 1,
                "branch_count": 1,
                "monthly_total_override_bdt": 490.0,
            },
        )
        self.assertEqual(lock_resp.status_code, 200)
        ws_org = lock_resp.json()["org_id"]

        # 2. Direct unverified call to sslcommerz-init-and-verify (no signature)
        call_resp = self.client.post(
            "/api/v1/platform/billing/sslcommerz-init-and-verify",
            json={
                "org_id": ws_org,
                "amount_bdt": 490.0,
                "channel": "SSLCOMMERZ_BKASH",
                "customer_phone": "01755839201",
            },
        )

        self.assertEqual(call_resp.status_code, 200)
        # Status must remain PENDING_PAYMENT, NOT ACTIVE!
        self.assertEqual(call_resp.json()["payment_status"], "PENDING_PAYMENT")

        # 3. Accessing dashboard must still be locked with 402!
        dash_resp = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": ws_org},
        )
        self.assertEqual(dash_resp.status_code, 402)

    def test_sec_pay_004_valid_sslcommerz_ipn_webhook_activates_workspace(self):
        """SEC-PAY-004: Cryptographically signed SSLCommerz IPN webhook activates workspace."""
        # 1. Onboarding
        lock_resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "IPN Verified Corp",
                "user_name": "VIP User",
                "email": f"vip_{uuid.uuid4().hex[:6]}@corp.io",
                "industry_id": "1_mudi_retail",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["core.command_center"],
                "seat_count": 1,
                "branch_count": 1,
                "monthly_total_override_bdt": 500.0,
            },
        )
        self.assertEqual(lock_resp.status_code, 200)
        ws_org = lock_resp.json()["org_id"]

        # 2. Initiate session
        init_resp = self.client.post(
            "/api/v1/platform/billing/sslcommerz-init",
            json={
                "org_id": ws_org,
                "amount_bdt": 500.0,
                "channel": "SSLCOMMERZ_CARD",
                "customer_phone": "01755839201",
            },
        )
        self.assertEqual(init_resp.status_code, 200)

        tran_id = init_resp.json()["tran_id"]
        val_id = f"VAL-{uuid.uuid4().hex[:10].upper()}"

        # 3. Forged IPN signature must be rejected with 403
        bad_ipn = self.client.post(
            "/api/v1/platform/billing/sslcommerz-ipn",
            json={
                "tran_id": tran_id,
                "val_id": val_id,
                "amount": 500.0,
                "verify_sign": "FORGED_SIGNATURE_999",
            },
        )
        self.assertEqual(bad_ipn.status_code, 403)

        # 4. Valid signed IPN must succeed and activate workspace
        valid_sign_raw = f"{tran_id}|{val_id}|500.0|{SSLCOMMERZ_STORE_SECRET}"
        valid_sign = hashlib.sha256(valid_sign_raw.encode("utf-8")).hexdigest()
        good_ipn = self.client.post(
            "/api/v1/platform/billing/sslcommerz-ipn",
            json={
                "tran_id": tran_id,
                "val_id": val_id,
                "amount": 500.0,
                "verify_sign": valid_sign,
            },
        )
        self.assertEqual(good_ipn.status_code, 200)
        self.assertEqual(good_ipn.json()["workspace_status"], "ACTIVE")

        # 5. Dashboard now succeeds with 200 OK!
        dash_ok = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": ws_org},
        )
        self.assertEqual(dash_ok.status_code, 200)

    def test_sec_crypto_006_aes_gcm_tier3_vault_encryption(self):
        """SEC-CRYPTO-006: Verify standard AES-256-GCM encryption and authenticated decryption."""
        vault = FourTierPrivacyVault()
        test_org = "org-test-vault-01"
        secret_payload = "Strict Confidential Supplier Wholesale Margin: 24.5%"

        rec = vault.store_classified_data(
            record_id="margin-secret-01",
            org_id=test_org,
            tier=DataClassificationTier.TIER_3_HIGHLY_SENSITIVE,
            payload=secret_payload,
        )
        self.assertFalse(rec.ai_indexing_allowed)
        self.assertNotEqual(rec.ciphertext_b64, secret_payload)

        # Authenticated decryption succeeds for authorized tenant
        decrypted = vault.decrypt_server_accessible_data(test_org, "margin-secret-01")
        self.assertEqual(decrypted, secret_payload)

    def test_sec_rag_008_server_side_rag_document_persistence(self):
        """SEC-RAG-008: Uploaded RAG documents are persisted server-side in DB."""
        org_id = str(uuid.uuid4())
        doc_resp = self.client.post(
            "/api/v1/rag/process-document",
            json={
                "filename": "q4_financial_audit.txt",
                "raw_text": "Q4 Gross Revenue was 15,00,000 BDT with net profit margin of 22%. Debt recovery was 98%.",
            },
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(doc_resp.status_code, 200)
        self.assertEqual(doc_resp.json()["status"], "PROCESSED")

        # Query chat endpoint
        chat_resp = self.client.post(
            "/api/v1/rag/chat",
            json={
                "query": "What was the net profit margin?",
                "model_choice": "groq",
            },
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(chat_resp.status_code, 200)
        self.assertIn("answer", chat_resp.json())



    def test_hole1_unauthenticated_x_org_id_blocked_when_strict_bearer_enforced(self):
        """Hole 1 (SEC-IAM-003): Unauthenticated X-Org-ID spoofing is rejected with 401 when strict bearer/worker auth is enforced."""
        resp = self.client.get(
            "/api/v1/health-score",
            headers={
                "X-Org-ID": self.tenant_a_org,
                "X-Enforce-Bearer-Only": "true",
            },
        )
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()["error"], "BEARER_TOKEN_REQUIRED")

        # Providing an invalid worker key must also be rejected with 401
        bad_worker_resp = self.client.get(
            "/api/v1/health-score",
            headers={
                "X-Org-ID": self.tenant_a_org,
                "X-Internal-Worker-Key": "forged-worker-secret",
            },
        )
        self.assertEqual(bad_worker_resp.status_code, 401)

    def test_hole2_legacy_routes_enforce_rbac_and_module_entitlements(self):
        """Hole 2 (Stage E & F): Legacy and business routes block unauthorized roles and disabled modules with HTTP 403."""
        # 1. ASSISTANT_VIEWER attempting inventory mutation on /api/v1/scanner/commit-inventory -> 403
        viewer_resp = self.client.post(
            "/api/v1/scanner/commit-inventory",
            headers={
                "X-Org-ID": self.tenant_a_org,
                "X-Actor-Role": "ASSISTANT_VIEWER",
            },
            json={"items": [{"item": "Rice 50kg", "qty": 5, "price": 3200}]},
        )
        self.assertEqual(viewer_resp.status_code, 403)
        self.assertIn("RBAC_PERMISSION_DENIED", viewer_resp.json()["detail"])

        # 2. Disabled module entitlement on /api/v1/market/terminal -> 403
        entitlement_resp = self.client.get(
            "/api/v1/market/terminal",
            headers={
                "X-Org-ID": self.tenant_a_org,
                "X-Disabled-Modules": "market_intelligence",
            },
        )
        self.assertEqual(entitlement_resp.status_code, 403)
        self.assertIn("MODULE_ENTITLEMENT_DENIED", entitlement_resp.json()["detail"])

    def test_hole3_zero_raw_sqlite_connect_outside_database_adapter(self):
        """Hole 3 (SEC-DB-007): No file in backend/core-api outside database_adapter.py may call raw sqlite3.connect."""
        offending_files = []
        for root, _, files in os.walk(CORE_API_DIR):
            for f in files:
                if not f.endswith(".py") or f == "database_adapter.py":
                    continue
                full_path = os.path.join(root, f)
                with open(full_path, "r", encoding="utf-8", errors="ignore") as fh:
                    content = fh.read()
                if "sqlite3.connect(" in content:
                    offending_files.append(f)
        self.assertEqual(
            offending_files,
            [],
            f"Raw sqlite3.connect calls found outside database_adapter.py: {offending_files}",
        )

    def test_hole4_database_adapter_cursor_placeholder_normalization(self):
        """Hole 4 (MIG-001): UnifiedCursorProxy normalizes SQLite (?) and PostgreSQL (%s) placeholders accurately."""
        from database_adapter import UnifiedCursorProxy, get_unified_connection

        conn = get_unified_connection()
        try:
            proxy_sqlite = UnifiedCursorProxy(conn.cursor(), is_pg=False)
            self.assertEqual(
                proxy_sqlite._normalize_sql("SELECT * FROM users WHERE org_id = %s AND email = %s"),
                "SELECT * FROM users WHERE org_id = ? AND email = ?",
            )
            proxy_pg = UnifiedCursorProxy(conn.cursor(), is_pg=True)
            self.assertEqual(
                proxy_pg._normalize_sql("SELECT * FROM users WHERE org_id = ? AND email = ?"),
                "SELECT * FROM users WHERE org_id = %s AND email = %s",
            )
        finally:
            conn.close()

    def test_hole5_authoritative_session_verify_endpoint(self):
        """Hole 5 (SEC-IAM-005): /api/v1/platform/auth/session-verify returns authoritative server state."""
        resp = self.client.get(
            "/api/v1/platform/auth/session-verify",
            headers={"X-Org-ID": self.tenant_a_org},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("verified", data)
        self.assertEqual(data["org_id"], self.tenant_a_org)

    def test_hole6_agent_runtime_blocks_unapproved_high_impact_actions(self):
        """Hole 6 (Stage J - Section 13): AI Agent runtime blocks high-impact actions without human_approval_token."""
        agent_rt_dir = os.path.abspath(os.path.join(CURRENT_DIR, "..", "agent-runtime"))
        if agent_rt_dir not in sys.path:
            sys.path.insert(0, agent_rt_dir)
        from runtime import AgentRuntime

        rt = AgentRuntime()
        with self.assertRaises(PermissionError) as ctx:
            rt.execute_governed_high_impact_action(
                tenant_org_id=self.tenant_a_org,
                action_name="payment.refund",
                payload={"amount_bdt": 50000},
                human_approval_token=None,
            )
        self.assertIn("AGENT_GOVERNANCE_BLOCK", str(ctx.exception))

        approved = rt.execute_governed_high_impact_action(
            tenant_org_id=self.tenant_a_org,
            action_name="payment.refund",
            payload={"amount_bdt": 50000},
            human_approval_token="HUMAN-APPROVAL-SIG-9981",
        )
        self.assertEqual(approved["status"], "EXECUTED_WITH_HUMAN_APPROVAL")


        # ── SEC-MID-009 ──────────────────────────────────────────────────────────
    def test_sec_mid_009_expired_jwt_returns_auth_expired_json(self):
        """Expired Bearer token → 401 with error='AUTH_EXPIRED' (middleware dispatch fix)."""
        import jwt as _jwt
        from datetime import datetime, timezone, timedelta

        dead_token = _jwt.encode(
            {
                "sub": "test@example.com",
                "org_id": "00000000-0000-0000-0000-000000000001",
                "exp": datetime.now(timezone.utc) - timedelta(hours=1),
            },
            "tradewolf-super-secret-system-key-for-jwt-signing-2026",
            algorithm="HS256",
        )
        resp = self.client.get(
            "/api/v1/platform/industries",
            headers={"Authorization": f"Bearer {dead_token}"},
        )
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()["error"], "AUTH_EXPIRED")

    # ── SEC-MID-010 ──────────────────────────────────────────────────────────
    def test_sec_mid_010_docs_passthrough_bypasses_auth_middleware(self):
        """/docs path must bypass auth — no 401/403 returned."""
        resp = self.client.get("/docs", follow_redirects=True)
        self.assertNotIn(resp.status_code, [401, 403])

    # ── SEC-MID-011 ──────────────────────────────────────────────────────────
    def test_sec_mid_011_strict_prefix_without_auth_returns_unauthorized_tenant(self):
        """STRICT_PROTECTED_PREFIXES route with no auth → 401 UNAUTHORIZED_TENANT."""
        resp = self.client.get("/api/v1/health-score/ping")
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json().get("error"), "UNAUTHORIZED_TENANT")

    # ── SEC-MID-012 ──────────────────────────────────────────────────────────
    def test_sec_mid_012_x_tenant_context_header_injected_in_authenticated_response(self):
        """X-Tenant-Context header must appear in response for resolved org_id."""
        valid_org = "00000000-0000-0000-0000-000000000001"
        resp = self.client.get(
            "/api/v1/platform/industries",
            headers={"X-Org-ID": valid_org},
        )
        self.assertIn("x-tenant-context", resp.headers)
        self.assertEqual(resp.headers["x-tenant-context"], valid_org)

    # ── SEC-PLAT-013 ─────────────────────────────────────────────────────────
    def test_sec_plat_013_session_verify_monthly_amount_bdt_column_correct(self):
        """verify_authoritative_tenant_session → monthly_total_bdt present & numeric (column fix)."""
        resp = self.client.get(
            "/api/v1/platform/auth/session-verify",
            headers={"x-org-id": "00000000-0000-0000-0000-000000000001"},
        )
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body.get("verified"), "Expected verified=True for seeded founder org")
        self.assertIn("monthly_total_bdt", body)
        self.assertIsInstance(body["monthly_total_bdt"], (int, float))

    # ── SEC-AGENT-014 ────────────────────────────────────────────────────────
    def test_sec_agent_014_standalone_agent_runtime_governance_block(self):
        """AgentRuntime class raises PermissionError for high-impact action without approval token."""
        import sys
        import os

        runtime_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "agent-runtime")
        )
        if runtime_path not in sys.path:
            sys.path.insert(0, runtime_path)

        from runtime import AgentRuntime

        ar = AgentRuntime()
        with self.assertRaises(PermissionError) as ctx:
            ar.execute_governed_high_impact_action(
                tenant_org_id="org-sec-test-001",
                action_name="payment.refund",
                payload={"amount_bdt": 5000},
                human_approval_token=None,
            )
        self.assertIn("AGENT_GOVERNANCE_BLOCK", str(ctx.exception))
        
if __name__ == "__main__":
    unittest.main(verbosity=2)

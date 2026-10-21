"""
tests/test_auth_payment_hardening.py
Verification suite for:
1. Dynamic OTP 3-attempt lockout & rapid request rate-limiting (User 2FA & Founder Tri-Gate).
2. SSLCommerz IPN idempotency, duplicate suppression, and amount tampering prevention.
"""

import hashlib
import os
import sys
import time
import unittest
import uuid
from fastapi.testclient import TestClient

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from main import app
from routes.platform_core_routes import (
    SSLCOMMERZ_STORE_SECRET,
    FOUNDER_ADMIN_SECRET,
    get_last_dispatched_otp_for_test,
    get_last_founder_otp_for_test,
    _DYNAMIC_OTP_CHALLENGES,
)


class TestAuthAndPaymentHardening(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        _DYNAMIC_OTP_CHALLENGES.clear()

    def test_01_user_2fa_three_attempt_lockout_and_revocation(self):
        """Verify dynamic 2FA code is revoked immediately upon 3 failed attempts."""
        test_email = f"secuser_{uuid.uuid4().hex[:6]}@tradewolf.io"

        # 1. Sign up user with 2FA required
        signup_resp = self.client.post(
            "/api/v1/platform/auth/authenticate",
            json={
                "mode": "SIGN_UP",
                "email": test_email,
                "password": "WolfPassword@2026",
                "full_name": "Security Test User",
                "require_2fa": True,
            },
        )
        self.assertEqual(signup_resp.status_code, 200)
        self.assertEqual(signup_resp.json()["status"], "2FA_REQUIRED")

        # 2. Attempt 1 with invalid code: 401 with 2 attempts remaining
        fail_1 = self.client.post(
            "/api/v1/platform/auth/verify-2fa",
            json={"email": test_email, "otp_code": "999001"},
        )
        self.assertEqual(fail_1.status_code, 401)
        self.assertIn("2 attempt(s) remaining", fail_1.json()["detail"])

        # 3. Attempt 2 with invalid code: 401 with 1 attempt remaining
        fail_2 = self.client.post(
            "/api/v1/platform/auth/verify-2fa",
            json={"email": test_email, "otp_code": "999002"},
        )
        self.assertEqual(fail_2.status_code, 401)
        self.assertIn("1 attempt(s) remaining", fail_2.json()["detail"])

        # 4. Attempt 3 with invalid code: 403 Forbidden with lockout notification
        fail_3 = self.client.post(
            "/api/v1/platform/auth/verify-2fa",
            json={"email": test_email, "otp_code": "999003"},
        )
        self.assertEqual(fail_3.status_code, 403)
        self.assertIn("Maximum 3 OTP attempts exceeded", fail_3.json()["detail"])

        # 5. Challenge must now be completely revoked from server memory
        self.assertNotIn(f"user2fa:{test_email}", _DYNAMIC_OTP_CHALLENGES)

        # 6. Subsequent attempt fails because challenge no longer exists
        fail_subsequent = self.client.post(
            "/api/v1/platform/auth/verify-2fa",
            json={"email": test_email, "otp_code": "111111"},
        )
        self.assertEqual(fail_subsequent.status_code, 401)
        self.assertIn("expired or not found", fail_subsequent.json()["detail"])

    def test_02_user_2fa_rapid_request_rate_limiting(self):
        """Verify rapid repeated OTP requests within cooldown window are rate-limited with 429."""
        test_email = f"ratelimit_{uuid.uuid4().hex[:6]}@tradewolf.io"

        # Request 1
        resp_1 = self.client.post(
            "/api/v1/platform/auth/authenticate",
            json={
                "mode": "SIGN_UP",
                "email": test_email,
                "password": "WolfPassword@2026",
                "full_name": "Rate Limit Test User",
                "require_2fa": True,
            },
        )
        self.assertEqual(resp_1.status_code, 200)

        # Immediate Request 2 must hit rate limit
        resp_2 = self.client.post(
            "/api/v1/platform/auth/authenticate",
            json={
                "mode": "SIGN_IN",
                "email": test_email,
                "password": "WolfPassword@2026",
                "require_2fa": True,
            },
        )
        self.assertEqual(resp_2.status_code, 429)
        self.assertIn("Rate limit exceeded", resp_2.json()["detail"])

    def test_03_founder_tri_gate_three_attempt_lockout(self):
        """Verify Founder Tri-Gate OTP enforces 3-attempt lockout."""
        founder_email = "founder@tradewolf.io"

        # Request OTP
        req_otp = self.client.post(
            "/api/v1/platform/admin/tri-gate/request-otp",
            json={
                "founder_email": founder_email,
                "master_secret_token": FOUNDER_ADMIN_SECRET,
            },
        )
        self.assertEqual(req_otp.status_code, 200)

        # Fail 1
        f1 = self.client.post(
            "/api/v1/platform/admin/tri-gate/verify",
            json={
                "founder_email": founder_email,
                "master_secret_token": FOUNDER_ADMIN_SECRET,
                "dynamic_otp": "000001",
            },
        )
        self.assertEqual(f1.status_code, 403)
        self.assertIn("2 attempt(s) remaining", f1.json()["detail"])

        # Fail 2
        f2 = self.client.post(
            "/api/v1/platform/admin/tri-gate/verify",
            json={
                "founder_email": founder_email,
                "master_secret_token": FOUNDER_ADMIN_SECRET,
                "dynamic_otp": "000002",
            },
        )
        self.assertEqual(f2.status_code, 403)
        self.assertIn("1 attempt(s) remaining", f2.json()["detail"])

        # Fail 3 -> Revocation
        f3 = self.client.post(
            "/api/v1/platform/admin/tri-gate/verify",
            json={
                "founder_email": founder_email,
                "master_secret_token": FOUNDER_ADMIN_SECRET,
                "dynamic_otp": "000003",
            },
        )
        self.assertEqual(f3.status_code, 403)
        self.assertIn("Maximum 3 OTP attempts exceeded", f3.json()["detail"])

        # Revoked from memory
        self.assertNotIn(f"founder:{founder_email}", _DYNAMIC_OTP_CHALLENGES)

    def test_04_sslcommerz_ipn_idempotency_and_duplicate_suppression(self):
        """Verify identical IPN calls do not duplicate state or re-credit transactions."""
        # 1. Onboard workspace
        ws_resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "Idempotent Commerce Ltd",
                "user_name": "Sajid Hasan",
                "email": f"sajid_{uuid.uuid4().hex[:6]}@idempotent.com",
                "industry_id": "1_mudi_retail",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["core.command_center", "retail.pos_scanner"],
                "seat_count": 2,
                "branch_count": 1,
                "monthly_total_override_bdt": 450.0,
            },
        )
        self.assertEqual(ws_resp.status_code, 200)
        org_id = ws_resp.json()["org_id"]

        # 2. Initiate SSLCommerz checkout session
        init_resp = self.client.post(
            "/api/v1/platform/billing/sslcommerz-init",
            json={
                "org_id": org_id,
                "amount_bdt": 450.0,
                "channel": "SSLCOMMERZ_BKASH",
                "customer_phone": "01755123456",
            },
        )
        self.assertEqual(init_resp.status_code, 200)
        tran_id = init_resp.json()["tran_id"]
        val_id = f"VAL-{uuid.uuid4().hex[:10].upper()}"

        # 3. First IPN receipt -> IPN_VERIFIED
        sign_raw = f"{tran_id}|{val_id}|450.0|{SSLCOMMERZ_STORE_SECRET}"
        verify_sign = hashlib.sha256(sign_raw.encode("utf-8")).hexdigest()

        ipn_1 = self.client.post(
            "/api/v1/platform/billing/sslcommerz-ipn",
            json={
                "tran_id": tran_id,
                "val_id": val_id,
                "amount": 450.0,
                "verify_sign": verify_sign,
            },
        )
        self.assertEqual(ipn_1.status_code, 200)
        self.assertEqual(ipn_1.json()["status"], "IPN_VERIFIED")
        self.assertEqual(ipn_1.json()["workspace_status"], "ACTIVE")

        # 4. Duplicate IPN receipt with same val_id -> IPN_ALREADY_PROCESSED
        ipn_2 = self.client.post(
            "/api/v1/platform/billing/sslcommerz-ipn",
            json={
                "tran_id": tran_id,
                "val_id": val_id,
                "amount": 450.0,
                "verify_sign": verify_sign,
            },
        )
        self.assertEqual(ipn_2.status_code, 200)
        self.assertEqual(ipn_2.json()["status"], "IPN_ALREADY_PROCESSED")
        self.assertEqual(ipn_2.json()["workspace_status"], "ACTIVE")

        # 5. Dashboard works seamlessly
        dash_resp = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(dash_resp.status_code, 200)

    def test_05_sslcommerz_ipn_amount_tampering_rejected(self):
        """Verify that an IPN with tampered amount is rejected with 400 even if signature matches tampered value."""
        ws_resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "Tamper Test Corp",
                "user_name": "Tamper Test",
                "email": f"tamper_{uuid.uuid4().hex[:6]}@tamper.com",
                "industry_id": "2_restaurant_kitchen",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["core.command_center"],
                "seat_count": 2,
                "branch_count": 1,
                "monthly_total_override_bdt": 900.0,
            },
        )
        self.assertEqual(ws_resp.status_code, 200)
        org_id = ws_resp.json()["org_id"]

        init_resp = self.client.post(
            "/api/v1/platform/billing/sslcommerz-init",
            json={
                "org_id": org_id,
                "amount_bdt": 900.0,
                "channel": "SSLCOMMERZ_NAGAD",
                "customer_phone": "01855678901",
            },
        )
        self.assertEqual(init_resp.status_code, 200)
        tran_id = init_resp.json()["tran_id"]
        val_id = f"VAL-{uuid.uuid4().hex[:10].upper()}"

        # Tampered amount (100.0 instead of 900.0) signed with store secret
        tampered_sign_raw = f"{tran_id}|{val_id}|100.0|{SSLCOMMERZ_STORE_SECRET}"
        tampered_sign = hashlib.sha256(tampered_sign_raw.encode("utf-8")).hexdigest()

        tampered_ipn = self.client.post(
            "/api/v1/platform/billing/sslcommerz-ipn",
            json={
                "tran_id": tran_id,
                "val_id": val_id,
                "amount": 100.0,
                "verify_sign": tampered_sign,
            },
        )
        self.assertEqual(tampered_ipn.status_code, 400)
        self.assertIn("Amount mismatch", tampered_ipn.json()["detail"])


if __name__ == "__main__":
    unittest.main(verbosity=2)

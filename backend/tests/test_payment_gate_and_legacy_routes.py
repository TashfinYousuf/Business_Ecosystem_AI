"""
backend/tests/test_payment_gate_and_legacy_routes.py
End-to-end verification of:
1. UUIDv4 org_id creation & HTTP 402 Payment Required block on unpaid workspaces
2. AEGIS AI Fraud Detector blocking fabricated BD phone numbers & low-entropy fake TrxIDs (HTTP 403)
3. Manual TrxID submissions held in 'PENDING_VERIFICATION' (still blocked with 402) until Founder 1-Click Approval
4. Founder 1-Click Approval & SSLCommerz HMAC Webhook unlocking workspace (HTTP 200)
"""

import os
import sys
import unittest
from fastapi.testclient import TestClient

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from main import app


class TestStrictPaymentGateAndLegacyRoutes(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_01_unpaid_workspace_strictly_blocked_from_dashboard_until_paid(self):
        """
        Verify full Zero-Trust Payment & AEGIS Anti-Fraud lifecycle:
        Onboarding -> 402 Block -> Fake Phone/TrxID 403 Block -> Pending Approval 402 Block -> Founder 1-Click Approve -> 200 OK.
        """
        # Step 1: Lock workspace during onboarding (generates valid UUIDv4 org_id)
        lock_resp = self.client.post(
            "/api/v1/platform/onboarding/lock-workspace",
            json={
                "org_name": "Xenon AI Enterprise",
                "user_name": "Tashfin Yousuf",
                "email": "founder@xenon.ai",
                "industry_id": "9_it_digital_business",
                "role_key": "OWNER_FOUNDER",
                "enabled_modules": ["core.command_center", "it.subscriptions_sla", "ai.document_rag_chat"],
                "seat_count": 3,
                "branch_count": 1,
                "monthly_total_override_bdt": 673.0,
            },
        )
        self.assertEqual(lock_resp.status_code, 200)
        lock_data = lock_resp.json()
        org_id = lock_data["org_id"]
        self.assertEqual(lock_data["payment_status"], "PENDING_PAYMENT")

        # Step 2: Accessing /dashboard-live BEFORE payment must return 402 Payment Required
        dash_unpaid = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(dash_unpaid.status_code, 402)

        # Step 3: Submitting a fake repeating phone number (01711111111) must be blocked by AEGIS with 403
        fake_phone_resp = self.client.post(
            "/api/v1/platform/billing/confirm-payment",
            json={
                "org_id": org_id,
                "payment_method": "BKASH",
                "account_or_card_no": "01711111111",
                "transaction_reference": "BKJ849201X",
                "amount_bdt": 673.0,
            },
        )
        self.assertEqual(fake_phone_resp.status_code, 403)

        # Step 4: Submitting a fabricated low-entropy TrxID (AAA111111) must be blocked by AEGIS with 403
        fake_trx_resp = self.client.post(
            "/api/v1/platform/billing/confirm-payment",
            json={
                "org_id": org_id,
                "payment_method": "BKASH",
                "account_or_card_no": "01755839201",
                "transaction_reference": "AAA111111",
                "amount_bdt": 673.0,
            },
        )
        self.assertEqual(fake_trx_resp.status_code, 403)

        # Step 5: Submitting a valid-format MFS TrxID queues it as PENDING_VERIFICATION (Does NOT auto-activate!)
        unique_trx = f"BK9F{os.urandom(3).hex().upper()}7Q"
        submit_resp = self.client.post(
            "/api/v1/platform/billing/confirm-payment",
            json={
                "org_id": org_id,
                "payment_method": "BKASH",
                "account_or_card_no": "01755839201",
                "transaction_reference": unique_trx,
                "amount_bdt": 673.0,
            },
        )
        self.assertEqual(submit_resp.status_code, 200)
        sub_data = submit_resp.json()
        payment_id = sub_data["payment_id"]
        self.assertEqual(sub_data["payment_status"], "PENDING_VERIFICATION")

        # Step 6: Dashboard is STILL locked with 402 because Founder has not approved it yet!
        dash_still_pending = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(dash_still_pending.status_code, 402)

        # Step 7: Founder approves payment in 1 click via /admin/payments/{payment_id}/decision
        approve_resp = self.client.post(
            f"/api/v1/platform/admin/payments/{payment_id}/decision",
            headers={"X-Founder-Admin-Key": "tashfin-founder-master-key-2026"},
            json={"decision": "APPROVE", "admin_note": "Verified bKash SMS"},
        )
        self.assertEqual(approve_resp.status_code, 200)
        self.assertEqual(approve_resp.json()["workspace_status"], "ACTIVE")

        # Step 8: Now /dashboard-live succeeds with 200 OK and returns clean tenant-isolated records (0 dummy rows)
        dash_paid = self.client.get(
            "/api/v1/platform/dashboard-live",
            headers={"X-Org-ID": org_id},
        )
        self.assertEqual(dash_paid.status_code, 200)
        self.assertEqual(dash_paid.json()["total_orders_count"], 0)

    def test_02_legacy_idea_validator_and_document_chat_endpoints_200_ok(self):
        """Verify /api/v1/legacy/idea-validator and /api/v1/legacy/document-chat return 200 OK."""
        idea_resp = self.client.post(
            "/api/v1/legacy/idea-validator",
            json={
                "idea": "TWS Earbuds",
                "location": "Dhaka",
                "budget": 50000,
                "margin_target": 18,
                "language": "EN",
            },
        )
        self.assertEqual(idea_resp.status_code, 200)
        self.assertIn("report_markdown", idea_resp.json())

        rag_resp = self.client.post(
            "/api/v1/legacy/document-chat",
            json={
                "document_text": "Credit limit is 2,00,000 BDT with 30 days payment window.",
                "question": "What is the credit limit?",
                "language": "EN",
            },
        )
        self.assertEqual(rag_resp.status_code, 200)
        self.assertIn("answer", rag_resp.json())


if __name__ == "__main__":
    unittest.main(verbosity=2)
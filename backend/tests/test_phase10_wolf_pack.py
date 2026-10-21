"""
backend/tests/test_phase10_wolf_pack.py
Unit and security tests for Phase 10 Wolf Pack B2B Group Buying & Verified RFQ Network.
"""

import os
import sys
import unittest

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from domain.wolf_pack_network import WolfPackNetworkEngine


class TestPhase10WolfPackNetwork(unittest.TestCase):

    def setUp(self):
        self.engine = WolfPackNetworkEngine()

    def test_unverified_buyer_blocked_from_wolf_pack(self):
        """Negative Test: Unverified organizations cannot join a Wolf Pack group-buying pool."""
        with self.assertRaises(PermissionError):
            self.engine.join_wolf_pack_pool(
                pool_id="wp-edible-oil-5l",
                buyer_org_id="org-unverified-rogue",
                quantity=50,
                escrow_deposit_bdt=20000.0,
            )

    def test_insufficient_escrow_deposit_blocked(self):
        """Negative Test: Joining with less than the required 10% escrow deposit is rejected."""
        self.engine.verify_organization_kyc("org-cumilla-retail", region="Cumilla")
        # 100 units * 3090 BDT * 10% = 30,900 BDT required
        with self.assertRaises(ValueError):
            self.engine.join_wolf_pack_pool(
                pool_id="wp-edible-oil-5l",
                buyer_org_id="org-cumilla-retail",
                quantity=100,
                escrow_deposit_bdt=5000.0,
            )

    def test_moq_threshold_reached_and_privacy_masking(self):
        """Verify pooling reaches MOQ target (500 cartons) and masks buyer org_id in public listings."""
        self.engine.verify_organization_kyc("org-dhaka-mart", region="Dhaka")
        # Existing pooled quantity is 180 + 170 = 350. Adding 160 reaches 510 (>= 500 MOQ).
        res = self.engine.join_wolf_pack_pool(
            pool_id="wp-edible-oil-5l",
            buyer_org_id="org-dhaka-mart",
            quantity=160,
            escrow_deposit_bdt=50000.0,
        )
        self.assertEqual(res["total_pooled_units"], 510)
        self.assertEqual(res["pool_status"], "MOQ_REACHED_RFQ_ACTIVE")
        self.assertGreater(res["estimated_buyer_savings_bdt"], 0)

        # Ensure public pool listing does not leak raw buyer_org_id
        public_pools = self.engine.list_public_pools()
        oil_pool = next(p for p in public_pools if p["pool_id"] == "wp-edible-oil-5l")
        serialized = str(oil_pool["participants_masked"])
        self.assertNotIn("org-dhaka-mart", serialized)

    def test_escrow_dispute_freezes_pool(self):
        """Verify raising a dispute immediately freezes escrow release."""
        dispute = self.engine.raise_escrow_dispute(
            pool_id="wp-edible-oil-5l",
            buyer_org_id="org-demo-1",
            reason="Batch packaging mismatch on inspection",
        )
        self.assertTrue(dispute["escrow_frozen"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
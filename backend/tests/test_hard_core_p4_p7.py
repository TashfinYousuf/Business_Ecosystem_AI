"""
backend/tests/test_hard_core_p4_p7.py
Verification test suite for Phase P4, P6, and P7 hard-core architectural moats:
- Commutative Delta-Sync & MFS TrxID Fraud Prevention
- 4-Tier Data Classification & Strict E2EE Server-Blind Vault
- Cryptographic Data Provenance Envelope ('No Fake Live Data' Rule)
- AEGIS-X-SENTINEL 2-Tier Security & Multi-Stage Kill Switch
"""

import os
import sys
import unittest
from datetime import datetime, timezone

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from domain.commutative_ledger_and_vault import (
    AegisTieredSecurityPlatform,
    CommutativeDeltaSyncLedger,
    DataClassificationTier,
    DataProvenanceEnvelope,
    DeltaOperation,
    FourTierPrivacyVault,
)


class TestHardCoreMoatsP4ToP7(unittest.TestCase):

    def test_provenance_blocks_ai_estimate_as_authoritative_record(self):
        """Non-Negotiable Rule #5: AI estimates or demo seeds cannot be marked as authoritative financial records."""
        with self.assertRaises(ValueError):
            DataProvenanceEnvelope(
                data={"predicted_revenue": 500000},
                source_type="AI_ESTIMATE",
                observed_at=datetime.now(timezone.utc).isoformat(),
                calculation_period="30d",
                confidence_score=0.88,
                is_authoritative_financial_record=True,
            )

        valid_ledger = DataProvenanceEnvelope(
            data={"verified_revenue": 480000},
            source_type="DB_LEDGER",
            observed_at=datetime.now(timezone.utc).isoformat(),
            calculation_period="30d",
            confidence_score=1.0,
            is_authoritative_financial_record=True,
        )
        self.assertTrue(valid_ledger.to_dict()["provenance"]["is_authoritative"])

    def test_four_tier_vault_enforces_strict_e2ee_and_tier3_encryption(self):
        """Verify Tier 3 envelope encryption and Tier 4 E2EE server-blindness."""
        vault = FourTierPrivacyVault()
        org_id = "org-bd-01"

        # Tier 3: Server encrypts at field level and can decrypt for authorized tenant
        rec_t3 = vault.store_classified_data(
            record_id="secret-bank-acc",
            org_id=org_id,
            tier=DataClassificationTier.TIER_3_HIGHLY_SENSITIVE,
            payload="Islami Bank A/C: 205011223344",
        )
        self.assertFalse(rec_t3.ai_indexing_allowed)
        decrypted = vault.decrypt_server_accessible_data(org_id, "secret-bank-acc")
        self.assertEqual(decrypted, "Islami Bank A/C: 205011223344")

        # Tier 4: Rejects unencrypted plaintext and blocks server-side decryption
        with self.assertRaises(PermissionError):
            vault.store_classified_data(
                record_id="private-contract",
                org_id=org_id,
                tier=DataClassificationTier.TIER_4_STRICT_E2EE,
                payload="Plaintext contract not allowed",
                is_already_client_encrypted=False,
            )

        rec_t4 = vault.store_classified_data(
            record_id="private-contract",
            org_id=org_id,
            tier=DataClassificationTier.TIER_4_STRICT_E2EE,
            payload="CLIENT_AES_GCM_CIPHERTEXT_BLOB_XYZ==",
            is_already_client_encrypted=True,
            client_key_fingerprint="SHA256:CLIENT_PUBKEY_99",
        )
        self.assertFalse(rec_t4.ai_indexing_allowed)
        with self.assertRaises(PermissionError):
            vault.decrypt_server_accessible_data(org_id, "private-contract")

    def test_commutative_delta_sync_and_duplicate_bkash_trxid_guard(self):
        """Verify concurrent offline stock deltas commute accurately and duplicate MFS TrxIDs are blocked."""
        ledger = CommutativeDeltaSyncLedger()
        org_id = "org-mudi-01"

        # Initial stock load: +100 sacks of Miniket Rice
        ledger.apply_delta_operation(
            DeltaOperation(
                op_id="op-1",
                idempotency_key="idem-1",
                org_id=org_id,
                entity_type="INVENTORY_STOCK",
                entity_id="miniket-25kg",
                delta_value=100.0,
            )
        )
        # Salesman A offline sale: -15 sacks
        ledger.apply_delta_operation(
            DeltaOperation(
                op_id="op-2",
                idempotency_key="idem-2",
                org_id=org_id,
                entity_type="INVENTORY_STOCK",
                entity_id="miniket-25kg",
                delta_value=-15.0,
            )
        )
        # Salesman B concurrent offline sale: -25 sacks
        ledger.apply_delta_operation(
            DeltaOperation(
                op_id="op-3",
                idempotency_key="idem-3",
                org_id=org_id,
                entity_type="INVENTORY_STOCK",
                entity_id="miniket-25kg",
                delta_value=-25.0,
            )
        )

        # Commutative result: 100 - 15 - 25 = 60.0 (No LWW overwrite loss!)
        self.assertEqual(ledger.get_current_balance(org_id, "INVENTORY_STOCK", "miniket-25kg"), 60.0)

        # Test MFS bKash TrxID Deduplication
        unique_mfs_trx = f"BKJ{os.urandom(4).hex().upper()}"
        ledger.apply_delta_operation(
            DeltaOperation(
                op_id="op-pay-1",
                idempotency_key="idem-pay-1",
                org_id=org_id,
                entity_type="CUSTOMER_DUE_LEDGER",
                entity_id="cust-rahim",
                delta_value=-5000.0,
                mfs_trx_id=unique_mfs_trx,
            )
        )
        with self.assertRaises(ValueError):
            # Attempting to reuse the same bKash TrxID on another payment
            ledger.apply_delta_operation(
                DeltaOperation(
                    op_id="op-pay-2",
                    idempotency_key="idem-pay-2",
                    org_id=org_id,
                    entity_type="CUSTOMER_DUE_LEDGER",
                    entity_id="cust-karim",
                    delta_value=-5000.0,
                    mfs_trx_id=unique_mfs_trx.lower(),
                )
            )


    def test_aegis_two_tier_security_and_kill_switch_contract(self):
        """Verify Free Baseline vs Paid AEGIS Pro anomaly guard and Kill-Switch job state reporting."""
        aegis = AegisTieredSecurityPlatform()
        org_id = "org-corp-01"

        # Free plan still enforces Mandatory Layer A authentication
        res_unauth = aegis.inspect_api_activity(org_id, has_aegis_pro_addon=False, records_requested=10, is_authenticated=False)
        self.assertFalse(res_unauth["allowed"])
        self.assertEqual(res_unauth["layer"], "LAYER_A_MANDATORY_CORE")

        # Paid AEGIS Pro blocks bulk data exfiltration burst (>500 rows)
        res_exfil = aegis.inspect_api_activity(org_id, has_aegis_pro_addon=True, records_requested=1200, is_authenticated=True)
        self.assertFalse(res_exfil["allowed"])
        self.assertEqual(res_exfil["layer"], "LAYER_B_AEGIS_PRO_ANOMALY_GUARD")

        # Kill-Switch distinguishes cancelled internal jobs vs in-flight external API calls
        aegis.register_running_agent_job(org_id, "job-internal-101", "inventory_forecast", is_external_call=False)
        aegis.register_running_agent_job(org_id, "job-whatsapp-102", "whatsapp_dispatch", is_external_call=True)

        kill_report = aegis.trigger_emergency_kill_switch(org_id, "sec-admin-1", "Anomalous agent loop")
        self.assertIn("job-internal-101", kill_report["cancelled_job_ids"])
        self.assertIn("job-whatsapp-102", kill_report["pending_external_confirmation_job_ids"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
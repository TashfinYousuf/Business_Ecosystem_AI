"""
backend/tests/test_iam_and_industry_engine.py
Automated positive and negative security tests for Enterprise IAM, Instant Block,
Maker-Checker Separation of Duties, Hash-Chained Audit Ledger, and Industry Stack Pricing.
"""

import os
import sys
import unittest

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
CORE_API_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "core-api"))
if CORE_API_DIR not in sys.path:
    sys.path.insert(0, CORE_API_DIR)

from domain.iam_rbac_engine import (
    EnterpriseIAMEngine,
    InstantBlockException,
    OrganizationMembership,
)
from domain.industry_profile_engine import IndustryWorkspaceEngine


class TestEnterpriseIAMAndIndustryEngine(unittest.TestCase):

    def setUp(self):
        self.iam = EnterpriseIAMEngine(environment="production")
        self.org_a = "org-xenon-ai-001"
        self.org_b = "org-competitor-999"

        # Register CTO, Accountant, and CFO in Org A
        self.iam.register_membership(
            OrganizationMembership(
                user_id="user-cto",
                org_id=self.org_a,
                role_key="CTO_IT_ADMIN",
                assigned_branch_ids={"branch-dhaka"},
            )
        )
        self.iam.register_membership(
            OrganizationMembership(
                user_id="user-accountant",
                org_id=self.org_a,
                role_key="ACCOUNTANT",
                assigned_branch_ids={"branch-cumilla"},
            )
        )
        self.iam.register_membership(
            OrganizationMembership(
                user_id="user-cfo",
                org_id=self.org_a,
                role_key="CFO_FINANCE_LEAD",
            )
        )

    def test_cross_tenant_access_instant_block(self):
        """Negative Test: User in Org A must be instantly blocked from accessing Org B."""
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.authorize_action(
                user_id="user-cfo",
                target_org_id=self.org_b,
                required_permission="finance.read",
            )
        self.assertEqual(ctx.exception.code, "INSTANT_BLOCK_TENANT_ISOLATION")

    def test_cto_blocked_from_hr_payroll_and_payments(self):
        """Negative Test: CTO can manage agents, but is instantly blocked from HR payroll or payment approval."""
        self.assertTrue(
            self.iam.authorize_action("user-cto", self.org_a, "agents.manage")
        )
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.authorize_action("user-cto", self.org_a, "hr.payroll.manage")
        self.assertEqual(ctx.exception.code, "INSTANT_BLOCK_UNAUTHORIZED_ROLE")

    def test_branch_scope_isolation_instant_block(self):
        """Negative Test: Accountant assigned to Cumilla branch is blocked from Dhaka branch records."""
        self.assertTrue(
            self.iam.authorize_action(
                "user-accountant", self.org_a, "finance.read", target_branch_id="branch-cumilla"
            )
        )
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.authorize_action(
                "user-accountant", self.org_a, "finance.read", target_branch_id="branch-dhaka"
            )
        self.assertEqual(ctx.exception.code, "INSTANT_BLOCK_BRANCH_SCOPE")

    def test_maker_checker_separation_of_duties(self):
        """Negative Test: CFO cannot self-approve a payment they initiated themselves."""
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.authorize_action(
                user_id="user-cfo",
                target_org_id=self.org_a,
                required_permission="payments.approve",
                transaction_amount_bdt=50000.0,
                initiated_by_user_id="user-cfo",
            )
        self.assertEqual(ctx.exception.code, "INSTANT_BLOCK_SEPARATION_OF_DUTIES")

        # Approving a payment initiated by the accountant succeeds
        self.assertTrue(
            self.iam.authorize_action(
                user_id="user-cfo",
                target_org_id=self.org_a,
                required_permission="payments.approve",
                transaction_amount_bdt=50000.0,
                initiated_by_user_id="user-accountant",
            )
        )

    def test_disabled_module_entitlement_instant_block(self):
        """Negative Test: Accessing an API belonging to a disabled module triggers instant block."""
        enabled_stack = {"core.command_center", "retail.pos_quick_sale"}
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.authorize_action(
                user_id="user-cfo",
                target_org_id=self.org_a,
                required_permission="finance.read",
                enabled_org_modules=enabled_stack,
                required_module="importer.lc_landed_cost",
            )
        self.assertEqual(ctx.exception.code, "INSTANT_BLOCK_MODULE_DISABLED")

    def test_production_blocks_fixed_1234_otp(self):
        """Negative Test: Fixed demo OTP '1234' must be rejected in production mode."""
        with self.assertRaises(InstantBlockException) as ctx:
            self.iam.verify_otp_challenge("1234", "1234")
        self.assertEqual(ctx.exception.code, "SECURITY_POLICY_VIOLATION")

    def test_tamper_evident_hash_chained_audit_ledger(self):
        """Verify cryptographic HMAC audit chain detects any internal tampering."""
        self.iam.authorize_action("user-cfo", self.org_a, "finance.read")
        self.assertTrue(self.iam.verify_audit_chain_integrity())

        # Simulate rogue internal DB admin tampering with an audit entry
        self.iam._audit_chain[0].decision = "TAMPERED_DECISION"
        self.assertFalse(self.iam.verify_audit_chain_integrity())

    def test_industry_workspace_and_dynamic_pricing_stack(self):
        """Verify Mudi Shop vs Restaurant workspace surfaces and dynamic cost reduction when disabling modules."""
        mudi_full = IndustryWorkspaceEngine.build_workspace_manifest("1_mudi_retail")
        mudi_minimal = IndustryWorkspaceEngine.build_workspace_manifest(
            "1_mudi_retail",
            custom_disabled_modules=["ai.smart_memo_scanner", "commerce.inventory_stock"],
        )

        # Disabling optional modules must dynamically reduce the monthly price
        self.assertLess(
            mudi_minimal["pricing_breakdown"]["estimated_monthly_total_bdt"],
            mudi_full["pricing_breakdown"]["estimated_monthly_total_bdt"],
        )
        # Mandatory core security must never be disabled even if requested
        mudi_attempt_disable_security = IndustryWorkspaceEngine.build_workspace_manifest(
            "1_mudi_retail",
            custom_disabled_modules=["security.aegis_baseline"],
        )
        self.assertIn("security.aegis_baseline", mudi_attempt_disable_security["enabled_modules"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
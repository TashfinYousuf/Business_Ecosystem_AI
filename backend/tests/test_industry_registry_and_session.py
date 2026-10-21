"""
backend/tests/test_industry_registry_and_session.py
Comprehensive tests for:
1. Top 10 Canonical Industry Registry API (/api/v1/platform/industries/registry)
2. Authoritative Session Context API (/api/v1/platform/auth/session-context)
3. Workspace Module Reconfiguration API (/api/v1/platform/workspaces/modules/configure)
4. Industry Aliasing & Backwards Compatibility
"""

import unittest
from fastapi.testclient import TestClient
import sys
import os

# Ensure backend root is on path
backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "core-api"))
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from main import app
from domain.industry_profile_engine import (
    INDUSTRY_PROFILES,
    IndustryWorkspaceEngine,
    normalize_industry_id,
)


class TestIndustryRegistryAndSessionContext(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.valid_org_id = "00000000-0000-0000-0000-000000000001"

    def test_canonical_10_profiles_exist(self):
        canonical_archetypes = [
            "retail_commerce",
            "restaurant_food",
            "wholesale_distribution",
            "import_export_trade",
            "manufacturing_industrial",
            "ecommerce_digital",
            "it_software_services",
            "professional_services",
            "construction_property",
            "agriculture_agro_trade",
        ]
        for key in canonical_archetypes:
            self.assertIn(key, INDUSTRY_PROFILES, f"Missing canonical profile: {key}")
            profile = INDUSTRY_PROFILES[key]
            self.assertIn("name_en", profile)
            self.assertIn("name_bn", profile)
            self.assertIn("default_modules", profile)

    def test_legacy_aliases_resolve_correctly(self):
        self.assertEqual(normalize_industry_id("1_mudi_retail"), "retail_commerce")
        self.assertEqual(normalize_industry_id("2_restaurant_kitchen"), "restaurant_food")
        self.assertEqual(normalize_industry_id("3_wholesale_distribution"), "wholesale_distribution")
        self.assertEqual(normalize_industry_id("4_importer_trading"), "import_export_trade")
        self.assertEqual(normalize_industry_id("5_manufacturer_factory"), "manufacturing_industrial")
        self.assertEqual(normalize_industry_id("6_fashion_garments"), "ecommerce_digital")
        self.assertEqual(normalize_industry_id("retail"), "retail_commerce")
        self.assertEqual(normalize_industry_id("construction"), "construction_property")
        self.assertEqual(normalize_industry_id("agriculture"), "agriculture_agro_trade")

    def test_get_industry_registry_catalog_endpoint(self):
        resp = self.client.get(
            "/api/v1/platform/industries/registry",
            headers={"X-Org-ID": self.valid_org_id},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "SUCCESS")
        self.assertEqual(data["total_archetypes"], 10)
        self.assertGreaterEqual(len(data["modules"]), 20)
        self.assertGreaterEqual(len(data["roles"]), 5)

    def test_get_authoritative_session_context(self):
        resp = self.client.get(
            "/api/v1/platform/auth/session-context",
            headers={"X-Org-ID": self.valid_org_id},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["authenticated"])
        self.assertIn("user", data)
        self.assertIn("tenant", data)
        self.assertIn("permissions", data)
        self.assertIn("navigation_surfaces", data)
        surfaces = data["navigation_surfaces"]
        self.assertIn("COMMAND_CENTER", surfaces)
        self.assertIn("INDUSTRY_WORKSPACE", surfaces)
        self.assertIn("INTELLIGENCE_TOOLS", surfaces)
        self.assertIn("SECURITY_AEGIS", surfaces)

    def test_configure_modules_forbidden_for_non_admin(self):
        payload = {
            "enabled_modules": ["core.command_center", "retail.pos_quick_sale"],
            "seat_count": 2,
            "branch_count": 1,
        }
        resp = self.client.post(
            "/api/v1/platform/workspaces/modules/configure",
            headers={
                "X-Org-ID": self.valid_org_id,
                "X-User-Role": "SALES_EXECUTIVE",
            },
            json=payload,
        )
        self.assertEqual(resp.status_code, 403)

    def test_configure_modules_authorized_for_owner(self):
        payload = {
            "enabled_modules": [
                "core.command_center",
                "security.aegis_baseline",
                "commerce.inventory_stock",
                "wholesale.dealer_credit",
            ],
            "seat_count": 3,
            "branch_count": 2,
        }
        resp = self.client.post(
            "/api/v1/platform/workspaces/modules/configure",
            headers={
                "X-Org-ID": self.valid_org_id,
                "X-User-Role": "OWNER_FOUNDER",
            },
            json=payload,
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "SUCCESS")
        self.assertIn("manifest", data)
        self.assertIn("wholesale.dealer_credit", data["manifest"]["enabled_modules"])


if __name__ == "__main__":
    unittest.main()


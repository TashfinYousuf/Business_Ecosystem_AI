"""
backend/core-api/domain/industry_profile_engine.py
Industry Experience Engine (Top 10 Bangladesh Profiles), Declarative Module Registry,
3-Surface Navigation Coherence Mapper, and 'Build Your Stack' Dynamic Pricing Calculator.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set


@dataclass
class ModuleSpec:
    module_id: str
    title_en: str
    title_bn: str
    surface: str  # "COMMAND_CENTER", "INDUSTRY_WORKSPACE", "INTELLIGENCE_TOOLS", "SECURITY_AEGIS"
    monthly_price_bdt: float
    is_mandatory_core: bool = False
    dependencies: List[str] = field(default_factory=list)
    required_permission: str = "core.dashboard.read"


# Declarative Module Registry (Supports Build-Your-Stack Modular Pricing)
MODULE_REGISTRY: Dict[str, ModuleSpec] = {
    # Mandatory Core (Free across all plans - Never disabled)
    "core.command_center": ModuleSpec(
        module_id="core.command_center",
        title_en="Command Center Overview",
        title_bn="কমার্শিয়াল কমান্ড সেন্টার",
        surface="COMMAND_CENTER",
        monthly_price_bdt=0.0,
        is_mandatory_core=True,
        required_permission="core.dashboard.read",
    ),
    "security.aegis_baseline": ModuleSpec(
        module_id="security.aegis_baseline",
        title_en="AEGIS Core Protection (Free Baseline)",
        title_bn="এজিস কোর সিকিউরিটি (বেসিক ফ্রি)",
        surface="SECURITY_AEGIS",
        monthly_price_bdt=0.0,
        is_mandatory_core=True,
        required_permission="core.dashboard.read",
    ),

    # Surface 2: Industry Operational Modules
    "retail.pos_quick_sale": ModuleSpec(
        module_id="retail.pos_quick_sale",
        title_en="Quick Sale & POS Counter",
        title_bn="দ্রুত বিক্রি ও ক্যাশ কাউন্টার (POS)",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=199.0,
        required_permission="pos.operate",
    ),
    "commerce.baki_ledger": ModuleSpec(
        module_id="commerce.baki_ledger",
        title_en="Customer Dues (Baki) & Collections",
        title_bn="বাকির খাতা ও তাগাদা আদায়",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=149.0,
        required_permission="customers.dues.read",
    ),
    "commerce.inventory_stock": ModuleSpec(
        module_id="commerce.inventory_stock",
        title_en="Inventory & Stock Alerts",
        title_bn="পণ্য স্টক ও গোডাউন হিসাব",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=249.0,
        required_permission="inventory.read",
    ),
    "restaurant.kitchen_kot": ModuleSpec(
        module_id="restaurant.kitchen_kot",
        title_en="Table, Menu & Kitchen Order Ticket (KOT)",
        title_bn="টেবিল, মেনু ও কিচেন স্ট্যাটাস",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=299.0,
        dependencies=["retail.pos_quick_sale"],
        required_permission="kitchen.operate",
    ),
    "restaurant.recipe_costing": ModuleSpec(
        module_id="restaurant.recipe_costing",
        title_en="Recipe Costing & Food Inventory",
        title_bn="রেসিপি কস্টিং ও কাঁচামাল হিসাব",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=249.0,
        dependencies=["commerce.inventory_stock"],
        required_permission="inventory.read",
    ),
    "wholesale.dealer_credit": ModuleSpec(
        module_id="wholesale.dealer_credit",
        title_en="Bulk Orders, Price Tiers & Dealer Credit",
        title_bn="পাইকারি অর্ডার, ডিলার নেটওয়ার্ক ও ক্রেডিট",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=399.0,
        dependencies=["commerce.inventory_stock", "commerce.baki_ledger"],
        required_permission="orders.create",
    ),
    "importer.lc_landed_cost": ModuleSpec(
        module_id="importer.lc_landed_cost",
        title_en="Import LC, FX Exposure & Landed Cost",
        title_bn="এলসি (LC), ডলার রেট ও ল্যান্ডেড কস্ট",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=499.0,
        required_permission="finance.read",
    ),
    "manufacturing.bom_production": ModuleSpec(
        module_id="manufacturing.bom_production",
        title_en="Bill of Materials (BOM) & Factory Work Orders",
        title_bn="ফ্যাক্টরি প্রোডাকশন ও কাঁচামাল (BOM)",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=599.0,
        dependencies=["commerce.inventory_stock"],
        required_permission="manufacturing.bom.manage",
    ),
    "garments.style_matrix": ModuleSpec(
        module_id="garments.style_matrix",
        title_en="Style/Size/Color Matrix & Export Lot",
        title_bn="গার্মেন্টস স্টাইল/সাইজ/কালার ও এক্সপোর্ট",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=549.0,
        dependencies=["commerce.inventory_stock"],
        required_permission="inventory.read",
    ),
    "pharmacy.expiry_batch": ModuleSpec(
        module_id="pharmacy.expiry_batch",
        title_en="Medicine Batch & Expiry Radar",
        title_bn="ওষুধের ব্যাচ ও মেয়াদোত্তীর্ণ ট্র্যাকার",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=299.0,
        dependencies=["commerce.inventory_stock"],
        required_permission="inventory.read",
    ),
    "services.projects_billing": ModuleSpec(
        module_id="services.projects_billing",
        title_en="Client Projects, Timesheets & Milestones",
        title_bn="ক্লায়েন্ট প্রজেক্ট, চুক্তি ও বিলিং",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=349.0,
        required_permission="projects.manage",
    ),
    "it.subscriptions_sla": ModuleSpec(
        module_id="it.subscriptions_sla",
        title_en="SaaS Subscriptions, Support Tickets & SLA",
        title_bn="সাবস্ক্রিপশন, সাপোর্ট টিকেট ও এসএলএ",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=399.0,
        required_permission="projects.manage",
    ),
    "corporate.multi_branch_hr": ModuleSpec(
        module_id="corporate.multi_branch_hr",
        title_en="Multi-Branch Consolidation, HR & Payroll",
        title_bn="মাল্টি-ব্রাঞ্চ রিপোর্ট, এইচআর ও পেরোল",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=799.0,
        required_permission="hr.employees.read",
    ),

    # Surface 3: AI Intelligence & Multimodal Tools (Ported Legacy Strengths)
    "ai.smart_memo_scanner": ModuleSpec(
        module_id="ai.smart_memo_scanner",
        title_en="3-Tab AI Memo OCR & Voice Order Scanner",
        title_bn="এআই মেমো স্ক্যানার ও ভয়েস অর্ডার",
        surface="INTELLIGENCE_TOOLS",
        monthly_price_bdt=199.0,
        required_permission="orders.create",
    ),
    "ai.live_market_terminal": ModuleSpec(
        module_id="ai.live_market_terminal",
        title_en="Live Market Terminal & Arbitrage Scanner",
        title_bn="লাইভ মার্কেট টার্মিনাল ও প্রাইস আরবিট্রাজ",
        surface="INTELLIGENCE_TOOLS",
        monthly_price_bdt=249.0,
        required_permission="core.dashboard.read",
    ),
    "ai.supplier_trust_radar": ModuleSpec(
        module_id="ai.supplier_trust_radar",
        title_en="Supplier Trust Radar & Scam Alerts",
        title_bn="সাপ্লায়ার ট্রাস্ট রাডার ও স্ক্যাম অ্যালার্ট",
        surface="INTELLIGENCE_TOOLS",
        monthly_price_bdt=149.0,
        required_permission="suppliers.read",
    ),
    "ai.capital_risk_shield": ModuleSpec(
        module_id="ai.capital_risk_shield",
        title_en="Safe Investment Guide & Capital Shield",
        title_bn="ক্যাপিটাল রিস্ক শিল্ড ও নিরাপদ বিনিয়োগ গাইড",
        surface="INTELLIGENCE_TOOLS",
        monthly_price_bdt=199.0,
        required_permission="finance.read",
    ),
    "ai.document_rag_chat": ModuleSpec(
        module_id="ai.document_rag_chat",
        title_en="Document Chat AI (PDF/CSV RAG)",
        title_bn="ডকুমেন্ট চ্যাট এআই (RAG প্রশ্নোত্তর)",
        surface="INTELLIGENCE_TOOLS",
        monthly_price_bdt=199.0,
        required_permission="core.dashboard.read",
    ),

    # Additional Domain Modules for Top 10 Archetypes
    "ecommerce.courier_fulfillment": ModuleSpec(
        module_id="ecommerce.courier_fulfillment",
        title_en="Courier API Booking & Return Radar",
        title_bn="কুরিয়ার এপিআই বুকিং ও রিটার্ন ট্র্যাকার",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=299.0,
        required_permission="orders.create",
    ),
    "construction.boq_materials": ModuleSpec(
        module_id="construction.boq_materials",
        title_en="Bill of Quantities (BOQ) & Site Variance",
        title_bn="বিওকিউ মালামাল ও সাইট বাজেট",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=499.0,
        required_permission="projects.manage",
    ),
    "agriculture.lot_procurement": ModuleSpec(
        module_id="agriculture.lot_procurement",
        title_en="Harvest Lot Procurement & Perishables Radar",
        title_bn="ফসল লট সংগ্রহ ও পচনশীল স্টক রাডার",
        surface="INDUSTRY_WORKSPACE",
        monthly_price_bdt=349.0,
        required_permission="inventory.read",
    ),

    # Layer C: AEGIS-X-SENTINEL Pro Security Add-ons
    "security.aegis_pro_anomaly": ModuleSpec(
        module_id="security.aegis_pro_anomaly",
        title_en="AEGIS Pro: AI Behavior & Exfiltration Anomaly Detection",
        title_bn="এজিস প্রো: এআই ফায়ারওয়াল ও অ্যানোমালি ডিটেকশন",
        surface="SECURITY_AEGIS",
        monthly_price_bdt=499.0,
        required_permission="security.incidents.read",
    ),
    "security.aegis_enterprise_vault": ModuleSpec(
        module_id="security.aegis_enterprise_vault",
        title_en="AEGIS Enterprise: E2EE Vault, Maker-Checker & Audit SIEM",
        title_bn="এজিস এন্টারপ্রাইজ: E2EE ভল্ট ও ক্রিপ্টোগ্রাফিক অডিট",
        surface="SECURITY_AEGIS",
        monthly_price_bdt=999.0,
        dependencies=["security.aegis_pro_anomaly"],
        required_permission="security.policies.manage",
    ),
}


# Top 10 Bangladesh Industry Profiles Registry (Master Plan Section 3.2 & 4.3)
INDUSTRY_PROFILES: Dict[str, Dict[str, Any]] = {
    "1_mudi_retail": {
        "industry_id": "1_mudi_retail",
        "name_en": "Local Mudi Shop & Convenience Retail",
        "name_bn": "মুদি দোকান ও খুচরা ব্যবসা",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "COMFORTABLE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "commerce.baki_ledger",
            "commerce.inventory_stock", "ai.smart_memo_scanner",
        ],
        "terminology_bn": {
            "orders": "আজকের বিক্রি",
            "customers": "বাকির খাতা",
            "inventory": "দোকানের মাল / স্টক",
            "suppliers": "মহাজন / পার্টি",
        },
    },
    "2_restaurant_kitchen": {
        "industry_id": "2_restaurant_kitchen",
        "name_en": "Restaurant, Cafe & Cloud Kitchen",
        "name_bn": "রেস্টুরেন্ট, ক্যাফে ও ক্লাউড কিচেন",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "restaurant.kitchen_kot",
            "commerce.inventory_stock", "restaurant.recipe_costing",
        ],
        "terminology_bn": {
            "orders": "টেবিল ও ডেলিভারি অর্ডার",
            "customers": "কাস্টমার",
            "inventory": "কাঁচামাল ও কিচেন স্টক",
            "suppliers": "বাজার ও সাপ্লায়ার",
        },
    },
    "3_wholesale_distribution": {
        "industry_id": "3_wholesale_distribution",
        "name_en": "Wholesale, Arat & Distribution",
        "name_bn": "পাইকারি আড়ৎ ও ডিস্ট্রিবিউশন",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "commerce.baki_ledger",
            "wholesale.dealer_credit", "ai.smart_memo_scanner",
            "ai.live_market_terminal", "ai.supplier_trust_radar",
        ],
        "terminology_bn": {
            "orders": "পাইকারি চালান ও ডিও (DO)",
            "customers": "পার্টি ও ডিলার খাতা",
            "inventory": "গুদাম / গোডাউন স্টক",
            "suppliers": "মিল ও ইমপোর্টার",
        },
    },
    "4_importer_trading": {
        "industry_id": "4_importer_trading",
        "name_en": "Importer & Commercial Trading House",
        "name_bn": "ইমপোর্টার ও ট্রেডিং কোম্পানি",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "commerce.baki_ledger",
            "wholesale.dealer_credit", "importer.lc_landed_cost",
            "ai.live_market_terminal", "ai.capital_risk_shield",
        ],
        "terminology_bn": {
            "orders": "শিপমেন্ট ও সেলস কন্ট্রাক্ট",
            "customers": "পাইকারি বায়ার",
            "inventory": "বন্ডেড ও পোর্ট ওয়্যারহাউস",
            "suppliers": "ফরেন এক্সপোর্টার ও এলসি",
        },
    },
    "5_manufacturer_factory": {
        "industry_id": "5_manufacturer_factory",
        "name_en": "Manufacturer & Industrial Factory",
        "name_bn": "ম্যানুফ্যাকচারিং ও কলকারখানা",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "manufacturing.bom_production",
            "wholesale.dealer_credit", "commerce.baki_ledger",
        ],
        "terminology_bn": {
            "orders": "প্রোডাকশন ও ওয়ার্ক অর্ডার",
            "customers": "ডিস্ট্রিবিউটর",
            "inventory": "কাঁচামাল ও ফিনিশড গুডস",
            "suppliers": "কাঁচামাল সাপ্লায়ার",
        },
    },
    "6_fashion_garments": {
        "industry_id": "6_fashion_garments",
        "name_en": "Fashion Brand, Garments & Textile",
        "name_bn": "ফ্যাশন হাউস, গার্মেন্টস ও টেক্সটাইল",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "garments.style_matrix",
            "retail.pos_quick_sale",
        ],
        "terminology_bn": {
            "orders": "বায়িং অর্ডার ও শোরুম সেল",
            "customers": "বায়ার ও ক্রেতা",
            "inventory": "স্টাইল, সাইজ ও থান কাপড়",
            "suppliers": "ইয়ার্ন ও অ্যাক্সেসরিজ সাপ্লায়ার",
        },
    },
    "7_pharmacy_healthcare": {
        "industry_id": "7_pharmacy_healthcare",
        "name_en": "Pharmacy & Healthcare Retail",
        "name_bn": "ফার্মেসি ও মেডিকেল স্টোর",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "commerce.inventory_stock",
            "pharmacy.expiry_batch", "commerce.baki_ledger",
        ],
        "terminology_bn": {
            "orders": "প্রেসক্রিপশন ও ওষুধ বিক্রি",
            "customers": "রোগী ও কাস্টমার খাতা",
            "inventory": "ওষুধের ব্যাচ ও মেয়াদ স্টক",
            "suppliers": "ফার্মাসিউটিক্যাল ডিপো",
        },
    },
    "8_professional_agency": {
        "industry_id": "8_professional_agency",
        "name_en": "Professional Services & Creative Agency",
        "name_bn": "প্রফেশনাল সার্ভিস ও এজেন্সি",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "COMFORTABLE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "services.projects_billing", "commerce.baki_ledger",
            "ai.document_rag_chat",
        ],
        "terminology_bn": {
            "orders": "ক্লায়েন্ট প্রজেক্ট ও ওয়ার্ক অর্ডার",
            "customers": "ক্লায়েন্ট রিটেনার",
            "inventory": "সার্ভিস ক্যাটালগ",
            "suppliers": "ফ্রিল্যান্সার ও ভেন্ডর",
        },
    },
    "9_it_digital_business": {
        "industry_id": "9_it_digital_business",
        "name_en": "IT Company, Software & Digital Business",
        "name_bn": "আইটি কোম্পানি ও ডিজিটাল বিজনেস",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "services.projects_billing", "it.subscriptions_sla",
            "ai.document_rag_chat", "security.aegis_pro_anomaly",
        ],
        "terminology_bn": {
            "orders": "সাবস্ক্রিপশন ও স্প্রিন্ট ডেলিভারি",
            "customers": "এন্টারপ্রাইজ ক্লায়েন্ট",
            "inventory": "ক্লাউড ও লাইসেন্স অ্যাসেট",
            "suppliers": "ক্লাউড ও এপিআই প্রোভাইডার",
        },
    },
    "10_corporate_enterprise": {
        "industry_id": "10_corporate_enterprise",
        "name_en": "Multi-Branch Corporate & Enterprise Group",
        "name_bn": "মাল্টি-ব্রাঞ্চ কর্পোরেট ও গ্রুপ অব কোম্পানিজ",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "corporate.multi_branch_hr", "commerce.inventory_stock",
            "wholesale.dealer_credit", "ai.capital_risk_shield",
            "ai.document_rag_chat", "security.aegis_pro_anomaly",
            "security.aegis_enterprise_vault",
        ],
        "terminology_bn": {
            "orders": "কর্পোরেট প্রকিউরমেন্ট ও সেলস",
            "customers": "বিটুবি অ্যাকাউন্টস",
            "inventory": "সেন্ট্রাল সাপ্লাই চেইন",
            "suppliers": "এনলিস্টেড ভেন্ডর",
        },
    },

    # Canonical 10 Industry Product Archetypes
    "retail_commerce": {
        "industry_id": "retail_commerce",
        "name_en": "Retail & Local Commerce",
        "name_bn": "মুদি দোকান ও খুচরা ব্যবসা",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "COMFORTABLE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "commerce.baki_ledger",
            "commerce.inventory_stock", "ai.smart_memo_scanner",
        ],
        "terminology_bn": {
            "orders": "আজকের বিক্রি",
            "customers": "বাকির খাতা",
            "inventory": "দোকানের মাল / স্টক",
            "suppliers": "মহাজন / পার্টি",
        },
    },
    "restaurant_food": {
        "industry_id": "restaurant_food",
        "name_en": "Restaurant & Food Service",
        "name_bn": "রেস্টুরেন্ট, ক্যাফে ও ক্লাউড কিচেন",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "restaurant.kitchen_kot",
            "commerce.inventory_stock", "restaurant.recipe_costing",
        ],
        "terminology_bn": {
            "orders": "টেবিল ও ডেলিভারি অর্ডার",
            "customers": "কাস্টমার",
            "inventory": "কাঁচামাল ও কিচেন স্টক",
            "suppliers": "বাজার ও সাপ্লায়ার",
        },
    },
    "wholesale_distribution": {
        "industry_id": "wholesale_distribution",
        "name_en": "Wholesale & Distribution",
        "name_bn": "পাইকারি আড়ৎ ও ডিস্ট্রিবিউশন",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "commerce.baki_ledger",
            "wholesale.dealer_credit", "ai.smart_memo_scanner",
            "ai.live_market_terminal", "ai.supplier_trust_radar",
        ],
        "terminology_bn": {
            "orders": "পাইকারি চালান ও ডিও (DO)",
            "customers": "পার্টি ও ডিলার খাতা",
            "inventory": "গুদাম / গোডাউন স্টক",
            "suppliers": "মিল ও ইমপোর্টার",
        },
    },
    "import_export_trade": {
        "industry_id": "import_export_trade",
        "name_en": "Import, Export & Trading",
        "name_bn": "ইমপোর্টার ও ট্রেডিং কোম্পানি",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "commerce.baki_ledger",
            "wholesale.dealer_credit", "importer.lc_landed_cost",
            "ai.live_market_terminal", "ai.capital_risk_shield",
        ],
        "terminology_bn": {
            "orders": "শিপমেন্ট ও সেলস কন্ট্রাক্ট",
            "customers": "পাইকারি বায়ার",
            "inventory": "বন্ডেড ও পোর্ট ওয়্যারহাউস",
            "suppliers": "ফরেন এক্সপোর্টার ও এলসি",
        },
    },
    "manufacturing_industrial": {
        "industry_id": "manufacturing_industrial",
        "name_en": "Manufacturing & Industrial",
        "name_bn": "ম্যানুফ্যাকচারিং ও কলকারখানা",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "manufacturing.bom_production",
            "wholesale.dealer_credit", "commerce.baki_ledger",
        ],
        "terminology_bn": {
            "orders": "প্রোডাকশন ও ওয়ার্ক অর্ডার",
            "customers": "ডিস্ট্রিবিউটর",
            "inventory": "কাঁচামাল ও ফিনিশড গুডস",
            "suppliers": "কাঁচামাল সাপ্লায়ার",
        },
    },
    "ecommerce_digital": {
        "industry_id": "ecommerce_digital",
        "name_en": "E-commerce & Digital Commerce",
        "name_bn": "ই-কমার্স ও অনলাইন শপ",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "retail.pos_quick_sale", "commerce.inventory_stock",
            "ecommerce.courier_fulfillment", "ai.smart_memo_scanner",
        ],
        "terminology_bn": {
            "orders": "অনলাইন পার্সেল ও অর্ডার",
            "customers": "অনলাইন ক্রেতা",
            "inventory": "ডিজিটাল ক্যাটালগ ও স্টক",
            "suppliers": "সাপ্লায়ার ও সোর্সিং পার্টনার",
        },
    },
    "it_software_services": {
        "industry_id": "it_software_services",
        "name_en": "IT, Software & Digital Services",
        "name_bn": "আইটি কোম্পানি ও ডিজিটাল বিজনেস",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "DENSE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "services.projects_billing", "it.subscriptions_sla",
            "ai.document_rag_chat", "security.aegis_pro_anomaly",
        ],
        "terminology_bn": {
            "orders": "সাবস্ক্রিপশন ও স্প্রিন্ট ডেলিভারি",
            "customers": "এন্টারপ্রাইজ ক্লায়েন্ট",
            "inventory": "ক্লাউড ও লাইসেন্স অ্যাসেট",
            "suppliers": "ক্লাউড ও এপিআই প্রোভাইডার",
        },
    },
    "professional_services": {
        "industry_id": "professional_services",
        "name_en": "Professional & Business Services",
        "name_bn": "প্রফেশনাল সার্ভিস ও এজেন্সি",
        "rollout_wave": "WAVE_2_EXPANSION",
        "default_density": "COMFORTABLE",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "services.projects_billing", "commerce.baki_ledger",
            "ai.document_rag_chat",
        ],
        "terminology_bn": {
            "orders": "ক্লায়েন্ট প্রজেক্ট ও ওয়ার্ক অর্ডার",
            "customers": "ক্লায়েন্ট রিটেনার",
            "inventory": "সার্ভিস ক্যাটালগ",
            "suppliers": "ফ্রিল্যান্সার ও ভেন্ডর",
        },
    },
    "construction_property": {
        "industry_id": "construction_property",
        "name_en": "Construction & Property",
        "name_bn": "কনস্ট্রাকশন ও রিয়েল এস্টেট",
        "rollout_wave": "WAVE_3_ADVANCED",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "construction.boq_materials",
            "wholesale.dealer_credit", "ai.capital_risk_shield",
        ],
        "terminology_bn": {
            "orders": "সাইট প্রজেক্ট ও সাব-কন্ট্রাক্ট",
            "customers": "প্রপার্টি বা ফ্ল্যাট ক্রেতা",
            "inventory": "রড, সিমেন্ট ও সাইট মালামাল",
            "suppliers": "ইস্পাত ও সিমেন্ট মিল",
        },
    },
    "agriculture_agro_trade": {
        "industry_id": "agriculture_agro_trade",
        "name_en": "Agriculture, Agro-trade & Food Supply",
        "name_bn": "কৃষি, এগ্রো-ট্রেড ও খাদ্য সরবরাহ",
        "rollout_wave": "WAVE_1_PILOT",
        "default_density": "STANDARD",
        "default_modules": [
            "core.command_center", "security.aegis_baseline",
            "commerce.inventory_stock", "agriculture.lot_procurement",
            "wholesale.dealer_credit", "ai.live_market_terminal",
        ],
        "terminology_bn": {
            "orders": "ফসল সংগ্রহ ও চালান",
            "customers": "পাইকারি আড়ৎদার ও প্রসেসর",
            "inventory": "কোল্ড স্টোরেজ ও পচনশীল স্টক",
            "suppliers": "কৃষক ও স্থানীয় ব্যাপারী",
        },
    },
}

INDUSTRY_ALIASES: Dict[str, str] = {
    "1_mudi_retail": "retail_commerce",
    "retail": "retail_commerce",
    "mudi": "retail_commerce",
    "2_restaurant_kitchen": "restaurant_food",
    "restaurant": "restaurant_food",
    "cafe": "restaurant_food",
    "3_wholesale_distribution": "wholesale_distribution",
    "wholesale": "wholesale_distribution",
    "arat": "wholesale_distribution",
    "4_importer_trading": "import_export_trade",
    "importer": "import_export_trade",
    "trading": "import_export_trade",
    "5_manufacturer_factory": "manufacturing_industrial",
    "manufacturing": "manufacturing_industrial",
    "factory": "manufacturing_industrial",
    "6_fashion_garments": "ecommerce_digital",
    "ecommerce": "ecommerce_digital",
    "fashion": "ecommerce_digital",
    "7_pharmacy_healthcare": "retail_commerce",
    "pharmacy": "retail_commerce",
    "8_professional_agency": "professional_services",
    "professional": "professional_services",
    "agency": "professional_services",
    "9_it_digital_business": "it_software_services",
    "it_services": "it_software_services",
    "it": "it_software_services",
    "10_corporate_enterprise": "wholesale_distribution",
    "corporate": "wholesale_distribution",
    "construction": "construction_property",
    "agriculture": "agriculture_agro_trade",
    "agro": "agriculture_agro_trade",
}


def normalize_industry_id(industry_id: str) -> str:
    """Resolves any legacy numeric key or shorthand alias to canonical industry_id."""
    clean = (industry_id or "").strip().lower()
    if clean in INDUSTRY_ALIASES and INDUSTRY_ALIASES[clean] in INDUSTRY_PROFILES:
        return INDUSTRY_ALIASES[clean]
    if clean in INDUSTRY_PROFILES:
        return clean
    return "wholesale_distribution"


class IndustryWorkspaceEngine:
    """
    Builds personalized workspaces, resolves module dependencies, filters navigation
    into 3 clean product surfaces, and computes live 'Build Your Stack' pricing.
    """

    @staticmethod
    def resolve_module_dependencies(selected_modules: List[str]) -> Set[str]:
        """
        Ensures mandatory core modules and required dependencies are automatically included.
        """
        resolved: Set[str] = {"core.command_center", "security.aegis_baseline"}
        for mod_id in selected_modules:
            if mod_id in MODULE_REGISTRY:
                resolved.add(mod_id)
                for dep in MODULE_REGISTRY[mod_id].dependencies:
                    resolved.add(dep)
        return resolved

    @classmethod
    def build_workspace_manifest(
        cls,
        industry_id: str,
        custom_enabled_modules: Optional[List[str]] = None,
        custom_disabled_modules: Optional[List[str]] = None,
        seat_count: int = 1,
        branch_count: int = 1,
        user_permissions: Optional[Set[str]] = None,
    ) -> Dict[str, Any]:
        """
        Generates a complete, role-filtered 3-surface workspace configuration and live price breakdown.
        """
        resolved_ind_id = industry_id
        if resolved_ind_id not in INDUSTRY_PROFILES:
            resolved_ind_id = normalize_industry_id(industry_id)
            if resolved_ind_id not in INDUSTRY_PROFILES:
                raise ValueError(f"Unsupported industry_id: {industry_id}")

        profile = INDUSTRY_PROFILES[resolved_ind_id]
        base_mods = custom_enabled_modules if custom_enabled_modules is not None else profile["default_modules"]
        enabled_set = cls.resolve_module_dependencies(base_mods)

        # Apply explicit customer disable requests (cannot disable mandatory core or active dependencies)
        if custom_disabled_modules:
            for dis_id in custom_disabled_modules:
                spec = MODULE_REGISTRY.get(dis_id)
                if spec and not spec.is_mandatory_core:
                    # Verify no remaining enabled module depends on dis_id
                    is_depended_on = any(
                        dis_id in MODULE_REGISTRY[m].dependencies
                        for m in enabled_set
                        if m != dis_id and m in MODULE_REGISTRY
                    )
                    if not is_depended_on:
                        enabled_set.discard(dis_id)

        # Organize into 3 Product Surfaces + AEGIS Security Surface (Filtered by User Role Permissions)
        surfaces: Dict[str, List[Dict[str, Any]]] = {
            "COMMAND_CENTER": [],
            "INDUSTRY_WORKSPACE": [],
            "INTELLIGENCE_TOOLS": [],
            "SECURITY_AEGIS": [],
        }

        modules_cost = 0.0
        aegis_cost = 0.0

        for mod_id in sorted(enabled_set):
            spec = MODULE_REGISTRY[mod_id]
            if spec.surface == "SECURITY_AEGIS":
                aegis_cost += spec.monthly_price_bdt
            else:
                modules_cost += spec.monthly_price_bdt

            # Filter UI visibility by user's IAM permissions if provided
            if user_permissions is not None and spec.required_permission not in user_permissions:
                continue

            surfaces[spec.surface].append({
                "module_id": spec.module_id,
                "title_en": spec.title_en,
                "title_bn": spec.title_bn,
                "monthly_price_bdt": spec.monthly_price_bdt,
                "is_mandatory": spec.is_mandatory_core,
            })

        # Compute seat & branch scaling cost (1st branch and up to 2 seats included free)
        extra_seats = max(0, seat_count - 2)
        extra_branches = max(0, branch_count - 1)
        seat_cost = extra_seats * 75.0
        branch_cost = extra_branches * 350.0
        total_monthly_bdt = modules_cost + aegis_cost + seat_cost + branch_cost

        return {
            "industry_profile": profile["industry_id"],
            "industry_name_en": profile["name_en"],
            "industry_name_bn": profile["name_bn"],
            "rollout_wave": profile["rollout_wave"],
            "ui_density_mode": profile["default_density"],
            "terminology_bn": profile["terminology_bn"],
            "enabled_modules": sorted(enabled_set),
            "navigation_surfaces": surfaces,
            "pricing_breakdown": {
                "currency": "BDT",
                "base_platform_core_bdt": 0.0,
                "selected_modules_bdt": round(modules_cost, 2),
                "aegis_security_tier_bdt": round(aegis_cost, 2),
                "extra_seats_bdt": round(seat_cost, 2),
                "extra_branches_bdt": round(branch_cost, 2),
                "estimated_monthly_total_bdt": round(total_monthly_bdt, 2),
                "annual_discounted_total_bdt": round(total_monthly_bdt * 12 * 0.85, 2),  # 15% annual savings
            },
        }
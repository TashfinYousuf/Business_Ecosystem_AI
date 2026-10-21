/**
 * frontend/web/lib/industryRegistry.ts
 * Trade Wolf OS — Canonical 10 Industry Profiles Registry
 * Data-driven, versioned specifications for Bangladesh and global business archetypes.
 */

export type UIDensityMode = "COMFORTABLE" | "STANDARD" | "DENSE";

export type WorkflowTier = "LIVE_INTEGRATED" | "SCHEMA_ACTIVE" | "BETA_PREVIEW";

export interface TerminologySpec {
  orders: string;
  customers: string;
  inventory: string;
  suppliers: string;
  items: string;
  unit: string;
  reference_no: string;
}

export interface WorkflowDefinition {
  id: string;
  name_en: string;
  name_bn: string;
  description_en: string;
  description_bn: string;
  tier: WorkflowTier;
  route: string;
  action_label_en: string;
  action_label_bn: string;
}

export interface DashboardWidgetConfig {
  id: string;
  title_en: string;
  title_bn: string;
  type: "metric" | "chart" | "activity" | "alert" | "table";
  span: 1 | 2 | 3 | 4;
  metric_key?: string;
  default_title?: string;
}

export interface OnboardingQuestion {
  id: string;
  question_en: string;
  question_bn: string;
  type: "select" | "boolean" | "text" | "number";
  options?: { value: string; label_en: string; label_bn: string }[];
  default_value: string | boolean | number;
}

export interface IndustryProfile {
  id: string;
  legacy_aliases: string[];
  name_en: string;
  name_bn: string;
  tagline_en: string;
  tagline_bn: string;
  icon_name: string;
  wave: string;
  default_density: UIDensityMode;
  terminology_en: TerminologySpec;
  terminology_bn: TerminologySpec;
  required_core_modules: string[];
  default_modules: string[];
  optional_modules: string[];
  workflows: WorkflowDefinition[];
  dashboard_widgets: DashboardWidgetConfig[];
  onboarding_questions: OnboardingQuestion[];
  allowed_routes: string[];
}

// Universal routes available across all industry workspaces
export const UNIVERSAL_ROUTES = [
  "/dashboard",
  "/orders",
  "/analytics",
  "/rag-chat",
  "/scanner",
];

export const INDUSTRY_REGISTRY: Record<string, IndustryProfile> = {
  // 1. Retail & Local Commerce
  retail_commerce: {
    id: "retail_commerce",
    legacy_aliases: ["1_mudi_retail", "retail", "mudi"],
    name_en: "Retail & Local Commerce",
    name_bn: "মুদি দোকান ও খুচরা ব্যবসা",
    tagline_en: "High-speed Counter POS, Customer Dues Ledger & Daily Closing",
    tagline_bn: "দ্রুত কাউন্টার পিওএস, বাকির খাতা ও দৈনিক ক্লোজিং",
    icon_name: "ShoppingBag",
    wave: "Wave 1 • Retail Core",
    default_density: "COMFORTABLE",
    terminology_en: {
      orders: "Daily Sales (POS)",
      customers: "Customer Dues (Baki)",
      inventory: "Shop Stock",
      suppliers: "Suppliers & Mahajans",
      items: "Products & Barcodes",
      unit: "Pcs / Kg",
      reference_no: "Memo #",
    },
    terminology_bn: {
      orders: "আজকের বিক্রি",
      customers: "বাকির খাতা",
      inventory: "দোকানের স্টক",
      suppliers: "মহাজন ও পার্টি",
      items: "পণ্য ও বারকোড",
      unit: "পিস / কেজি",
      reference_no: "মেমো নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "retail.pos_quick_sale",
      "commerce.baki_ledger",
      "commerce.inventory_stock",
      "ai.smart_memo_scanner",
    ],
    optional_modules: [
      "ai.supplier_trust_radar",
      "ai.live_market_terminal",
    ],
    workflows: [
      {
        id: "wf_pos_counter",
        name_en: "Counter POS Quick Sale",
        name_bn: "কাউন্টার পিওএস দ্রুত বিক্রি",
        description_en: "Instant barcode scan, cash/mFS collection, and thermal memo print",
        description_bn: "বারকোড স্ক্যান, ক্যাশ/বিকাশ কালেকশন এবং ইনস্ট্যান্ট ক্যাশ মেমো",
        tier: "LIVE_INTEGRATED",
        route: "/scanner",
        action_label_en: "Open POS Counter",
        action_label_bn: "পিওএস কাউন্টার খুলুন",
      },
      {
        id: "wf_baki_recovery",
        name_en: "Baki Tagada & WhatsApp Slip",
        name_bn: "বাকির তাগাদা ও হোয়াটসঅ্যাপ মেমো",
        description_en: "Automated friendly debt recovery with 1-click WhatsApp payment reminders",
        description_bn: "বাকি আদায়ে স্বয়ংক্রিয় হোয়াটসঅ্যাপ তাগাদা ও ব্যালেন্স বিবরণী",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Manage Dues",
        action_label_bn: "বাকি খাতা দেখুন",
      },
      {
        id: "wf_daily_closing",
        name_en: "Daily Cash Drawer Closing",
        name_bn: "দৈনিক ক্যাশ ও ক্যাশ ড্রয়ার ক্লোজিং",
        description_en: "Reconcile physical cash drawer against digital receipts and mFS transfers",
        description_bn: "দৈনিক বিক্রি, নগদ ক্যাশ ও ডিজিটাল পেমেন্ট ব্যালেন্স সমন্বয়",
        tier: "LIVE_INTEGRATED",
        route: "/analytics",
        action_label_en: "Review Closing",
        action_label_bn: "দৈনিক ক্লোজিং রিপোর্ট",
      },
    ],
    dashboard_widgets: [
      { id: "w_today_sales", title_en: "Today's POS Sales", title_bn: "আজকের মোট বিক্রি", type: "metric", span: 1, metric_key: "today_sales" },
      { id: "w_total_baki", title_en: "Outstanding Baki Dues", title_bn: "মোট পাওনা (বাকি)", type: "metric", span: 1, metric_key: "baki_outstanding" },
      { id: "w_low_stock", title_en: "Low Stock Radar", title_bn: "স্টক শেষ হওয়ার সতর্কতা", type: "alert", span: 2, metric_key: "low_stock_count" },
      { id: "w_recent_orders", title_en: "Recent Sales Memos", title_bn: "সাম্প্রতিক বিক্রয় মেমো", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "has_barcode_scanner",
        question_en: "Do you use a USB / Bluetooth barcode scanner?",
        question_bn: "আপনি কি বারকোড স্ক্যানার ব্যবহার করেন?",
        type: "boolean",
        default_value: true,
      },
      {
        id: "allow_customer_credit",
        question_en: "Do you offer customer dues (Baki)?",
        question_bn: "আপনি কি কাস্টমারকে বাকিতে পণ্য দেন?",
        type: "boolean",
        default_value: true,
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/trust-radar", "/wolf-pack", "/terminal"],
  },

  // 2. Restaurant & Food Service
  restaurant_food: {
    id: "restaurant_food",
    legacy_aliases: ["2_restaurant_kitchen", "restaurant", "cafe"],
    name_en: "Restaurant & Food Service",
    name_bn: "রেস্টুরেন্ট, ক্যাফে ও ক্লাউড কিচেন",
    tagline_en: "Table Dine-in, KOT Kitchen Queue & Recipe Food Costing",
    tagline_bn: "টেবিল অর্ডার, কিচেন ওটি কিউ এবং রেসিপি কস্টিং",
    icon_name: "Utensils",
    wave: "Wave 1 • Hospitality",
    default_density: "STANDARD",
    terminology_en: {
      orders: "Table & Delivery Orders",
      customers: "Guests & Delivery Accounts",
      inventory: "Kitchen Raw Materials",
      suppliers: "Wholesale Food Vendors",
      items: "Menu Items & Combos",
      unit: "Portion / Plates",
      reference_no: "KOT #",
    },
    terminology_bn: {
      orders: "টেবিল ও ডেলিভারি অর্ডার",
      customers: "গেস্ট ও কাস্টমার",
      inventory: "কিচেন কাঁচামাল স্টক",
      suppliers: "বাজার ও সাপ্লায়ার",
      items: "মেনু আইটেম ও ডিশ",
      unit: "প্লেট / পিস",
      reference_no: "কেওটি নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "retail.pos_quick_sale",
      "restaurant.kitchen_kot",
      "restaurant.recipe_costing",
      "commerce.inventory_stock",
    ],
    optional_modules: [
      "commerce.baki_ledger",
      "ai.smart_memo_scanner",
    ],
    workflows: [
      {
        id: "wf_table_ordering",
        name_en: "Table Billing & KOT Dispatch",
        name_bn: "টেবিল বিলিং ও কেওটি ডিসপ্যাচ",
        description_en: "Send live orders directly to kitchen printer and manage table turnover",
        description_bn: "সরাসরি কিচেনে অর্ডার প্রেরণ ও টেবিল ব্যালেন্স ম্যানেজমেন্ট",
        tier: "LIVE_INTEGRATED",
        route: "/scanner",
        action_label_en: "Open Table View",
        action_label_bn: "টেবিল ভিউ দেখুন",
      },
      {
        id: "wf_recipe_deduction",
        name_en: "Recipe-Linked Stock Depletion",
        name_bn: "রেসিপি ভিত্তিক কাঁচামাল কর্তন",
        description_en: "Automatically deduct flour, chicken, oil and spices when orders are served",
        description_bn: "ডিশ বিক্রি হওয়ার সাথে সাথে রেসিপি অনুযায়ী কাঁচামাল স্টক সমন্বয়",
        tier: "SCHEMA_ACTIVE",
        route: "/analytics",
        action_label_en: "View Food Costing",
        action_label_bn: "ফুড কস্টিং হিসাব",
      },
    ],
    dashboard_widgets: [
      { id: "w_active_tables", title_en: "Occupied Tables", title_bn: "চলতি টেবিল সংখ্যা", type: "metric", span: 1, metric_key: "active_tables" },
      { id: "w_pending_kot", title_en: "Kitchen Queue (KOT)", title_bn: "কিচেন কিউ (কেওটি)", type: "metric", span: 1, metric_key: "pending_kot" },
      { id: "w_food_cost_ratio", title_en: "Est. Food Cost %", title_bn: "ফুড কস্ট রেশিও", type: "metric", span: 2, metric_key: "food_cost_ratio" },
      { id: "w_kitchen_stream", title_en: "Live Kitchen Feed", title_bn: "লাইভ কিচেন ফিড", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "dining_capacity",
        question_en: "Total table count / dining seats?",
        question_bn: "মোট টেবিল / সিট সংখ্যা কত?",
        type: "number",
        default_value: 12,
      },
      {
        id: "enable_delivery_partners",
        question_en: "Do you integrate with delivery apps (Pathao / Foodpanda)?",
        question_bn: "ডেলিভারি অ্যাপের অর্ডার অন্তর্ভুক্ত করতে চান?",
        type: "boolean",
        default_value: true,
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/trust-radar", "/wolf-pack"],
  },

  // 3. Wholesale & Distribution
  wholesale_distribution: {
    id: "wholesale_distribution",
    legacy_aliases: ["3_wholesale_distribution", "wholesale", "arat"],
    name_en: "Wholesale & Distribution",
    name_bn: "পাইকারি আড়ৎ ও ডিস্ট্রিবিউশন",
    tagline_en: "Bulk Challans, Multi-Tier Dealer Credit & Route Logistics",
    tagline_bn: "পাইকারি চালান, ডিলার নেটওয়ার্ক ও গোডাউন স্টক",
    icon_name: "Truck",
    wave: "Wave 1 • B2B Trade",
    default_density: "DENSE",
    terminology_en: {
      orders: "Wholesale Challans & DO",
      customers: "Dealers & Outlets",
      inventory: "Warehouse Lots & Bags",
      suppliers: "Mills & Primary Importers",
      items: "SKUs & Bulk Cartons",
      unit: "Bags / Cartons / Tons",
      reference_no: "Challan #",
    },
    terminology_bn: {
      orders: "পাইকারি চালান ও ডিও (DO)",
      customers: "পার্টি ও ডিলার খাতা",
      inventory: "গুদাম / গোডাউন স্টক",
      suppliers: "মিল ও ইমপোর্টার",
      items: "পণ্য ও কার্টুন",
      unit: "বস্তা / কার্টুন / টন",
      reference_no: "চালান নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "commerce.inventory_stock",
      "commerce.baki_ledger",
      "wholesale.dealer_credit",
      "ai.smart_memo_scanner",
      "ai.live_market_terminal",
    ],
    optional_modules: [
      "ai.supplier_trust_radar",
      "ai.capital_risk_shield",
    ],
    workflows: [
      {
        id: "wf_bulk_challan",
        name_en: "Delivery Order (DO) & Challan Dispatch",
        name_bn: "ডেলিভারি অর্ডার ও ট্রাক চালান ডিসপ্যাচ",
        description_en: "Generate formal DO with credit limits and vehicle registration number",
        description_bn: "ট্রাক চালান, ড্রাইভার নম্বর ও ক্রেডিট লিমিট সহ আনুষ্ঠানিক ডিও তৈরি",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Issue Challan",
        action_label_bn: "চালান তৈরি করুন",
      },
      {
        id: "wf_dealer_credit",
        name_en: "Multi-Tier Dealer Credit Limits",
        name_bn: "ডিলার ক্রেডিট লিমিট ও রুট খাতা",
        description_en: "Enforce credit threshold blocks before releasing new bulk shipments",
        description_bn: "ক্রেডিট সীমা অতিক্রম করলে স্বয়ংক্রিয়ভাবে পরবর্তী চালান স্থগিতকরণ",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Check Limits",
        action_label_bn: "ক্রেডিট সীমা দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_challan_volume", title_en: "Challan Dispatch Today", title_bn: "আজকের চালান মোট", type: "metric", span: 1, metric_key: "today_sales" },
      { id: "w_dealer_receivable", title_en: "Dealer Receivables", title_bn: "ডিলার বকেয়া মোট", type: "metric", span: 1, metric_key: "baki_outstanding" },
      { id: "w_godown_stock", title_en: "Godown Capacity %", title_bn: "গুদাম স্টক ক্যাপাসিটি", type: "metric", span: 2, metric_key: "stock_capacity" },
      { id: "w_dispatches", title_en: "Pending Dispatches", title_bn: "অপেক্ষমান চালান", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "warehouse_count",
        question_en: "Number of operating warehouses / godowns?",
        question_bn: "আপনার মোট গোডাউন বা গুদামের সংখ্যা?",
        type: "number",
        default_value: 2,
      },
      {
        id: "has_route_delivery",
        question_en: "Do you operate company-owned distribution vehicles?",
        question_bn: "আপনার নিজস্ব ডেলিভারি গাড়ি বা রুট রয়েছে?",
        type: "boolean",
        default_value: true,
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/terminal", "/market-overview", "/trust-radar", "/risk-simulator", "/wolf-pack", "/idea-validator"],
  },

  // 4. Import, Export & Trading
  import_export_trade: {
    id: "import_export_trade",
    legacy_aliases: ["4_importer_trading", "importer", "trading"],
    name_en: "Import, Export & Trading",
    name_bn: "ইমপোর্টার ও ট্রেডিং কোম্পানি",
    tagline_en: "Letter of Credit (LC), Landed Cost & Currency Exposure Radar",
    tagline_bn: "এলসি (LC), ল্যান্ডেড কস্ট হিসাব ও ডলার রেট ট্র্যাকিং",
    icon_name: "Globe2",
    wave: "Wave 2 • Global Trade",
    default_density: "DENSE",
    terminology_en: {
      orders: "Purchase Contracts & Proformas",
      customers: "Wholesale Buyers & Consignees",
      inventory: "Port & Bonded Warehouse Lots",
      suppliers: "Overseas Exporters & Shipping Lines",
      items: "Harmonized Tariff (HS) Goods",
      unit: "Containers / CBM / Tons",
      reference_no: "LC / BL #",
    },
    terminology_bn: {
      orders: "শিপমেন্ট ও সেলস কন্ট্রাক্ট",
      customers: "পাইকারি বায়ার ও গ্রাহক",
      inventory: "বন্ডেড ও পোর্ট ওয়্যারহাউস",
      suppliers: "ফরেন এক্সপোর্টার ও শিপিং",
      items: "আমদানি পণ্য ও এইচএস কোড",
      unit: "কনটেইনার / সিবিএম / টন",
      reference_no: "এলসি / বিএল নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "importer.lc_landed_cost",
      "wholesale.dealer_credit",
      "commerce.inventory_stock",
      "ai.live_market_terminal",
      "ai.capital_risk_shield",
    ],
    optional_modules: [
      "ai.document_rag_chat",
      "ai.supplier_trust_radar",
    ],
    workflows: [
      {
        id: "wf_lc_landed_cost",
        name_en: "Landed Cost Calculation per SKU",
        name_bn: "প্রতি এসকেইউতে ল্যান্ডেড কস্ট নির্ধারণ",
        description_en: "Allocate freight, customs duty, C&F charges, and insurance accurately into item cost",
        description_bn: "ফ্রেইট, কাস্টমস শুল্ক ও সিঅ্যান্ডএফ খরচ পণ্যের প্রকৃত দামে নির্ভুল বণ্টন",
        tier: "SCHEMA_ACTIVE",
        route: "/terminal",
        action_label_en: "Calculate Landed Cost",
        action_label_bn: "ল্যান্ডেড কস্ট হিসাব",
      },
      {
        id: "wf_fx_exposure",
        name_en: "USD/BDT Currency Hedging Radar",
        name_bn: "ডলার রেট ওঠানামা ও রিস্ক ক্যালকুলেটর",
        description_en: "Track open forward commitments against interbank exchange rates",
        description_bn: "চলতি এলসির বিপরীতে সম্ভাব্য ডলার রেট ওঠানামার ঝুঁকি বিশ্লেষণ",
        tier: "LIVE_INTEGRATED",
        route: "/market-overview",
        action_label_en: "Inspect FX Rates",
        action_label_bn: "ডলার রেট দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_open_lcs", title_en: "Active LC Commitments", title_bn: "চলমান এলসি সংখ্যা", type: "metric", span: 1, metric_key: "active_lcs" },
      { id: "w_fx_exposure_val", title_en: "Open FX Exposure ($)", title_bn: "চলতি ডলার এক্সপোজার", type: "metric", span: 1, metric_key: "fx_exposure" },
      { id: "w_port_dwell", title_en: "Port Clearance Status", title_bn: "পোর্ট ক্লিয়ারেন্স স্ট্যাটাস", type: "alert", span: 2, metric_key: "port_status" },
      { id: "w_trade_manifest", title_en: "Incoming Inbound Shipments", title_bn: "আসন্ন কনটেইনার ও চালান", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "primary_currency",
        question_en: "Primary settlement currency for trade?",
        question_bn: "আন্তর্জাতিক বাণিজ্যের প্রধান মুদ্রা কোনটি?",
        type: "select",
        options: [
          { value: "USD", label_en: "US Dollar ($)", label_bn: "ইউএস ডলার ($)" },
          { value: "EUR", label_en: "Euro (€)", label_bn: "ইউরো (€)" },
          { value: "CNY", label_en: "Chinese Yuan (¥)", label_bn: "চাইনিজ ইউয়ান (¥)" },
        ],
        default_value: "USD",
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/terminal", "/market-overview", "/trust-radar", "/risk-simulator"],
  },

  // 5. Manufacturing & Industrial
  manufacturing_industrial: {
    id: "manufacturing_industrial",
    legacy_aliases: ["5_manufacturer_factory", "manufacturing", "factory"],
    name_en: "Manufacturing & Industrial",
    name_bn: "ম্যানুফ্যাকচারিং ও কলকারখানা",
    tagline_en: "Bill of Materials (BOM), Work Orders & Finished Goods Tracking",
    tagline_bn: "কাঁচামাল ও বিওএম (BOM), প্রোডাকশন অর্ডার ও ফিনিশড গুডস",
    icon_name: "Factory",
    wave: "Wave 3 • Industrial",
    default_density: "STANDARD",
    terminology_en: {
      orders: "Production & Work Orders",
      customers: "Corporate Distributors",
      inventory: "Raw Materials & Finished Goods",
      suppliers: "Industrial Material Suppliers",
      items: "Manufactured SKUs & Assemblies",
      unit: "Units / Batches / MT",
      reference_no: "Job Card #",
    },
    terminology_bn: {
      orders: "প্রোডাকশন ও ওয়ার্ক অর্ডার",
      customers: "ডিস্ট্রিবিউটর ও বায়ার",
      inventory: "কাঁচামাল ও ফিনিশড গুডস",
      suppliers: "কাঁচামাল সাপ্লায়ার",
      items: "উৎপাদিত পণ্য ও পার্টস",
      unit: "পিস / ব্যাচ / টন",
      reference_no: "জব কার্ড নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "manufacturing.bom_production",
      "commerce.inventory_stock",
      "commerce.baki_ledger",
      "wholesale.dealer_credit",
    ],
    optional_modules: [
      "corporate.multi_branch_hr",
      "security.aegis_pro_anomaly",
    ],
    workflows: [
      {
        id: "wf_bom_assembly",
        name_en: "Multi-Level Bill of Materials (BOM)",
        name_bn: "মাল্টি-লেভেল কাঁচামাল হিসাব (BOM)",
        description_en: "Map raw ingredients, scrap percentage, and labor cost to each produced SKU",
        description_bn: "প্রতিটি পণ্যের কাঁচামাল তালিকা, ওয়েস্টেজ এবং মজুরি নির্ভুল ম্যাপ করুন",
        tier: "SCHEMA_ACTIVE",
        route: "/analytics",
        action_label_en: "Configure BOM",
        action_label_bn: "বিওএম কনফিগার করুন",
      },
      {
        id: "wf_shop_floor",
        name_en: "Work Order Floor Status",
        name_bn: "ফ্যাক্টরি ওয়ার্ক অর্ডার প্রগ্রেস",
        description_en: "Track stages from Raw Material Staging -> Assembly -> Quality Check -> Finished Godown",
        description_bn: "কাঁচামাল থেকে ফিনিশড গুডস পর্যন্ত উৎপাদনের প্রতিটি ধাপ মনিটর করুন",
        tier: "SCHEMA_ACTIVE",
        route: "/orders",
        action_label_en: "View Work Orders",
        action_label_bn: "ওয়ার্ক অর্ডার দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_active_runs", title_en: "Running Work Orders", title_bn: "চলমান প্রোডাকশন রান", type: "metric", span: 1, metric_key: "active_production" },
      { id: "w_scrap_rate", title_en: "Est. Scrap / Waste %", title_bn: "ওয়েস্টেজ বা স্ক্র্যাপ %", type: "metric", span: 1, metric_key: "scrap_percentage" },
      { id: "w_raw_material_runway", title_en: "Raw Material Runway", title_bn: "কাঁচামাল স্টক মেয়াদ", type: "alert", span: 2, metric_key: "material_runway" },
      { id: "w_assembly_queue", title_en: "Shop Floor Production Queue", title_bn: "ফ্যাক্টরি ফ্লোর কিউ", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "production_mode",
        question_en: "Production manufacturing model?",
        question_bn: "আপনার ফ্যাক্টরির উৎপাদন মডেল কোনটি?",
        type: "select",
        options: [
          { value: "MTS", label_en: "Make-to-Stock (Standard Output)", label_bn: "স্টক ভিত্তিক ধারাবাহিক উৎপাদন" },
          { value: "MTO", label_en: "Make-to-Order (Custom Job Orders)", label_bn: "কাস্টমার অর্ডার ভিত্তিক উৎপাদন" },
        ],
        default_value: "MTS",
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/market-overview", "/trust-radar", "/risk-simulator"],
  },

  // 6. E-commerce & Digital Commerce
  ecommerce_digital: {
    id: "ecommerce_digital",
    legacy_aliases: ["6_fashion_garments", "ecommerce", "digital_store"],
    name_en: "E-commerce & Digital Commerce",
    name_bn: "ই-কমার্স ও অনলাইন শপ",
    tagline_en: "Multi-Channel Orders, Courier API Handshake & Return Prevention",
    tagline_bn: "মাল্টি-চ্যানেল অর্ডার, কুরিয়ার এপিআই হ্যান্ডশেক ও রিটার্ন রোধ",
    icon_name: "ShoppingCart",
    wave: "Wave 2 • Digital Commerce",
    default_density: "STANDARD",
    terminology_en: {
      orders: "Customer Orders & Parcels",
      customers: "Online Shoppers",
      inventory: "E-com Inventory & Variants",
      suppliers: "Drop-shippers & Manufacturers",
      items: "Products & Color/Size SKUs",
      unit: "Pcs / Sets",
      reference_no: "Order / Consignment #",
    },
    terminology_bn: {
      orders: "অনলাইন পার্সেল ও অর্ডার",
      customers: "অনলাইন ক্রেতা",
      inventory: "ডিজিটাল ক্যাটালগ ও স্টক",
      suppliers: "সাপ্লায়ার ও সোর্সিং পার্টনার",
      items: "পণ্য ও সাইজ ভেরিয়েন্ট",
      unit: "পিস / সেট",
      reference_no: "অর্ডার ট্র্যাকিং আইডি",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "retail.pos_quick_sale",
      "commerce.inventory_stock",
      "ai.smart_memo_scanner",
      "ai.document_rag_chat",
    ],
    optional_modules: [
      "commerce.baki_ledger",
      "wholesale.dealer_credit",
    ],
    workflows: [
      {
        id: "wf_courier_booking",
        name_en: "Courier Consignment Booking",
        name_bn: "কুরিয়ার বুকিং ও পার্সেল হ্যান্ডওভার",
        description_en: "One-click consignment creation with Steadfast, RedX and Paperfly integration hooks",
        description_bn: "এক ক্লিকে কুরিয়ার বুকিং স্লিপ তৈরি ও ডেলিভারি ট্র্যাকিং",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Process Parcels",
        action_label_bn: "পার্সেল প্রসেস করুন",
      },
      {
        id: "wf_return_guard",
        name_en: "Delivery Success & Return Radar",
        name_bn: "ডেলিভারি সাকসেস ও রিটার্ন ট্র্যাকার",
        description_en: "Flag suspicious high-return phone numbers before confirming COD orders",
        description_bn: "উচ্চ রিটার্ন হিস্টোরি থাকা নাম্বার শনাক্ত করে রিটার্ন লস রোধ",
        tier: "SCHEMA_ACTIVE",
        route: "/scanner",
        action_label_en: "Screen Orders",
        action_label_bn: "অর্ডার যাচাই করুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_pending_ship", title_en: "Pending Shipments", title_bn: "শিপিং অপেক্ষমান পার্সেল", type: "metric", span: 1, metric_key: "pending_shipments" },
      { id: "w_delivery_rate", title_en: "Success Delivery %", title_bn: "সফল ডেলিভারি রেট", type: "metric", span: 1, metric_key: "delivery_success_rate" },
      { id: "w_cod_balance", title_en: "Unsettled COD Cash", title_bn: "কুরিয়ার সিওডি বকেয়া", type: "metric", span: 2, metric_key: "unsettled_cod" },
      { id: "w_order_stream", title_en: "Incoming Web Orders", title_bn: "নতুন অনলাইন অর্ডার ফিড", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "primary_couriers",
        question_en: "Preferred courier partner in Bangladesh?",
        question_bn: "আপনার প্রধান কুরিয়ার পার্টনার কোনটি?",
        type: "select",
        options: [
          { value: "steadfast", label_en: "Steadfast Courier", label_bn: "স্টেডফাস্ট কুরিয়ার" },
          { value: "redx", label_en: "RedX Delivery", label_bn: "রেডএক্স ডেলিভারি" },
          { value: "sundarban", label_en: "Sundarban Courier", label_bn: "সুন্দরবন কুরিয়ার" },
          { value: "pathao", label_en: "Pathao Courier", label_bn: "পাঠাও কুরিয়ার" },
        ],
        default_value: "steadfast",
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/market-overview", "/trust-radar"],
  },

  // 7. IT, Software & Digital Services
  it_software_services: {
    id: "it_software_services",
    legacy_aliases: ["9_it_digital_business", "it_services", "saas_dev"],
    name_en: "IT, Software & Digital Services",
    name_bn: "আইটি, সফটওয়্যার ও ডিজিটাল সার্ভিস",
    tagline_en: "Sprint Milestones, Recurring Retainers & SLA Support Radar",
    tagline_bn: "স্প্রিন্ট মাইলস্টোন, রিটেইনার বিলিং ও এসএলএ সাপোর্ট",
    icon_name: "Code2",
    wave: "Wave 2 • Technology",
    default_density: "DENSE",
    terminology_en: {
      orders: "Projects & SOW Milestones",
      customers: "Enterprise Clients & Accounts",
      inventory: "Cloud Infrastructure & Software Seats",
      suppliers: "Cloud Providers & Dev Tools",
      items: "Service Deliverables & Modules",
      unit: "Hours / Sprints / Licenses",
      reference_no: "Invoice / Ticket #",
    },
    terminology_bn: {
      orders: "প্রজেক্ট চুক্তি ও মাইলস্টোন",
      customers: "এন্টারপ্রাইজ ক্লায়েন্ট",
      inventory: "ক্লাউড লাইসেন্স ও রিসোর্স",
      suppliers: "ক্লাউড ও টুল ভেন্ডর",
      items: "সার্ভিস প্যাকেজ ও কোড ডেলিভারেবল",
      unit: "ঘন্টা / স্প্রিন্ট / লাইসেন্স",
      reference_no: "ইনভয়েস / টিকেট নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "services.projects_billing",
      "it.subscriptions_sla",
      "ai.document_rag_chat",
      "security.aegis_pro_anomaly",
    ],
    optional_modules: [
      "security.aegis_enterprise_vault",
      "commerce.baki_ledger",
    ],
    workflows: [
      {
        id: "wf_sla_incident",
        name_en: "SLA Tracking & Support Dispatch",
        name_bn: "এসএলএ ট্র্যাকিং ও ক্লায়েন্ট সাপোর্ট",
        description_en: "Monitor uptime guarantees and ticket resolution response times",
        description_bn: "ক্লায়েন্ট চুক্তি অনুযায়ী এসএলএ সময়সীমা ও সাপোর্ট রেসপন্স পর্যবেক্ষণ",
        tier: "SCHEMA_ACTIVE",
        route: "/rag-chat",
        action_label_en: "Review Tickets",
        action_label_bn: "টিকেট বোর্ড দেখুন",
      },
      {
        id: "wf_retainer_invoicing",
        name_en: "Automated Monthly Retainer Invoicing",
        name_bn: "স্বয়ংক্রিয় মাসিক রিটেইনার ইনভয়েসিং",
        description_en: "Generate automated recurring invoices for ongoing software maintenance contracts",
        description_bn: "মাসিক সফটওয়্যার রক্ষণাবেক্ষণ ও রিটেইনারের স্বয়ংক্রিয় ইনভয়েস",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Manage Retainers",
        action_label_bn: "রিটেইনার দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_mrr_revenue", title_en: "Monthly Recurring Retainers", title_bn: "মাসিক নিয়মিত রাজস্ব (MRR)", type: "metric", span: 1, metric_key: "mrr_revenue" },
      { id: "w_active_sprints", title_en: "Active Client Sprints", title_bn: "চলমান ডেভেলপমেন্ট স্প্রিন্ট", type: "metric", span: 1, metric_key: "active_sprints" },
      { id: "w_sla_health", title_en: "SLA Compliance %", title_bn: "এসএলএ পরিপালন হার", type: "metric", span: 2, metric_key: "sla_compliance" },
      { id: "w_milestone_status", title_en: "Deliverables Roadmap", title_bn: "প্রজেক্ট ডেলিভারি রোডম্যাপ", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "billing_style",
        question_en: "Primary billing structure?",
        question_bn: "আপনার প্রধান বিলিং পদ্ধতি কোনটি?",
        type: "select",
        options: [
          { value: "milestone", label_en: "Milestone-Based Fixed Cost", label_bn: "মাইলস্টোন ভিত্তিক ফিক্সড বিলিং" },
          { value: "monthly_retainer", label_en: "Monthly Retainers (T&M)", label_bn: "মাসিক নিয়মিত রিটেইনার" },
        ],
        default_value: "milestone",
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/terminal", "/idea-validator"],
  },

  // 8. Professional & Business Services
  professional_services: {
    id: "professional_services",
    legacy_aliases: ["8_professional_agency", "professional", "consulting"],
    name_en: "Professional & Business Services",
    name_bn: "প্রফেশনাল সার্ভিস, কনসাল্টিং ও লিগ্যাল",
    tagline_en: "Client Engagements, Timesheets & Retainer Escrow Ledger",
    tagline_bn: "ক্লায়েন্ট এনগেজমেন্ট, টাইমশিট ও প্রফেশনাল ফি হিসাব",
    icon_name: "Briefcase",
    wave: "Wave 2 • Professional",
    default_density: "COMFORTABLE",
    terminology_en: {
      orders: "Client Engagements & Retainers",
      customers: "Corporate & Individual Clients",
      inventory: "Consulting Packages & Hours",
      suppliers: "Associate Counsel & Expert Contractors",
      items: "Advisory Services & Legal Briefs",
      unit: "Hours / Engagements",
      reference_no: "Engagement #",
    },
    terminology_bn: {
      orders: "ক্লায়েন্ট প্রজেক্ট ও চুক্তি",
      customers: "ক্লায়েন্ট ও প্রতিষ্ঠান",
      inventory: "পরামর্শ সেবা প্যাকেজ",
      suppliers: "সহযোগী কনসালট্যান্ট ও গবেষক",
      items: "আইনি ও প্রফেশনাল সেবা",
      unit: "ঘন্টা / চুক্তি",
      reference_no: "কেস / ফাইল নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "services.projects_billing",
      "commerce.baki_ledger",
      "ai.document_rag_chat",
    ],
    optional_modules: [
      "security.aegis_pro_anomaly",
    ],
    workflows: [
      {
        id: "wf_client_engagement",
        name_en: "Engagement Proposal to Retainer",
        name_bn: "প্রস্তাবনা থেকে ক্লায়েন্ট চুক্তি সম্পাদন",
        description_en: "Issue formal fee proposals, track acceptance, and lock retainer deposits",
        description_bn: "ফি প্রপোজাল তৈরি, ক্লায়েন্ট সম্মতি ও অ্যাডভান্স ফি জমা রেকর্ড",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Create Proposal",
        action_label_bn: "প্রস্তাব তৈরি করুন",
      },
      {
        id: "wf_confidential_rag",
        name_en: "Privileged Document RAG Query",
        name_bn: "গোপনীয় ডকুমেন্ট ও আইন বিশ্লেষণ",
        description_en: "Search contract terms, clauses, and case files with zero cross-tenant leakage",
        description_bn: "চুক্তি ও মামলার নথি থেকে নির্ভরযোগ্য রেফারেন্স ও সারসংক্ষেপ গ্রহণ",
        tier: "LIVE_INTEGRATED",
        route: "/rag-chat",
        action_label_en: "Ask Legal AI",
        action_label_bn: "ডকুমেন্ট প্রশ্ন করুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_active_cases", title_en: "Active Client Cases", title_bn: "চলমান ক্লায়েন্ট ফাইল", type: "metric", span: 1, metric_key: "active_cases" },
      { id: "w_unbilled_hours", title_en: "Unbilled Professional Hours", title_bn: "বিলিং অপেক্ষমান সময়", type: "metric", span: 1, metric_key: "unbilled_hours" },
      { id: "w_retainer_fund", title_en: "Retainer Deposit Balances", title_bn: "জমা রিটেইনার ব্যালেন্স", type: "metric", span: 2, metric_key: "retainer_balance" },
      { id: "w_engagement_table", title_en: "Current Engagements", title_bn: "বর্তমান এনগেজমেন্ট তালিকা", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "service_domain",
        question_en: "Specialized service discipline?",
        question_bn: "আপনার প্রধান পেশাদার সেবার ক্ষেত্র কোনটি?",
        type: "select",
        options: [
          { value: "legal", label_en: "Legal & Corporate Law", label_bn: "আইনি ও করপোরেট ল" },
          { value: "ca_audit", label_en: "Chartered Accountancy & Tax", label_bn: "সিএ ফার্ম ও ট্যাক্স" },
          { value: "agency", label_en: "Creative & Brand Agency", label_bn: "ব্র্যান্ডিং ও ক্রিয়েটিভ এজেন্সি" },
        ],
        default_value: "ca_audit",
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/idea-validator"],
  },

  // 9. Construction & Property
  construction_property: {
    id: "construction_property",
    legacy_aliases: ["construction", "real_estate", "property_dev"],
    name_en: "Construction & Property",
    name_bn: "কনস্ট্রাকশন ও রিয়েল এস্টেট",
    tagline_en: "Site Progress, BOQ Material Variance & Subcontractor RA Bills",
    tagline_bn: "সাইট প্রগ্রেস, বিওকিউ মালামাল হিসাব ও সাব-কন্ট্রাক্টর বিল",
    icon_name: "HardHat",
    wave: "Wave 3 • Infrastructure",
    default_density: "STANDARD",
    terminology_en: {
      orders: "Site Work Orders & Sub-contracts",
      customers: "Property Buyers & Allottees",
      inventory: "Site Materials (Rod, Cement, Sand)",
      suppliers: "Hardware, Steel & Concrete Mills",
      items: "BOQ Line Items & Flats",
      unit: "CFT / MT / Sq.Ft",
      reference_no: "RA Bill / Flat #",
    },
    terminology_bn: {
      orders: "সাইট প্রজেক্ট ও সাব-কন্ট্রাক্ট",
      customers: "ফ্ল্যাট বা প্রপার্টি ক্রেতা",
      inventory: "রড, সিমেন্ট ও সাইট মালামাল",
      suppliers: "ইস্পাত, সিমেন্ট ও বালি মিল",
      items: "বিওকিউ আইটেম ও অ্যাপার্টমেন্ট",
      unit: "সিএফটি / টন / স্কয়ার ফিট",
      reference_no: "বিল / ফ্ল্যাট নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "commerce.inventory_stock",
      "commerce.baki_ledger",
      "wholesale.dealer_credit",
      "ai.capital_risk_shield",
    ],
    optional_modules: [
      "ai.document_rag_chat",
      "ai.supplier_trust_radar",
    ],
    workflows: [
      {
        id: "wf_boq_variance",
        name_en: "BOQ Estimated vs Actual Consumption",
        name_bn: "বিওকিউ প্রাক্কলন বনাম সাইট খরচ তুলনা",
        description_en: "Alert immediately if Rod or Cement consumption deviates from structural design",
        description_bn: "ডিজাইনের তুলনায় রড বা সিমেন্ট অতিরিক্ত ব্যয় হলে তাৎক্ষণিক নোটিফিকেশন",
        tier: "SCHEMA_ACTIVE",
        route: "/analytics",
        action_label_en: "Compare BOQ",
        action_label_bn: "বিওকিউ তুলনা দেখুন",
      },
      {
        id: "wf_ra_bills",
        name_en: "Subcontractor Running Account (RA) Bills",
        name_bn: "সাব-কন্ট্রাক্টর চলতি বিল অনুমোদন",
        description_en: "Verify engineer site measurements before approving payment installments",
        description_bn: "ইঞ্জিনিয়ারিং পরিমাপ যাচাই সাপেক্ষে কিস্তির বিল ছাড়করণ",
        tier: "SCHEMA_ACTIVE",
        route: "/orders",
        action_label_en: "Verify RA Bills",
        action_label_bn: "আরএ বিল দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_active_sites", title_en: "Running Sites", title_bn: "চলমান নির্মাণ সাইট", type: "metric", span: 1, metric_key: "active_sites" },
      { id: "w_material_budget", title_en: "Material Budget Variance", title_bn: "মালামাল বাজেট পার্থক্য", type: "metric", span: 1, metric_key: "budget_variance" },
      { id: "w_safety_compliance", title_en: "Site Safety Score", title_bn: "সাইট নিরাপত্তা স্কোর", type: "metric", span: 2, metric_key: "safety_score" },
      { id: "w_site_activity", title_en: "Site Material Delivery Logs", title_bn: "সাইটে মালামাল পৌঁছানোর লগ", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "active_project_sites",
        question_en: "Number of currently active building / construction sites?",
        question_bn: "বর্তমানে চলমান সাইটের সংখ্যা কত?",
        type: "number",
        default_value: 3,
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/market-overview", "/trust-radar", "/risk-simulator"],
  },

  // 10. Agriculture, Agro-trade & Food Supply
  agriculture_agro_trade: {
    id: "agriculture_agro_trade",
    legacy_aliases: ["agriculture", "agro", "poultry_feed"],
    name_en: "Agriculture, Agro-trade & Food Supply",
    name_bn: "কৃষি, এগ্রো-ট্রেড ও খাদ্য সরবরাহ",
    tagline_en: "Lot Procurement, Seasonal Perishables & Arat Commission Dues",
    tagline_bn: "ফসল সংগ্রহ লট, পচনশীল খাদ্য ট্র্যাকিং ও কমিশন খাতা",
    icon_name: "Wheat",
    wave: "Wave 1 • Agro Supply",
    default_density: "STANDARD",
    terminology_en: {
      orders: "Harvest Lots & Procurement Challans",
      customers: "Arat Wholesalers & Food Processors",
      inventory: "Cold Storage & Fresh Perishable Lots",
      suppliers: "Farmers, Growers & Primary Aggregators",
      items: "Crops, Grains & Feeds",
      unit: "Maund (মন) / Bags / KG",
      reference_no: "Lot #",
    },
    terminology_bn: {
      orders: "ফসল সংগ্রহ ও চালান",
      customers: "পাইকারি আড়ৎদার ও প্রসেসর",
      inventory: "কোল্ড স্টোরেজ ও পচনশীল স্টক",
      suppliers: "কৃষক ও স্থানীয় ব্যাপারী",
      items: "শস্য, সবজি ও পশুখাদ্য",
      unit: "মন / বস্তা / কেজি",
      reference_no: "লট নং",
    },
    required_core_modules: ["core.command_center", "security.aegis_baseline"],
    default_modules: [
      "core.command_center",
      "security.aegis_baseline",
      "commerce.inventory_stock",
      "commerce.baki_ledger",
      "wholesale.dealer_credit",
      "ai.live_market_terminal",
    ],
    optional_modules: [
      "ai.supplier_trust_radar",
      "ai.smart_memo_scanner",
    ],
    workflows: [
      {
        id: "wf_lot_procurement",
        name_en: "Farmer Harvest Lot Procurement",
        name_bn: "কৃষক থেকে সরাসরি লট সংগ্রহ",
        description_en: "Record moisture level, grade quality, bag weight, and instant bKash disbursement",
        description_bn: "আর্দ্রতা ও গুণমান যাচাই, মন প্রতি ওজন হিসাব ও তাৎক্ষণিক কৃষক পরিশোধ",
        tier: "LIVE_INTEGRATED",
        route: "/orders",
        action_label_en: "Receive Lot",
        action_label_bn: "লট সংগ্রহ করুন",
      },
      {
        id: "wf_perishable_radar",
        name_en: "Perishable Shelf-Life Radar",
        name_bn: "পচনশীল পণ্যের লাইফটাইম রাডার",
        description_en: "Priority discount alerts for fresh produce nearing expiration",
        description_bn: "পচনশীল সবজি বা ফল দ্রুত বিক্রিতে স্বয়ংক্রিয় প্রাইস ডিসকাউন্ট এলার্ট",
        tier: "SCHEMA_ACTIVE",
        route: "/analytics",
        action_label_en: "Inspect Perishables",
        action_label_bn: "পচনশীল স্টক দেখুন",
      },
    ],
    dashboard_widgets: [
      { id: "w_harvest_lots", title_en: "Lots Procured Today", title_bn: "আজকের সংগৃহীত লট", type: "metric", span: 1, metric_key: "lots_today" },
      { id: "w_cold_storage_use", title_en: "Cold Storage Utilized %", title_bn: "কোল্ড স্টোরেজ ব্যবহার %", type: "metric", span: 1, metric_key: "cold_storage_pct" },
      { id: "w_spoilage_alert", title_en: "Perishable Spoilage Risk", title_bn: "পচন ঝুঁকি সতর্কতা", type: "alert", span: 2, metric_key: "spoilage_count" },
      { id: "w_procurement_logs", title_en: "Recent Farmer Procurements", title_bn: "সাম্প্রতিক কৃষক লট বিবরণ", type: "table", span: 4 },
    ],
    onboarding_questions: [
      {
        id: "storage_facility",
        question_en: "Do you operate cold storage or ventilated grain silos?",
        question_bn: "আপনার কি কোল্ড স্টোরেজ বা সাইলো গুদাম রয়েছে?",
        type: "boolean",
        default_value: true,
      },
    ],
    allowed_routes: [...UNIVERSAL_ROUTES, "/terminal", "/market-overview", "/trust-radar", "/wolf-pack"],
  },
};

/**
 * Normalizes any legacy or shorthand industry ID into the canonical IndustryProfile
 */
export function getIndustryProfile(idOrAlias: string): IndustryProfile {
  const clean = (idOrAlias || "").toLowerCase().trim();
  if (INDUSTRY_REGISTRY[clean]) {
    return INDUSTRY_REGISTRY[clean];
  }
  for (const profile of Object.values(INDUSTRY_REGISTRY)) {
    if (profile.legacy_aliases.includes(clean)) {
      return profile;
    }
  }
  // Default fallback to wholesale_distribution if unmatched
  return INDUSTRY_REGISTRY["wholesale_distribution"];
}

/**
 * Helper to normalize legacy keys (e.g. "1_mudi_retail" -> "retail_commerce")
 */
export function normalizeIndustryId(idOrAlias: string): string {
  return getIndustryProfile(idOrAlias).id;
}


"use client";

/**
 * frontend/web/app/pricing/page.tsx
 * Trade Wolf OS — "Build Your Stack" Modular Pricing & Interactive ROI Estimator
 * Direct backend integration with '/api/v1/platform/stack-quote'
 */

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ShieldCheck,
  Building2,
  Sparkles,
  ArrowRight,
  Layers,
  HelpCircle,
  Users,
  Store,
  CreditCard,
  Lock,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  INDUSTRY_REGISTRY,
  IndustryProfile,
  getIndustryProfile,
} from "@/lib/industryRegistry";
import { Badge, Button } from "@/components/ui";

interface ModuleOption {
  id: string;
  name_en: string;
  name_bn: string;
  category: "CORE" | "INDUSTRY" | "AI_TOOLS" | "AEGIS_SECURITY";
  price_bdt: number;
  mandatory?: boolean;
}

const ALL_MODULES: ModuleOption[] = [
  { id: "core.command_center", name_en: "Core Command Dashboard", name_bn: "মূল কমান্ড সেন্টার", category: "CORE", price_bdt: 0, mandatory: true },
  { id: "security.aegis_baseline", name_en: "AEGIS Baseline Protection", name_bn: "এজিস কোর সিকিউরিটি", category: "CORE", price_bdt: 0, mandatory: true },
  { id: "retail.pos_quick_sale", name_en: "Counter POS & Invoicing", name_bn: "পিওএস ক্যাশ কাউন্টার", category: "INDUSTRY", price_bdt: 199 },
  { id: "commerce.baki_ledger", name_en: "Customer Dues (Baki) Ledger", name_bn: "বাকির খাতা ও তাগাদা", category: "INDUSTRY", price_bdt: 149 },
  { id: "commerce.inventory_stock", name_en: "Inventory & Godown Stock", name_bn: "পণ্য স্টক ও গোডাউন হিসাব", category: "INDUSTRY", price_bdt: 249 },
  { id: "restaurant.kitchen_kot", name_en: "Table & Kitchen Status (KOT)", name_bn: "টেবিল ও কিচেন কেওটি", category: "INDUSTRY", price_bdt: 299 },
  { id: "wholesale.dealer_credit", name_en: "Bulk Orders & Dealer Credit", name_bn: "পাইকারি অর্ডার ও ডিলার ক্রেডিট", category: "INDUSTRY", price_bdt: 399 },
  { id: "importer.lc_landed_cost", name_en: "Import LC & Landed Cost", name_bn: "এলসি ও ল্যান্ডেড কস্ট", category: "INDUSTRY", price_bdt: 499 },
  { id: "manufacturing.bom_production", name_en: "Bill of Materials (BOM)", name_bn: "ফ্যাক্টরি কাঁচামাল (BOM)", category: "INDUSTRY", price_bdt: 599 },
  { id: "ai.smart_memo_scanner", name_en: "AI Memo OCR Scanner", name_bn: "এআই মেমো স্ক্যানার", category: "AI_TOOLS", price_bdt: 199 },
  { id: "ai.live_market_terminal", name_en: "Live Market Terminal", name_bn: "লাইভ মার্কেট টার্মিনাল", category: "AI_TOOLS", price_bdt: 249 },
  { id: "ai.document_rag_chat", name_en: "Document AI (PDF/CSV RAG)", name_bn: "ডকুমেন্ট এআই চ্যাট", category: "AI_TOOLS", price_bdt: 199 },
  { id: "security.aegis_pro_anomaly", name_en: "AEGIS Pro: Threat Guard", name_bn: "এজিস প্রো ফায়ারওয়াল", category: "AEGIS_SECURITY", price_bdt: 499 },
  { id: "security.aegis_enterprise_vault", name_en: "Enterprise E2EE Vault", name_bn: "এন্টারপ্রাইজ ভল্ট ও অডিট", category: "AEGIS_SECURITY", price_bdt: 999 },
];

export default function PricingEstimatorPage() {
  const router = useRouter();
  const { lang, t } = useLanguage();

  const [selectedIndustry, setSelectedIndustry] = useState<string>("wholesale_distribution");
  const [selectedMods, setSelectedMods] = useState<string[]>(
    INDUSTRY_REGISTRY["wholesale_distribution"].default_modules
  );
  const [seats, setSeats] = useState<number>(2);
  const [branches, setBranches] = useState<number>(1);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">("ANNUAL");

  const [quoteData, setQuoteData] = useState<any>(null);
  const [loadingQuote, setLoadingQuote] = useState<boolean>(false);

  const activeProfile = getIndustryProfile(selectedIndustry);

  // Sync default modules when changing industry
  const handleIndustryChange = (indId: string) => {
    setSelectedIndustry(indId);
    const prof = getIndustryProfile(indId);
    setSelectedMods(prof.default_modules);
  };

  const toggleModule = (modId: string, mandatory?: boolean) => {
    if (mandatory) return;
    setSelectedMods((prev) =>
      prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
    );
  };

  // Fetch server-calculated quote from backend
  useEffect(() => {
    const fetchQuote = async () => {
      setLoadingQuote(true);
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const resp = await fetch(`${apiBase}/api/v1/platform/stack-quote`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            industry_id: selectedIndustry,
            role_key: "OWNER_FOUNDER",
            enabled_modules: selectedMods,
            seat_count: seats,
            branch_count: branches,
          }),
        });
        if (resp.ok) {
          const res = await resp.json();
          setQuoteData(res.pricing_breakdown);
        }
      } catch {
        // Fallback local calculation
        const mods = ALL_MODULES.filter((m) => selectedMods.includes(m.id)).reduce(
          (s, m) => s + m.price_bdt,
          0
        );
        const extraSeats = Math.max(0, seats - 2) * 75;
        const extraBranches = Math.max(0, branches - 1) * 350;
        const total = mods + extraSeats + extraBranches;
        setQuoteData({
          base_platform_core_bdt: 0.0,
          selected_modules_bdt: mods,
          aegis_security_tier_bdt: 0.0,
          extra_seats_bdt: extraSeats,
          extra_branches_bdt: extraBranches,
          estimated_monthly_total_bdt: total,
          annual_discounted_total_bdt: total * 12 * 0.85,
        });
      } finally {
        setLoadingQuote(false);
      }
    };

    fetchQuote();
  }, [selectedIndustry, selectedMods, seats, branches]);

  const monthlyTotal = quoteData?.estimated_monthly_total_bdt ?? 0;
  const annualTotal = quoteData?.annual_discounted_total_bdt ?? monthlyTotal * 12 * 0.85;

  const faqs = [
    {
      q_en: "Which payment methods are accepted in Bangladesh?",
      q_bn: "বাংলাদেশে কোন কোন মাধ্যমে পেমেন্ট করা যাবে?",
      a_en: "We support seamless instant checkout via bKash, Nagad, Rocket, Upay, and all Bangladeshi Visa/Mastercard debit and credit cards through SSLCommerz.",
      a_bn: "বিকাশ, নগদ, রকেট, উপায় এবং দেশি-বিদেশি যেকোনো ভিসা বা মাস্টারকার্ড দিয়ে তাৎক্ষণিক পেমেন্ট সম্পন্ন করা যায়।",
    },
    {
      q_en: "Is my organization data kept separate from other companies?",
      q_bn: "আমার প্রতিষ্ঠানের ডেটা কি অন্য কোনো প্রতিষ্ঠানের সাথে মিশে যাবে?",
      a_en: "Strictly isolated. Trade Wolf OS runs cryptographic tenant isolation in PostgreSQL. No cross-tenant query can ever execute.",
      a_bn: "সম্পূর্ণ সুরক্ষিত। এজিস কোর ইঞ্জিন প্রতিটি প্রতিষ্ঠানের জন্য আলাদা এনক্রিপ্টেড টেন্যান্ট রুম নিশ্চিত করে। কোনোভাবেই ক্রস-টেন্যান্ট তথ্য ফাঁসের সুযোগ নেই।",
    },
    {
      q_en: "Can I scale or drop modules as my business grows?",
      q_bn: "ব্যবসা বাড়লে বা কমলে কি মডিউল পরিবর্তন করা যাবে?",
      a_en: "Yes! Trade Wolf OS is fully modular. You only pay for what you turn on. Never buy bloated all-in-one software suites again.",
      a_bn: "হ্যাঁ! এটি সম্পূর্ণ মডুলার। আপনার যখন যে মডিউলের প্রয়োজন হবে শুধু সেটিই অন বা অফ করতে পারবেন।",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Hero Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <Badge variant="accent" dot>
          <Sparkles className="w-3.5 h-3.5 mr-1 inline" />
          {t("MODULAR B2B PRICING • PAY ONLY FOR WHAT YOU USE", "মডুলার প্রাইসিং • যতটুকু ব্যবহার করবেন শুধু ততটুকুর খরচ")}
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          {t("Build Your Custom Business Stack", "আপনার ব্যবসায়ের উপযোগী সফটওয়্যার স্ট্যাক সাজান")}
        </h1>
        <p className="text-sm sm:text-base text-slate-400">
          {t(
            "Select your business archetype, pick only the modules you need today, and calculate your exact monthly and annual BDT quote with zero hidden fees.",
            "আপনার ব্যবসার ধরন অনুযায়ী মডিউল নির্বাচন করুন এবং কোনো লুকানো চার্জ ছাড়াই সরাসরি বিডিটি খরচের হিসাব পান।"
          )}
        </p>

        {/* Monthly vs Annual Toggle */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 mt-4">
          <button
            onClick={() => setBillingCycle("MONTHLY")}
            className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
              billingCycle === "MONTHLY"
                ? "bg-slate-800 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {t("Monthly Billing", "মাসিক বিল")}
          </button>
          <button
            onClick={() => setBillingCycle("ANNUAL")}
            className={`px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
              billingCycle === "ANNUAL"
                ? "bg-sky-500 text-black shadow-lg shadow-sky-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span>{t("Annual Prepay", "বার্ষিক অগ্রিম")}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-bold">
              15% OFF
            </span>
          </button>
        </div>
      </div>

      {/* Main Interactive Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Archetype Selector & Module Picker */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Industry Archetype Picker */}
          <div className="p-6 rounded-2xl bg-[#0e1217]/90 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>{t("1. Select Industry Archetype", "১. ব্যবসার ধরন বেছে নিন")}</span>
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {activeProfile.wave}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Object.values(INDUSTRY_REGISTRY).map((ind: IndustryProfile) => {
                const active = selectedIndustry === ind.id;
                return (
                  <button
                    key={ind.id}
                    onClick={() => handleIndustryChange(ind.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all text-xs font-medium ${
                      active
                        ? "bg-sky-500/15 border-sky-400 text-white ring-1 ring-sky-400 font-bold"
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    <div className="truncate">{t(ind.name_en, ind.name_bn)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Modular Stack Selection */}
          <div className="p-6 rounded-2xl bg-[#0e1217]/90 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              <span>{t("2. Pick Modules For Your Workspace", "২. আপনার প্রয়োজনীয় মডিউলসমূহ নির্বাচন করুন")}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_MODULES.map((mod) => {
                const isSelected = selectedMods.includes(mod.id);
                return (
                  <div
                    key={mod.id}
                    onClick={() => toggleModule(mod.id, mod.mandatory)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-slate-900 border-sky-500/40 text-white"
                        : "bg-slate-950/40 border-slate-850 text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <span>{t(mod.name_en, mod.name_bn)}</span>
                        {mod.mandatory && (
                          <Badge variant="success">FREE</Badge>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {mod.category}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-sky-400">
                        {mod.price_bdt === 0 ? "FREE" : `৳${mod.price_bdt}/mo`}
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full border mt-1 ml-auto flex items-center justify-center ${
                          isSelected
                            ? "border-sky-400 bg-sky-500/20 text-sky-400"
                            : "border-slate-700 bg-transparent"
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 3: Sliders for Seats and Outlets */}
          <div className="p-6 rounded-2xl bg-[#0e1217]/90 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <span>{t("3. Scale Your Team & Outlets", "৩. টিম সদস্য ও শাখা সংখ্যা")}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-slate-300">Team Seats</span>
                  <span className="text-sky-400 font-bold">{seats} Seats (2 Free)</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                  Extra seats: ৳75 / seat / month
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-slate-300">Outlets / Branches</span>
                  <span className="text-sky-400 font-bold">{branches} Branch (1 Free)</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={branches}
                  onChange={(e) => setBranches(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                  Extra branches: ৳350 / branch / month
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Live Price Breakdown & Sticky Action Card */}
        <div className="space-y-6">
          <div className="sticky top-20 rounded-2xl bg-gradient-to-b from-slate-900 to-[#0e1217] border border-slate-700/80 p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-800 pb-4">
              <span className="text-xs font-mono uppercase text-sky-400 font-bold tracking-wider">
                {t("YOUR LIVE STACK QUOTE", "আপনার লাইভ কোটেশন")}
              </span>
              <div className="text-3xl font-extrabold font-mono text-white mt-2">
                {billingCycle === "ANNUAL" ? (
                  <>
                    ৳{Math.round(annualTotal / 12).toLocaleString()}
                    <span className="text-xs font-normal text-slate-400 font-sans ml-1">
                      / mo (billed ৳{Math.round(annualTotal).toLocaleString()}/yr)
                    </span>
                  </>
                ) : (
                  <>
                    ৳{Math.round(monthlyTotal).toLocaleString()}
                    <span className="text-xs font-normal text-slate-400 font-sans ml-1">
                      / month
                    </span>
                  </>
                )}
              </div>
              {billingCycle === "ANNUAL" && (
                <div className="mt-2 text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2.5 py-1 rounded-lg inline-block">
                  Saving ৳{Math.round(monthlyTotal * 12 * 0.15).toLocaleString()}/year with 15% discount
                </div>
              )}
            </div>

            {/* Price Itemization */}
            <div className="space-y-2.5 text-xs font-mono divide-y divide-slate-800/60">
              <div className="flex justify-between pt-1 text-slate-300">
                <span>Base Platform Core</span>
                <span className="text-emerald-400 font-bold">৳0.00 (Free)</span>
              </div>
              <div className="flex justify-between pt-2 text-slate-300">
                <span>Selected Modules ({selectedMods.length})</span>
                <span className="text-white">৳{quoteData?.selected_modules_bdt ?? 0}</span>
              </div>
              <div className="flex justify-between pt-2 text-slate-300">
                <span>AEGIS Baseline Security</span>
                <span className="text-emerald-400 font-bold">Included</span>
              </div>
              <div className="flex justify-between pt-2 text-slate-300">
                <span>Extra Seats ({Math.max(0, seats - 2)})</span>
                <span className="text-white">৳{quoteData?.extra_seats_bdt ?? 0}</span>
              </div>
              <div className="flex justify-between pt-2 text-slate-300">
                <span>Extra Branches ({Math.max(0, branches - 1)})</span>
                <span className="text-white">৳{quoteData?.extra_branches_bdt ?? 0}</span>
              </div>
            </div>

            <Button
              size="lg"
              variant="accent"
              className="w-full"
              onClick={() => router.push("/onboarding")}
              rightIcon={<ArrowRight className="w-4 h-4 ml-1" />}
            >
              {t("Start With This Stack", "এই স্ট্যাক দিয়ে শুরু করুন")}
            </Button>

            <div className="space-y-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Instant activation via SSLCommerz (bKash/Nagad/Cards)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Cryptographic tenant isolation with SQLite/Postgres WAL</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="p-8 rounded-2xl bg-[#0e1217]/70 border border-slate-800 space-y-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-sky-400" />
          <span>{t("Frequently Asked Questions", "সচরাচর জিজ্ঞাসিত প্রশ্নাবলী")}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {faqs.map((faq, idx) => (
            <div key={idx} className="space-y-2">
              <h4 className="text-xs font-bold text-white leading-snug">
                {t(faq.q_en, faq.q_bn)}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t(faq.a_en, faq.a_bn)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
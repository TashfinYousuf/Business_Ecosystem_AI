"use client";

/**
 * frontend/web/app/onboarding/page.tsx
 * Trade Wolf OS — 10 Industry Selection & Workspace Onboarding Wizard
 * Locks Industry Profile, Role, and Selected Modules, then routes to '/payment' for checkout.
 */

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  UserCheck,
  Layers,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Shield,
  ShoppingBag,
  Utensils,
  Truck,
  Globe2,
  Factory,
  ShoppingCart,
  Code2,
  Briefcase,
  HardHat,
  Wheat,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  useWorkspace,
  ENTERPRISE_ROLES,
} from "@/lib/WorkspaceContext";
import {
  INDUSTRY_REGISTRY,
  getIndustryProfile,
  IndustryProfile,
} from "@/lib/industryRegistry";
import { Badge, Button } from "@/components/ui";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShoppingBag,
  Utensils,
  Truck,
  Globe2,
  Factory,
  ShoppingCart,
  Code2,
  Briefcase,
  HardHat,
  Wheat,
};

interface SelectableModule {
  id: string;
  title_en: string;
  title_bn: string;
  desc_en: string;
  desc_bn: string;
  price_bdt: number;
  mandatory?: boolean;
}

const AVAILABLE_MODULES: SelectableModule[] = [
  {
    id: "core.command_center",
    title_en: "Core Dashboard & Business Health",
    title_bn: "মূল ড্যাশবোর্ড ও হেলথ স্কোর",
    desc_en: "Real-time sales, cashflow, and stability tracking",
    desc_bn: "লাইভ বিক্রি, ক্যাশফ্লো এবং বিজনেস হেলথ ট্র্যাকার",
    price_bdt: 0,
    mandatory: true,
  },
  {
    id: "security.aegis_baseline",
    title_en: "AEGIS Core Security (Included Free)",
    title_bn: "এজিস কোর সিকিউরিটি (ফ্রি)",
    desc_en: "Tenant isolation, encrypted database, and role enforcement",
    desc_bn: "টেন্যান্ট আইসোলেশন, ডাটাবেজ এনক্রিপশন ও রোল গার্ড",
    price_bdt: 0,
    mandatory: true,
  },
  {
    id: "retail.pos_quick_sale",
    title_en: "Quick Sale POS & Digital Invoicing",
    title_bn: "দ্রুত বিক্রি (POS) ও ডিজিটাল মেমো",
    desc_en: "WhatsApp receipts and QR payment links",
    desc_bn: "হোয়াটসঅ্যাপ মেমো ও কিউআর পেমেন্ট লিংক",
    price_bdt: 199,
  },
  {
    id: "commerce.baki_ledger",
    title_en: "Customer Dues (Baki) & Reminders",
    title_bn: "বাকির খাতা ও তাগাদা মেসেজ",
    desc_en: "Due tracking and automated WhatsApp payment reminders",
    desc_bn: "বকেয়া হিসাব এবং স্বয়ংক্রিয় হোয়াটসঅ্যাপ তাগাদা",
    price_bdt: 149,
  },
  {
    id: "commerce.inventory_stock",
    title_en: "Inventory & Warehouse Stock",
    title_bn: "পণ্য স্টক ও গোডাউন হিসাব",
    desc_en: "Stock tracking and low-stock alerts",
    desc_bn: "স্টক ট্র্যাকিং এবং লো-স্টক সতর্কবার্তা",
    price_bdt: 249,
  },
  {
    id: "wholesale.dealer_credit",
    title_en: "Wholesale Orders & Dealer Credit",
    title_bn: "পাইকারি অর্ডার ও ডিলার ক্রেডিট",
    desc_en: "Bulk orders, dealer credit limits, and DO generation",
    desc_bn: "পাইকারি চালান, ডিলার ক্রেডিট ও চালান তৈরি",
    price_bdt: 399,
  },
  {
    id: "restaurant.kitchen_kot",
    title_en: "Table & Kitchen Order Ticket (KOT)",
    title_bn: "টেবিল ও কিচেন ওটি কিউ (KOT)",
    desc_en: "Live table status, KOT dispatch, and waiter billing",
    desc_bn: "টেবিল ব্যালেন্স ও সরাসরি কিচেনে কেওটি প্রেরণ",
    price_bdt: 299,
  },
  {
    id: "manufacturing.bom_production",
    title_en: "Bill of Materials (BOM) & Factory Orders",
    title_bn: "ফ্যাক্টরি প্রোডাকশন ও কাঁচামাল (BOM)",
    desc_en: "Multi-level raw materials mapping and floor progress",
    desc_bn: "কাঁচামাল তালিকা ও ফ্যাক্টরি ফ্লোর ট্র্যাকিং",
    price_bdt: 599,
  },
  {
    id: "ai.smart_memo_scanner",
    title_en: "AI Memo Scanner & Voice Entry",
    title_bn: "এআই মেমো স্ক্যানার ও ভয়েস এন্ট্রি",
    desc_en: "Convert paper memos and voice notes into stock & sales",
    desc_bn: "কাঁচা মেমো ও ভয়েস নোট থেকে অটোমেটিক খাতায় এন্ট্রি",
    price_bdt: 199,
  },
  {
    id: "security.aegis_pro_anomaly",
    title_en: "AEGIS Pro: Advanced Threat Guard",
    title_bn: "এজিস প্রো: অ্যাডভান্সড সিকিউরিটি গার্ড",
    desc_en: "Anomaly detection, bulk export guard & emergency kill-switch",
    desc_bn: "অ্যানোমালি ডিটেকশন, ডেটা এক্সপোর্ট গার্ড ও কিল-সুইচ",
    price_bdt: 499,
  },
];

export default function OnboardingModalWizardPage() {
  const router = useRouter();
  const { lang, t, user } = useLanguage();
  const { industry, role, stageOnboardingForPayment, pushToast } = useWorkspace();

  const [selectedIndustryId, setSelectedIndustryId] = useState<string>(industry.id);
  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(role.key);
  const [selectedMods, setSelectedMods] = useState<string[]>(industry.default_modules);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [seats, setSeats] = useState<number>(2);
  const [branches, setBranches] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const chosenProfile = getIndustryProfile(selectedIndustryId);
  const chosenRole = ENTERPRISE_ROLES[selectedRoleKey] || ENTERPRISE_ROLES["OWNER_FOUNDER"];

  const handleSelectIndustry = (indId: string) => {
    setSelectedIndustryId(indId);
    const found = getIndustryProfile(indId);
    if (found) {
      setSelectedMods([
        "core.command_center",
        "security.aegis_baseline",
        ...found.default_modules.filter((m) => m !== "core.command_center"),
      ]);
      // Initialize default answers
      const defAnswers: Record<string, any> = {};
      found.onboarding_questions.forEach((q) => {
        defAnswers[q.id] = q.default_value;
      });
      setAnswers(defAnswers);
    }
  };

  const toggleMod = (modId: string, mandatory?: boolean) => {
    if (mandatory) return;
    setSelectedMods((prev) =>
      prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
    );
  };

  const modulesCost = AVAILABLE_MODULES.reduce(
    (sum, m) => (selectedMods.includes(m.id) ? sum + m.price_bdt : sum),
    0
  );
  const extraSeatsCost = Math.max(0, seats - 2) * 75;
  const extraBranchesCost = Math.max(0, branches - 1) * 350;
  const monthlyTotal = modulesCost + extraSeatsCost + extraBranchesCost;

  const handleProceedToPayment = async () => {
    setSubmitting(true);
    let orgId = `org-${Math.random().toString(36).substring(2, 9)}`;

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiBase}/api/v1/platform/onboarding/lock-workspace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_name: user.orgName || "Enterprise Workspace",
          user_name: user.name || "Founder",
          email: user.email || "founder@tradewolf.io",
          industry_id: selectedIndustryId,
          role_key: selectedRoleKey,
          enabled_modules: selectedMods,
          seat_count: seats,
          branch_count: branches,
          monthly_total_override_bdt: monthlyTotal,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        orgId = data.org_id;
      }
    } catch {
      // Fallback
    }

    stageOnboardingForPayment({
      org_id: orgId,
      org_name: user.orgName || "Enterprise Workspace",
      user_name: user.name || "Founder",
      email: user.email || "founder@tradewolf.io",
      industry_id: selectedIndustryId,
      role_key: selectedRoleKey,
      enabled_modules: selectedMods,
      seat_count: seats,
      branch_count: branches,
      monthly_total_bdt: monthlyTotal,
    });

    pushToast(
      "Configuration Saved",
      `Proceeding to checkout (৳${monthlyTotal.toLocaleString()}/month).`,
      "success"
    );
    setSubmitting(false);
    router.push("/payment");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-2xl border border-slate-800 bg-[#0e1217]/90 p-6 md:p-8 shadow-2xl space-y-8 backdrop-blur-md">
        <div className="border-b border-slate-800 pb-5">
          <Badge variant="accent">
            {t("STEP 1 OF 2 • WORKSPACE SETUP & ARCHETYPE LOCK", "ধাপ ১/২ • ওয়ার্কস্পেস আর্কিটাইপ ও প্ল্যান নির্বাচন")}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-3">
            {t("Select Your Business Archetype, Role & Module Stack", "আপনার ব্যবসার ধরন, রোল এবং প্রয়োজনীয় মডিউল নির্বাচন করুন")}
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            {t(
              "Once confirmed and paid, your workspace industry profile and role permissions will be strictly enforced server-side.",
              "পেমেন্ট কনফার্ম করার পর সার্ভার-সাইডে আপনার ইন্ডাস্ট্রি প্রোফাইল এবং রোল পারমিশন লক হয়ে যাবে।"
            )}
          </p>
        </div>

        {/* 1. Industry Archetype Selection Grid (10 Canonical Profiles) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="h-4 w-4 text-sky-400" />
              <span>{t("1. Select Business Archetype", "১. আপনার ব্যবসার ধরন বেছে নিন")}</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">
              10 {t("Specialized Profiles", "টি বিশেষায়িত প্রোফাইল")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Object.values(INDUSTRY_REGISTRY).map((ind: IndustryProfile) => {
              const active = selectedIndustryId === ind.id;
              const Icon = ICON_MAP[ind.icon_name] || Building2;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => handleSelectIndustry(ind.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between ${
                    active
                      ? "bg-sky-500/15 border-sky-400 text-white shadow-lg shadow-sky-500/10 ring-1 ring-sky-400"
                      : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className={`p-2 rounded-lg ${active ? "bg-sky-500/20 text-sky-300" : "bg-slate-800 text-slate-400"}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-mono opacity-60">
                        {ind.wave.split("•")[0].trim()}
                      </span>
                    </div>
                    <div className="text-xs font-bold leading-tight">
                      {t(ind.name_en, ind.name_bn)}
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-slate-500 mt-2.5 pt-2 border-t border-slate-800/80 truncate">
                    {t(ind.terminology_en.orders, ind.terminology_bn.orders)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Industry Specific Setup Questions */}
        {chosenProfile.onboarding_questions.length > 0 && (
          <div className="p-4 rounded-xl border border-sky-500/20 bg-sky-950/20 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" />
              <span>{t("Industry Operations Setup", "ইন্ডাস্ট্রি সেটআপ প্রশ্ন")}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chosenProfile.onboarding_questions.map((q) => (
                <div key={q.id} className="space-y-1.5">
                  <label className="text-xs text-slate-300 font-medium block">
                    {t(q.question_en, q.question_bn)}
                  </label>
                  {q.type === "boolean" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: true }))}
                        className={`px-3 py-1 rounded-lg text-xs font-mono border ${
                          answers[q.id] !== false
                            ? "bg-sky-500/20 border-sky-400 text-sky-300"
                            : "bg-slate-900 border-slate-800 text-slate-400"
                        }`}
                      >
                        {t("Yes", "হ্যাঁ")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: false }))}
                        className={`px-3 py-1 rounded-lg text-xs font-mono border ${
                          answers[q.id] === false
                            ? "bg-sky-500/20 border-sky-400 text-sky-300"
                            : "bg-slate-900 border-slate-800 text-slate-400"
                        }`}
                      >
                        {t("No", "না")}
                      </button>
                    </div>
                  ) : q.type === "select" && q.options ? (
                    <select
                      value={answers[q.id] || String(q.default_value)}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 font-mono"
                    >
                      {q.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {t(opt.label_en, opt.label_bn)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      value={answers[q.id] ?? q.default_value}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: Number(e.target.value) }))}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 font-mono"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Role Selection */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-emerald-400" />
            <span>{t("2. Assign Primary Admin / Operational Role", "২. আপনার প্রাথমিক রোল নির্ধারণ করুন")}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.values(ENTERPRISE_ROLES).map((r) => {
              const active = selectedRoleKey === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setSelectedRoleKey(r.key)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    active
                      ? "bg-emerald-950/40 border-emerald-400 text-white shadow-lg ring-1 ring-emerald-400"
                      : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="text-xs font-bold">{t(r.title_en, r.title_bn)}</div>
                  <div className="text-[11px] text-slate-400 font-sans mt-0.5">{r.scope}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Module Stack Configurator */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-sky-400" />
              <span>{t("3. Build Your Modular Stack", "৩. প্রয়োজনীয় মডিউলসমূহ নির্বাচন করুন")}</span>
            </h2>
            <span className="text-xs font-mono text-emerald-400">
              ৳{modulesCost.toLocaleString()} / mo
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {AVAILABLE_MODULES.map((mod) => {
              const isSelected = selectedMods.includes(mod.id);
              return (
                <div
                  key={mod.id}
                  onClick={() => toggleMod(mod.id, mod.mandatory)}
                  className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? "bg-slate-900 border-sky-500/50 text-white"
                      : "bg-slate-950/50 border-slate-850 text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span>{t(mod.title_en, mod.title_bn)}</span>
                      {mod.mandatory && (
                        <Badge variant="success">
                          {t("Core Free", "ফ্রি")}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      {t(mod.desc_en, mod.desc_bn)}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-sky-400">
                      {mod.price_bdt === 0 ? "FREE" : `৳${mod.price_bdt}/mo`}
                    </div>
                    <div className="mt-1">
                      <CheckCircle2
                        className={`w-4 h-4 ml-auto ${
                          isSelected ? "text-sky-400" : "text-slate-700"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Scale Sliders: Seats & Branches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div>
            <div className="flex items-center justify-between text-xs font-mono mb-1">
              <span>{t("Team User Seats", "ইউজার সংখ্যা")}</span>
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
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-mono mb-1">
              <span>{t("Operating Branches / Outlets", "শাখা বা আউটলেট সংখ্যা")}</span>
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
          </div>
        </div>

        {/* 6. Checkout Summary & Lock Action */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-slate-400">
              {t("Total Monthly SaaS Subscription", "মোট মাসিক সাবস্ক্রিপশন")}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white mt-0.5">
              ৳{monthlyTotal.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400 font-sans">/ month</span>
            </div>
          </div>

          <Button
            size="lg"
            variant="accent"
            isLoading={submitting}
            onClick={handleProceedToPayment}
            rightIcon={<ArrowRight className="w-4 h-4 ml-1" />}
          >
            {t("Lock & Proceed to Checkout", "লক করুন ও পেমেন্টে যান")}
          </Button>
        </div>
      </div>
    </div>
  );
}
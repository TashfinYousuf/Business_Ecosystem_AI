"use client";

/**
 * frontend/web/app/page.tsx
 * Trade Wolf OS — Public Landing Page (v3.1 Production Architecture)
 * Design System: Dynamic CSS Variable Bridging (Wolf Dark Ash & Metallic Steel)
 *
 * PRESERVED:
 *  - All existing text copy, Bengali translations, and typography intact.
 *  - Complete Framer Motion transitions, staged entrances, and scroll reveals.
 *  - 10 Industry Profiles, Preview Tables, Trust Strip, and Capabilities.
 *
 * UPGRADED:
 *  - Dynamic CSS Theme Bridging: Replaced rigid hex overrides with CSS variables
 *    (bg-[var(--bg-primary)], bg-[var(--bg-card)], border-[var(--border-subtle)]).
 *  - Pre-Login Setup: Users can select any industry on landing and land on /onboarding
 *    with pre-staged state without requiring prior authentication.
 *  - Authenticated Session Guard: If user is already logged in, automatically redirects
 *    away from landing (/) and /onboarding to /dashboard, while keeping /pricing accessible.
 */

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useInView } from "framer-motion";
import {
  ArrowRight, ShieldCheck, Layers, Lock, Building2,
  CheckCircle2, Users, ShoppingBag, Utensils, Truck,
  Globe2, Factory, ShoppingCart, Code2, Briefcase,
  HardHat, Wheat, Zap,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  INDUSTRY_REGISTRY,
  IndustryProfile,
  getIndustryProfile,
} from "@/lib/industryRegistry";
import { Button } from "@/components/ui";

// ─── MOTION VARIANTS ──────────────────────────────────────────────────────────

const FADE_UP = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

const STAGGER = {
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const SECTION_REVEAL = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
};

// ─── ICON MAP ─────────────────────────────────────────────────────────────────

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShoppingBag, Utensils, Truck, Globe2, Factory,
  ShoppingCart, Code2, Briefcase, HardHat, Wheat,
};

// ─── INDUSTRY PREVIEW DATA ────────────────────────────────────────────────────

interface PreviewMetric {
  label: string;
  value: string;
  status: "warning" | "danger" | "success" | "neutral";
  note: string;
}

interface PreviewRow {
  id: string;
  description: string;
  party: string;
  amount: string;
  badge: string;
  badgeVariant: "pending" | "done" | "transit";
}

interface IndustryPreview {
  industry: string;
  metrics: PreviewMetric[];
  rows: PreviewRow[];
}

const INDUSTRY_PREVIEW: Record<string, IndustryPreview> = {
  wholesale_distribution: {
    industry: "Wholesale Distribution",
    metrics: [
      { label: "Pending Orders",  value: "12",      status: "warning", note: "Awaiting dispatch"  },
      { label: "Low Stock SKUs",  value: "3",       status: "danger",  note: "Reorder required"   },
      { label: "Supplier Balance",value: "৳48,200", status: "neutral", note: "Due in 7 days"      },
    ],
    rows: [
      { id: "WO-1023", description: "Steel Rods — 50 MT",   party: "Dhaka Steel Co.", amount: "৳84,000", badge: "PENDING",     badgeVariant: "pending" },
      { id: "WO-1022", description: "Cement — 200 bags",    party: "CFC Ltd.",        amount: "৳32,000", badge: "DELIVERED",   badgeVariant: "done"    },
      { id: "WO-1021", description: "Paint Thinner 20L",    party: "Ruposhi Paints",  amount: "৳8,400",  badge: "IN TRANSIT",  badgeVariant: "transit" },
    ],
  },
  retail_shop: {
    industry: "Retail Shop",
    metrics: [
      { label: "Today's Sales",  value: "৳18,700", status: "success", note: "Cash + credit"   },
      { label: "Low Stock Items",value: "7",        status: "warning", note: "Needs reorder"   },
      { label: "Open Khata",     value: "৳12,500", status: "neutral", note: "8 customers"     },
    ],
    rows: [
      { id: "S-0891", description: "Groceries & FMCG",   party: "Walk-in",      amount: "৳1,250", badge: "PAID", badgeVariant: "done"    },
      { id: "S-0890", description: "Mobile Accessories", party: "Rakib Hossain", amount: "৳3,200", badge: "DUE",  badgeVariant: "pending" },
      { id: "S-0889", description: "Household Items",    party: "Walk-in",       amount: "৳680",   badge: "PAID", badgeVariant: "done"    },
    ],
  },
  restaurant: {
    industry: "Restaurant",
    metrics: [
      { label: "Active Tables",   value: "8 / 12",  status: "success", note: "Service ongoing"    },
      { label: "Kitchen Queue",   value: "5 orders", status: "warning", note: "Avg 12 min wait"   },
      { label: "Today's Revenue", value: "৳23,400", status: "success", note: "Lunch + dinner"     },
    ],
    rows: [
      { id: "T-07", description: "Grilled Chicken + Rice", party: "Table 7",  amount: "৳580",   badge: "READY",   badgeVariant: "done"    },
      { id: "T-03", description: "Mixed Platter for 4",    party: "Table 3",  amount: "৳1,240", badge: "COOKING", badgeVariant: "pending" },
      { id: "T-11", description: "Drinks + Dessert",       party: "Table 11", amount: "৳320",   badge: "SERVED",  badgeVariant: "transit" },
    ],
  },
  import_export: {
    industry: "Import-Export",
    metrics: [
      { label: "Active Shipments",  value: "4",       status: "neutral", note: "Dhaka + CTG port"  },
      { label: "LC Settlement Due", value: "৳2.1M",  status: "warning", note: "This month"        },
      { label: "Customs Pending",   value: "1 item",  status: "warning", note: "Docs needed"       },
    ],
    rows: [
      { id: "SH-224", description: "Electronics — 40ft",   party: "ShenZhen Exports",  amount: "৳4.8M",   badge: "IN TRANSIT", badgeVariant: "transit" },
      { id: "SH-223", description: "Fabrics — 3,000m",     party: "Mumbai Mills",       amount: "৳840K",   badge: "CLEARED",    badgeVariant: "done"    },
      { id: "SH-222", description: "Machinery Parts",      party: "Beijing Industrial", amount: "৳1.2M",   badge: "PENDING LC", badgeVariant: "pending" },
    ],
  },
  manufacturing: {
    industry: "Manufacturing",
    metrics: [
      { label: "Active Orders",     value: "6",           status: "neutral", note: "3 lines running"     },
      { label: "Raw Mat. Alerts",   value: "2 SKUs",      status: "danger",  note: "Below safety stock"  },
      { label: "Ready to Dispatch", value: "1,400 units", status: "success", note: "Awaiting confirm"    },
    ],
    rows: [
      { id: "PO-441", description: "Galv. Sheet 500 pcs", party: "Line 2", amount: "85% done", badge: "IN PROGRESS", badgeVariant: "transit" },
      { id: "PO-440", description: "MS Angle 800 kg",      party: "Line 1", amount: "Complete",  badge: "QC PENDING",  badgeVariant: "pending" },
      { id: "PO-439", description: "Steel Coil Process",   party: "Line 3", amount: "Shipped",   badge: "DONE",        badgeVariant: "done"    },
    ],
  },
  it_services: {
    industry: "IT Services",
    metrics: [
      { label: "Active Projects", value: "9",      status: "neutral", note: "6 clients"      },
      { label: "Invoices Due",    value: "৳1.4L",  status: "warning", note: "Net-30 terms"   },
      { label: "Renewals Due",    value: "3 items", status: "neutral", note: "This month"     },
    ],
    rows: [
      { id: "PRJ-071", description: "ERP Customisation",  party: "Dhaka Pharma",  amount: "৳2,40,000", badge: "IN PROGRESS", badgeVariant: "transit" },
      { id: "PRJ-070", description: "Website Redesign",   party: "Fashion Co.",   amount: "৳75,000",   badge: "INVOICED",    badgeVariant: "pending" },
      { id: "PRJ-069", description: "Annual Maintenance", party: "NGO Client",    amount: "৳48,000",   badge: "RENEWED",     badgeVariant: "done"    },
    ],
  },
};

function getPreview(id: string): IndustryPreview {
  return INDUSTRY_PREVIEW[id] ?? INDUSTRY_PREVIEW["wholesale_distribution"];
}

// ─── CAPABILITIES ─────────────────────────────────────────────────────────────

const CAPABILITIES = [
  {
    icon: ShoppingBag,
    titleEn: "Run day-to-day operations",
    titleBn: "প্রতিদিনের কাজ পরিচালনা করুন",
    descEn:  "Process sales, track orders, manage stock levels, generate invoices, and log supplier purchases — all in one workspace, in your industry's own terminology.",
    descBn:  "বিক্রয়, অর্ডার, স্টক, ইনভয়েস এবং সরবরাহকারীর ক্রয় — সব একটি ওয়ার্কস্পেসে, আপনার শিল্পের ভাষায়।",
  },
  {
    icon: Zap,
    titleEn: "Understand business performance",
    titleBn: "ব্যবসার অবস্থা বুঝুন",
    descEn:  "Track receivables and payables, review sales trends, monitor overdue balances, and see where cash is held — without needing a separate finance tool.",
    descBn:  "প্রাপ্য ও দেয় অর্থ, বিক্রয় প্রবণতা, বকেয়া এবং নগদ অবস্থান — আলাদা কোনো অ্যাপ ছাড়াই।",
  },
  {
    icon: Users,
    titleEn: "Coordinate teams with clear permissions",
    titleBn: "স্পষ্ট অনুমতি দিয়ে দল পরিচালনা করুন",
    descEn:  "Define roles for owners, managers, salespeople, and accounts staff. Each person sees and does only what their role permits. Sensitive actions are logged.",
    descBn:  "মালিক, ব্যবস্থাপক, বিক্রয়কর্মী এবং হিসাবরক্ষকের জন্য আলাদা ভূমিকা। প্রতিটি কার্যক্রম লগ করা হয়।",
  },
  {
    icon: Layers,
    titleEn: "Configure as the business grows",
    titleBn: "ব্যবসার সাথে সাথে কনফিগার করুন",
    descEn:  "Start with core modules and expand when ready. Add purchasing, multi-location inventory, team management, or AI-assisted workflows as your operation scales.",
    descBn:  "মূল মডিউল দিয়ে শুরু করুন। ব্যবসা বাড়লে ক্রয়, বহু শাখা, দল ব্যবস্থাপনা বা AI-সহায়তা যোগ করুন।",
  },
] as const;

// ─── SECURITY ITEMS ───────────────────────────────────────────────────────────

const SECURITY_ITEMS = [
  {
    icon: "🏢",
    variant: "blue" as const,
    titleEn: "Organisation-scoped data separation",
    titleBn: "সংগঠন-ভিত্তিক ডেটা বিভাজন",
    descEn:  "Each organisation's records, users, and configurations are isolated at the database level. One tenant cannot access another's data.",
    descBn:  "প্রতিটি প্রতিষ্ঠানের রেকর্ড ডেটাবেস স্তরে আলাদা। এক প্রতিষ্ঠান অন্যটির ডেটা দেখতে পারে না।",
  },
  {
    icon: "👤",
    variant: "blue" as const,
    titleEn: "Role-based access controls",
    titleBn: "ভূমিকা-ভিত্তিক প্রবেশাধিকার নিয়ন্ত্রণ",
    descEn:  "Every route and action is verified server-side. Users see and act only within what their assigned role permits.",
    descBn:  "প্রতিটি রুট এবং কার্যক্রম সার্ভারে যাচাই করা হয়। ব্যবহারকারীরা শুধু তাদের ভূমিকার আওতায় কাজ করতে পারেন।",
  },
  {
    icon: "📋",
    variant: "green" as const,
    titleEn: "Auditable activity for sensitive actions",
    titleBn: "সংবেদনশীল কার্যক্রমের নিরীক্ষা",
    descEn:  "Finance actions, purchasing approvals, and user management are logged with timestamp and actor information where implemented.",
    descBn:  "অর্থ, ক্রয় অনুমোদন এবং ব্যবহারকারী ব্যবস্থাপনার কার্যক্রম সময় ও ব্যক্তিসহ লগ করা হয়।",
  },
  {
    icon: "🔒",
    variant: "green" as const,
    titleEn: "Encrypted storage for sensitive data",
    titleBn: "সংবেদনশীল ডেটার এনক্রিপ্টেড স্টোরেজ",
    descEn:  "Sensitive operational data is stored encrypted at rest. Credentials and private keys are not exposed in logs or error responses.",
    descBn:  "সংবেদনশীল ডেটা এনক্রিপ্টেড অবস্থায় সংরক্ষণ করা হয়। প্রমাণপত্র লগে প্রকাশিত হয় না।",
  },
] as const;

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

function RevealSection({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      variants={SECTION_REVEAL}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function MetricStatus({ status }: { status: PreviewMetric["status"] }) {
  const map = {
    warning: { cls: "text-amber-400",   text: "⚠ Action needed" },
    danger:  { cls: "text-red-400",     text: "🔴 Urgent"        },
    success: { cls: "text-emerald-400", text: "✓ On track"       },
    neutral: { cls: "text-[var(--text-muted,#64748b)]", text: "" },
  };
  const { cls, text } = map[status];
  return (
    <span className={`font-mono text-[10px] mt-0.5 block ${cls}`}>{text}</span>
  );
}

function RowBadge({
  badge,
  badgeVariant,
  variant,
}: {
  badge: PreviewRow["badge"];
  badgeVariant?: PreviewRow["badgeVariant"];
  variant?: PreviewRow["badgeVariant"];
}) {
  const styles: Record<PreviewRow["badgeVariant"], string> = {
    pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    done:    "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    transit: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  };
  const resolvedVariant: PreviewRow["badgeVariant"] =
    badgeVariant ?? variant ?? "pending";

  return (
    <span
      className={`inline-block font-mono text-[9px] px-1.5 py-0.5 rounded border ${styles[resolvedVariant]}`}
    >
      {badge}
    </span>
  );
}

function ProductPreview({ industryId }: { industryId: string }) {
  const preview = getPreview(industryId);

  return (
    <div className="bg-[var(--bg-card,#161f30)] border border-[var(--border-subtle,rgba(255,255,255,0.08))] rounded-[14px] overflow-hidden shadow-[0_36px_72px_rgba(0,0,0,0.5),0_0_0_1px_rgba(37,99,235,0.05)] transition-colors duration-200">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle,rgba(255,255,255,0.08))] bg-black/20">
        <div className="flex gap-1.5">
          {["#C0392B","#D4AC0D","#27AE60"].map((c) => (
            <div key={c} className="w-[9px] h-[9px] rounded-full" style={{ background: c }} />
          ))}
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted,#94a3b8)] tracking-wider">
          TRADE WOLF OS — WORKSPACE
        </span>
        <span className="font-mono text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded px-1.5 py-0.5">
          ● LIVE
        </span>
      </div>

      {/* Body: sidebar + main */}
      <div className="grid grid-cols-[44px_1fr]">
        <div className="bg-black/15 border-r border-[var(--border-subtle,rgba(255,255,255,0.08))] flex flex-col gap-1 py-2.5">
          {["📊","🛒","📦","💰","👥"].map((ic, i) => (
            <div
              key={i}
              className={`w-7 h-7 flex items-center justify-center mx-auto rounded-md text-[14px] ${
                i === 0 ? "bg-blue-600/20 text-white" : "text-[var(--text-secondary,#94a3b8)]"
              }`}
            >
              {ic}
            </div>
          ))}
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-bold text-[var(--text-primary,#ffffff)]">
              {preview.industry}
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted,#64748b)]">Today</span>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            {preview.metrics.map((m) => (
              <div
                key={m.label}
                className="bg-black/20 border border-[var(--border-subtle,rgba(255,255,255,0.06))] rounded-lg p-2"
              >
                <div className="font-mono text-[9px] text-[var(--text-muted,#94a3b8)] uppercase tracking-wide mb-1">
                  {m.label}
                </div>
                <div className="text-[13px] font-bold text-[var(--text-primary,#ffffff)]">{m.value}</div>
                <MetricStatus status={m.status} />
              </div>
            ))}
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                {["REF","DESCRIPTION","AMT","STATUS"].map((h) => (
                  <th key={h} className="font-mono text-[8px] text-[var(--text-muted,#64748b)] uppercase tracking-wide pb-1.5 border-b border-[var(--border-subtle,rgba(255,255,255,0.06))]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border-subtle,rgba(255,255,255,0.04))]">
                  <td className="py-1.5 font-mono text-[10px] text-[var(--text-primary,#ffffff)] pr-2">{r.id}</td>
                  <td className="py-1.5 text-[11px] text-[var(--text-secondary,#cbd5e1)] pr-2 max-w-[90px]">
                    <span className="block truncate">{r.description}</span>
                    <span className="text-[9px] text-[var(--text-muted,#64748b)]">{r.party}</span>
                  </td>
                  <td className="py-1.5 text-[11px] text-[var(--text-secondary,#cbd5e1)] pr-2 whitespace-nowrap">
                    {r.amount}
                  </td>
                  <td className="py-1.5">
                    <RowBadge badge={r.badge} badgeVariant={r.badgeVariant} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-center py-2 font-mono text-[9px] text-[var(--text-muted,#64748b)] border-t border-[var(--border-subtle,rgba(255,255,255,0.05))]">
        Illustrative sample data — not a live customer workspace
      </div>
    </div>
  );
}

// ─── PAGE COMPONENT ───────────────────────────────────────────────────────────

export default function RootLandingPage() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>("wholesale_distribution");
  const activeProfile = getIndustryProfile(selectedId);
  const ActiveIcon = ICON_MAP[activeProfile.icon_name] || Building2;

  // ─── SMART AUTHENTICATION ROUTE GUARD ─────────────────────────────────────
  // If an authenticated user with an active workspace visits '/', automatically
  // redirect them to /dashboard (preventing accidental landing visits while logged in).
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem("tw_access_token") || localStorage.getItem("token");
      const savedLock = localStorage.getItem("tw_workspace_lock_v2") || localStorage.getItem("tradewolf_session");
      if (savedToken && savedLock) {
        const parsed = JSON.parse(savedLock);
        if (parsed?.org_id) {
          router.replace("/dashboard");
        }
      }
    } catch {}
  }, [router]);

  // Handler to stage chosen industry before redirecting to onboarding (works without sign-in)
  const handleStageOnboarding = (industryId: string) => {
    try {
      localStorage.setItem("tw_staged_industry", industryId);
      // Pre-seed staged stack configuration for guest workflow
      const guestConfig = {
        industry_id: industryId,
        staged_at: new Date().toISOString(),
      };
      localStorage.setItem("tw_guest_onboarding_stage", JSON.stringify(guestConfig));
    } catch {}
    router.push(`/onboarding?industry=${encodeURIComponent(industryId)}`);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary,#0b0f17)] text-[var(--text-primary,#f1f5f9)] overflow-x-hidden transition-colors duration-200">

      {/* ═══════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════ */}
      <section className="relative isolate min-h-screen flex items-center pt-24 pb-20 px-4 sm:px-6 overflow-hidden">
        <div
          className="absolute inset-0 -z-10 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 72% 55% at 62% 42%, rgba(37,99,235,0.08) 0%, transparent 65%)",
          }}
        />

        <div className="max-w-[1200px] mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.18fr] gap-16 xl:gap-20 items-center">

            {/* Copy */}
            <motion.div variants={STAGGER} initial="hidden" animate="visible">
              <motion.div
                variants={FADE_UP}
                className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-sky-400 uppercase mb-5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                {t("Business Operating System", "বিজনেস অপারেটিং সিস্টেম")}
              </motion.div>

              <motion.h1
                variants={FADE_UP}
                className="text-[clamp(2.4rem,5vw,3.9rem)] font-black tracking-[-0.04em] leading-[1.08] text-[var(--text-primary,#ffffff)] mb-5"
              >
                {t("Your entire business.", "আপনার পুরো ব্যবসা।")}
                <br />
                {t("Working as one.", "একসাথে পরিচালিত।")}
              </motion.h1>

              <motion.p
                variants={FADE_UP}
                className="text-[1rem] text-[var(--text-secondary,#94a3b8)] leading-[1.72] max-w-[430px] mb-9"
              >
                {t(
                  "Bring sales, inventory, purchasing, finance, and team workflows into one platform that adapts to how your business actually runs.",
                  "বিক্রয়, স্টক, ক্রয়, হিসাব এবং দলের কাজ — সব একটি প্ল্যাটফর্মে, যা আপনার ব্যবসার ধরন অনুযায়ী মানিয়ে নেয়।"
                )}
              </motion.p>

              <motion.div variants={FADE_UP} className="flex flex-wrap gap-3 mb-8">
                <Button
                  size="lg"
                  variant="accent"
                  onClick={() => handleStageOnboarding(selectedId)}
                  rightIcon={<ArrowRight className="w-4 h-4 ml-1" />}
                >
                  {t("Build your workspace", "ওয়ার্কস্পেস তৈরি করুন")}
                </Button>
                <Link href="/pricing">
                  <Button size="lg" variant="outline">
                    {t("View pricing", "মূল্য দেখুন")}
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="ghost">
                    {t("Sign in", "লগইন করুন")}
                  </Button>
                </Link>
              </motion.div>

              <motion.p
                variants={FADE_UP}
                className="font-mono text-[11px] text-[var(--text-muted,#64748b)]"
              >
                {t(
                  "No setup fee · Choose only the modules you need · English + Bengali",
                  "কোনো সেটআপ ফি নেই · শুধু প্রয়োজনীয় মডিউল · ইংরেজি + বাংলা"
                )}
              </motion.p>
            </motion.div>

            {/* Product preview */}
            <motion.div
              variants={FADE_UP}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.32 }}
              className="hidden lg:block"
            >
              <ProductPreview industryId={selectedId} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          TRUST STRIP
      ═══════════════════════════════════════════════════════ */}
      <div className="border-y border-[var(--border-subtle,rgba(255,255,255,0.08))] bg-[var(--bg-secondary,#111827)] transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-wrap">
            {[
              { icon: "🏪", t1En: "10 Industry Profiles",      t1Bn: "১০টি শিল্প প্রোফাইল",          t2En: "Adapted workflows per business type",   t2Bn: "প্রতিটি শিল্পের উপযোগী কর্মপ্রবাহ" },
              { icon: "🧩", t1En: "Modular Architecture",       t1Bn: "মডুলার আর্কিটেকচার",            t2En: "Pay only for what your business uses",   t2Bn: "শুধু প্রয়োজনীয়টুকুর জন্য মূল্য"    },
              { icon: "🔐", t1En: "Role-Based Access Control",  t1Bn: "ভূমিকা-ভিত্তিক প্রবেশাধিকার",  t2En: "Every action scoped, logged, auditable", t2Bn: "প্রতিটি কার্যক্রম নিয়ন্ত্রিত ও লগকৃত"},
              { icon: "🇧🇩", t1En: "English + Bengali Interface",t1Bn: "ইংরেজি + বাংলা ইন্টারফেস",     t2En: "Full bilingual — switch at any time",   t2Bn: "যেকোনো সময় ভাষা পরিবর্তন করুন"      },
            ].map((item) => (
              <div
                key={item.t1En}
                className="flex-1 min-w-[200px] flex items-center gap-3 px-6 py-5 border-r border-[var(--border-subtle,rgba(255,255,255,0.08))] last:border-r-0"
              >
                <span className="text-[1.1rem]">{item.icon}</span>
                <div>
                  <span className="text-[13px] font-semibold text-[var(--text-primary,#ffffff)] block">
                    {t(item.t1En, item.t1Bn)}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted,#64748b)] block mt-0.5">
                    {t(item.t2En, item.t2Bn)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          PROBLEM NARRATIVE
      ═══════════════════════════════════════════════════════ */}
      <RevealSection>
        <section id="platform" className="py-24 bg-[var(--bg-secondary,#111827)] border-b border-[var(--border-subtle,rgba(255,255,255,0.08))] transition-colors duration-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-widest uppercase text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-2.5 py-1 mb-4">
                  The problem
                </div>
                <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-black tracking-tight text-[var(--text-primary,#ffffff)] mb-4 leading-[1.1]">
                  {t(
                    "Most businesses run on fragmented, disconnected tools.",
                    "বেশিরভাগ ব্যবসা বিচ্ছিন্ন টুলে চলে।"
                  )}
                </h2>
                <p className="text-[0.95rem] text-[var(--text-secondary,#94a3b8)] leading-[1.72] max-w-[420px] mb-8">
                  {t(
                    "Orders arrive in WhatsApp. Stock lives in Excel. Accounts are kept in Tally or a notebook. Nothing connects. The owner never gets the full picture.",
                    "অর্ডার আসে WhatsApp-এ। স্টক থাকে Excel-এ। হিসাব থাকে Tally বা খাতায়। কিছুই সংযুক্ত নয়। মালিক কখনো পূর্ণ চিত্র দেখতে পান না।"
                  )}
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { icon: "💬", label: t("WhatsApp Orders", "WhatsApp অর্ডার") },
                    { icon: "📊", label: t("Excel Inventory",  "Excel স্টক")     },
                    { icon: "📒", label: t("Paper Ledger",     "কাগজের খাতা")    },
                    { icon: "🏦", label: t("Bank SMS Alerts",  "ব্যাংক SMS")      },
                  ].map((item, i) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2.5 bg-[var(--bg-card,#161f30)] border border-red-500/15 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--text-secondary,#cbd5e1)]"
                      style={{ transform: `rotate(${i % 2 === 0 ? -1.5 : 1.5}deg)` }}
                    >
                      <span>{item.icon}</span>
                      {item.label}
                    </div>
                  ))}
                  <div
                    className="col-span-2 flex items-center justify-center gap-2.5 bg-[var(--bg-card,#161f30)] border border-red-500/15 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[var(--text-secondary,#cbd5e1)]"
                    style={{ transform: "rotate(-0.5deg)" }}
                  >
                    <span>📱</span>
                    {t("Separate Stock App", "আলাদা স্টক অ্যাপ")}
                  </div>
                </div>
                <p className="font-mono text-[10px] text-red-400 text-center mt-3 tracking-wider">
                  {t("Disconnected · Error-prone · No single view", "বিচ্ছিন্ন · ভুলপ্রবণ · কোনো একীভূত দৃষ্টিভঙ্গি নেই")}
                </p>
              </div>

              {/* Unified workspace */}
              <div>
                <p className="font-mono text-[10px] text-[var(--text-muted,#64748b)] tracking-widest uppercase mb-3 text-right">
                  {t("With Trade Wolf OS", "Trade Wolf OS-এর সাথে")}
                </p>
                <div className="bg-[var(--bg-card,#161f30)] border border-blue-500/20 rounded-xl overflow-hidden shadow-[0_20px_48px_rgba(0,0,0,0.35)]">
                  <div className="flex items-center gap-2.5 px-4 py-3 border-b border-blue-500/15 bg-blue-600/8">
                    <div className="w-5 h-5 rounded bg-blue-600 flex items-center justify-center font-mono text-[9px] font-bold text-white">W</div>
                    <span className="font-bold text-[13px] text-[var(--text-primary,#ffffff)]">
                      {t("One Workspace. Every Function.", "একটি ওয়ার্কস্পেস। সকল কার্যক্রম।")}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle,rgba(255,255,255,0.06))]">
                    {[
                      { icon: "🛒", en: "Sales",      bn: "বিক্রয়"   },
                      { icon: "📦", en: "Inventory",  bn: "স্টক"     },
                      { icon: "💰", en: "Finance",    bn: "হিসাব"    },
                      { icon: "🛍", en: "Purchasing", bn: "ক্রয়"     },
                      { icon: "👥", en: "Team",       bn: "দল"       },
                      { icon: "📊", en: "Reports",    bn: "রিপোর্ট" },
                    ].map((m) => (
                      <div key={m.en} className="py-3.5 px-2 text-center border-b border-[var(--border-subtle,rgba(255,255,255,0.06))]">
                        <span className="text-[1rem] block mb-1">{m.icon}</span>
                        <span className="text-[11px] font-semibold text-[var(--text-primary,#ffffff)] block">{t(m.en, m.bn)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-3 bg-blue-600/5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] font-semibold text-[var(--text-primary,#ffffff)]">
                        {t("Everything connected. One view.", "সবকিছু সংযুক্ত। এক দৃষ্টিভঙ্গি।")}
                      </span>
                      <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
                    </div>
                    <div className="flex gap-4">
                      {["✓ Sync","✓ Roles","✓ Audit"].map((c) => (
                        <span key={c} className="font-mono text-[10px] text-emerald-400">{c}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ═══════════════════════════════════════════════════════
          INDUSTRY EXPLORER
      ═══════════════════════════════════════════════════════ */}
      <RevealSection>
        <section id="industries" className="py-24 px-4 sm:px-6 max-w-[1200px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-widest uppercase text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-2.5 py-1">
                <Building2 className="w-3 h-3" />
                {t("10 Specialisations", "১০টি বিশেষায়িত বিজনেস প্রোফাইল")}
              </div>
              <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-black tracking-tight text-[var(--text-primary,#ffffff)] leading-[1.1]">
                {t(
                  "The platform adapts to your business — not the other way around.",
                  "প্ল্যাটফর্ম আপনার ব্যবসার সাথে মানিয়ে নেয়।"
                )}
              </h2>
            </div>
            <p className="text-[12px] text-[var(--text-muted,#64748b)] max-w-[180px] sm:text-right hidden sm:block">
              {t("Select an industry to see adapted workflows.", "একটি শিল্প বেছে নিন।")}
            </p>
          </div>

          {/* Industry pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-2">
            {Object.values(INDUSTRY_REGISTRY).map((ind: IndustryProfile) => {
              const active = selectedId === ind.id;
              const PillIcon = ICON_MAP[ind.icon_name] || Building2;
              return (
                <button
                  key={ind.id}
                  onClick={() => setSelectedId(ind.id)}
                  className={[
                    "flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-[12px] font-medium transition-all duration-150",
                    active
                      ? "border-blue-500 text-white font-semibold"
                      : "bg-[var(--bg-card,#161f30)] border-[var(--border-subtle,rgba(255,255,255,0.08))] text-[var(--text-secondary,#94a3b8)] hover:border-blue-500/30 hover:text-[var(--text-primary,#ffffff)]",
                  ].join(" ")}
                  style={
                    active
                      ? {
                          background: "linear-gradient(135deg,#2563EB,#1D4ED8)",
                          boxShadow: "0 0 22px rgba(37,99,235,0.4),inset 0 1px 0 rgba(255,255,255,0.15)",
                          color: "#fff",
                        }
                      : undefined
                  }
                >
                  <PillIcon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? "text-white" : "text-blue-500"}`} />
                  <span className="truncate">{t(ind.name_en, ind.name_bn)}</span>
                </button>
              );
            })}
          </div>

          {/* Active profile card */}
          <div
            className="rounded-xl border bg-[var(--bg-elevated,#1e293b)] overflow-hidden transition-colors duration-200"
            style={{
              borderColor: "rgba(37,99,235,0.22)",
              boxShadow: "0 0 0 1px rgba(37,99,235,0.04), 0 32px 64px rgba(0,0,0,0.45)",
            }}
          >
            <div className="h-[2px] bg-gradient-to-r from-transparent via-blue-500/45 to-transparent" />
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle,rgba(255,255,255,0.06))]">

              {/* Profile identity */}
              <div className="p-6 md:p-7 space-y-4">
                <div className="flex items-start gap-3">
                  <div
                    className="p-2.5 rounded-xl border flex-shrink-0"
                    style={{ background: "rgba(37,99,235,0.1)", borderColor: "rgba(37,99,235,0.22)" }}
                  >
                    <ActiveIcon className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-[var(--text-primary,#ffffff)] leading-snug">
                      {t(activeProfile.name_en, activeProfile.name_bn)}
                    </h3>
                    <span className="font-mono text-[9px] text-blue-400/80 tracking-widest block mt-0.5">
                      {activeProfile.wave}
                    </span>
                  </div>
                </div>
                <p className="text-[12px] text-[var(--text-secondary,#94a3b8)] leading-relaxed border-l-2 border-blue-500/25 pl-3">
                  {lang === "BN" ? activeProfile.tagline_bn : activeProfile.tagline_en}
                </p>
                <div className="space-y-1.5">
                  <p className="font-mono text-[9px] text-emerald-400/80 tracking-widest uppercase">
                    Active Workflows ({activeProfile.workflows.length})
                  </p>
                  <ul className="space-y-1.5">
                    {activeProfile.workflows.map((wf) => (
                      <li key={wf.id} className="flex items-center gap-2 text-[12px] text-[var(--text-secondary,#cbd5e1)]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/70 flex-shrink-0" />
                        {t(wf.name_en, wf.name_bn)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Adapted terminology */}
              <div className="p-6 md:p-7">
                <p className="font-mono text-[9px] text-[var(--text-muted,#64748b)] tracking-widest uppercase mb-4">
                  Adapted Terminology
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { lbl: "SALES / ORDERS", en: activeProfile.terminology_en.orders,    bn: activeProfile.terminology_bn.orders    },
                    { lbl: "CUSTOMERS",       en: activeProfile.terminology_en.customers, bn: activeProfile.terminology_bn.customers },
                    { lbl: "INVENTORY",       en: activeProfile.terminology_en.inventory, bn: activeProfile.terminology_bn.inventory },
                    { lbl: "SUPPLIERS",       en: activeProfile.terminology_en.suppliers, bn: activeProfile.terminology_bn.suppliers },
                  ].map((term) => (
                    <div
                      key={term.lbl}
                      className="bg-[var(--bg-card,#161f30)] border border-[var(--border-subtle,rgba(255,255,255,0.06))] rounded-lg p-2.5 hover:border-blue-500/20 transition-colors"
                    >
                      <span className="font-mono text-[8px] text-[var(--text-muted,#64748b)] uppercase tracking-wide block mb-1.5">
                        {term.lbl}
                      </span>
                      <span className="text-[12px] font-semibold text-[var(--text-primary,#ffffff)] leading-tight block">
                        {t(term.en, term.bn)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Module stack + CTA */}
              <div className="p-6 md:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="font-mono text-[9px] text-[var(--text-muted,#64748b)] tracking-widest uppercase">
                    Bundled Modules
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProfile.default_modules.map((m) => (
                      <span
                        key={m}
                        className="font-mono text-[10px] px-2 py-1 rounded-md text-blue-300"
                        style={{
                          background: "rgba(37,99,235,0.08)",
                          border: "1px solid rgba(37,99,235,0.2)",
                        }}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Button
                    variant="accent"
                    size="md"
                    className="w-full"
                    onClick={() => handleStageOnboarding(selectedId)}
                  >
                    {t("Configure This Profile →", "এই প্রোফাইল নিয়ে শুরু করুন →")}
                  </Button>
                  <p className="font-mono text-[10px] text-[var(--text-muted,#64748b)] text-center">
                    {t("Setup in under 5 minutes", "সেটআপ ৫ মিনিটেরও কম সময়ে")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ═══════════════════════════════════════════════════════
          CAPABILITIES
      ═══════════════════════════════════════════════════════ */}
      <RevealSection>
        <section id="capabilities" className="py-24 bg-[var(--bg-secondary,#111827)] border-y border-[var(--border-subtle,rgba(255,255,255,0.08))] transition-colors duration-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-widest uppercase text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-2.5 py-1 mb-4">
              <Zap className="w-3 h-3" />
              {t("What you can do", "আপনি যা করতে পারবেন")}
            </div>
            <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-black tracking-tight text-[var(--text-primary,#ffffff)] mb-10 leading-[1.1]">
              {t("Built around the work you actually do.", "আপনার আসল কাজ ঘিরেই তৈরি।")}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-[3px] bg-[var(--border-subtle,rgba(255,255,255,0.08))] border border-[var(--border-subtle,rgba(255,255,255,0.08))] rounded-xl overflow-hidden">
              {CAPABILITIES.map((cap) => {
                const CapIcon = cap.icon;
                return (
                  <div
                    key={cap.titleEn}
                    className="group relative bg-[var(--bg-secondary,#111827)] p-7 overflow-hidden transition-colors duration-200 hover:bg-[var(--bg-card,#161f30)]"
                  >
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-blue-600 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-card,#161f30)] border border-[var(--border-subtle,rgba(255,255,255,0.08))] flex items-center justify-center mb-4">
                      <CapIcon className="w-5 h-5 text-blue-400" />
                    </div>
                    <h3 className="text-[15px] font-bold text-[var(--text-primary,#ffffff)] mb-2 tracking-[-0.01em]">
                      {t(cap.titleEn, cap.titleBn)}
                    </h3>
                    <p className="text-[13px] text-[var(--text-secondary,#94a3b8)] leading-[1.65]">
                      {t(cap.descEn, cap.descBn)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ═══════════════════════════════════════════════════════
          SECURITY
      ═══════════════════════════════════════════════════════ */}
      <RevealSection>
        <section id="security" className="py-24 px-4 sm:px-6">
          <div className="max-w-[1200px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-widest uppercase text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded px-2.5 py-1 mb-4">
                  <Lock className="w-3 h-3" />
                  {t("Data and access control", "ডেটা ও প্রবেশাধিকার নিয়ন্ত্রণ")}
                </div>
                <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-black tracking-tight text-[var(--text-primary,#ffffff)] mb-4 leading-[1.1]">
                  {t("Your data stays under your control.", "আপনার ডেটা আপনার নিয়ন্ত্রণে থাকে।")}
                </h2>
                <p className="text-[0.95rem] text-[var(--text-secondary,#94a3b8)] leading-[1.72] max-w-[380px] mb-6">
                  {t(
                    "Trade Wolf OS is designed with clear organisational boundaries, defined access roles, and auditable actions — so you always know who can see what, and what was done.",
                    "Trade Wolf OS সংগঠনের সীমানা, নির্ধারিত প্রবেশাধিকার এবং নিরীক্ষাযোগ্য কার্যক্রম দিয়ে তৈরি।"
                  )}
                </p>
                <div className="mt-6 px-4 py-3 bg-amber-500/5 border border-amber-500/15 rounded-lg text-[12px] text-[var(--text-secondary,#cbd5e1)]">
                  ⓘ{" "}
                  {t(
                    "Claims on this page reflect the implemented system architecture. Security capabilities are documented in the platform's privacy and security policy.",
                    "এই পৃষ্ঠার দাবিগুলো বাস্তবায়িত সিস্টেম আর্কিটেকচার প্রতিফলিত করে। নিরাপত্তা সক্ষমতা প্ল্যাটফর্মের গোপনীয়তা ও নিরাপত্তা নীতিতে নথিভুক্ত।"
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3.5">
                {SECURITY_ITEMS.map((item) => (
                  <div
                    key={item.titleEn}
                    className="flex gap-3.5 p-4 bg-[var(--bg-card,#161f30)] border border-[var(--border-subtle,rgba(255,255,255,0.08))] rounded-xl hover:border-blue-500/25 transition-colors"
                  >
                    <div
                      className={`w-[34px] h-[34px] rounded-lg flex items-center justify-center text-[15px] flex-shrink-0 ${
                        item.variant === "blue"
                          ? "bg-blue-600/12 text-blue-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-[var(--text-primary,#ffffff)] mb-1">
                        {t(item.titleEn, item.titleBn)}
                      </div>
                      <p className="text-[12px] text-[var(--text-secondary,#94a3b8)] leading-[1.55]">
                        {t(item.descEn, item.descBn)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ═══════════════════════════════════════════════════════
          CLOSING CTA
      ═══════════════════════════════════════════════════════ */}
      <RevealSection>
        <section id="pricing" className="py-24 px-4 sm:px-6 pb-28">
          <div className="max-w-[1200px] mx-auto">
            <div
              className="relative rounded-2xl border overflow-hidden px-8 py-16 md:px-16 md:py-20 text-center bg-[var(--bg-card,#161f30)] transition-colors duration-200"
              style={{
                borderColor: "rgba(37,99,235,0.25)",
                boxShadow: "0 0 80px rgba(37,99,235,0.08)",
              }}
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(ellipse 65% 45% at 50% -5%,rgba(37,99,235,0.12) 0%,transparent 70%)",
                }}
              />
              <div className="relative max-w-[520px] mx-auto space-y-5">
                <p className="font-mono text-[11px] text-blue-400 tracking-widest uppercase">
                  wolf@workspace:~$ configure --industry {selectedId}
                </p>
                <h2 className="text-[clamp(1.9rem,3.8vw,2.9rem)] font-black tracking-tight text-[var(--text-primary,#ffffff)] leading-[1.12]">
                  {t(
                    "Configure a workspace that fits your business.",
                    "আপনার ব্যবসার উপযোগী ওয়ার্কস্পেস তৈরি করুন।"
                  )}
                </h2>
                <p className="text-[14px] text-[var(--text-secondary,#94a3b8)]">
                  {t(
                    "Choose your industry profile, select the modules you need, and start from there. Pricing is modular — you decide the scope.",
                    "আপনার শিল্প প্রোফাইল বেছে নিন, প্রয়োজনীয় মডিউল নির্বাচন করুন। মূল্য নির্ভর করে আপনার পছন্দের উপর।"
                  )}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button
                    size="lg"
                    variant="accent"
                    onClick={() => handleStageOnboarding(selectedId)}
                    rightIcon={<ArrowRight className="w-4 h-4 ml-1" />}
                  >
                    {t("Build your workspace", "ওয়ার্কস্পেস তৈরি করুন")}
                  </Button>
                  <Link href="/pricing">
                    <Button size="lg" variant="outline">
                      {t("View pricing", "মূল্য দেখুন")}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ═══════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════ */}
      <footer className="border-t border-[var(--border-subtle,rgba(255,255,255,0.08))] bg-[var(--bg-secondary,#111827)] px-4 sm:px-6 pt-12 pb-8 transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-10">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 font-bold text-[15px] text-[var(--text-primary,#ffffff)] mb-3">
                <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center font-mono text-[10px] font-bold text-white">
                  W
                </div>
                Trade Wolf OS
              </div>
              <p className="text-[12px] text-[var(--text-secondary,#94a3b8)] leading-[1.6] max-w-[200px]">
                {t(
                  "A modular business operating system for industrial and commercial businesses.",
                  "শিল্প ও বাণিজ্যিক ব্যবসার জন্য একটি মডুলার বিজনেস অপারেটিং সিস্টেম।"
                )}
              </p>
              <p className="font-mono text-[9px] text-[var(--text-muted,#64748b)] mt-3">
                Powered by AEGIS-X-SENTINEL · v2.4.0
              </p>
            </div>

            {[
              {
                heading: t("Platform", "প্ল্যাটফর্ম"),
                links: ["Sales & Orders","Inventory","Finance & Ledger","Purchasing","Team & Roles","Wolf Pack"],
              },
              {
                heading: t("Industries", "শিল্প"),
                links: ["Wholesale","Retail","Restaurant","Manufacturing","Import-Export","All Industries →"],
              },
              {
                heading: t("Company", "কোম্পানি"),
                links: ["Pricing","Sign in","Get started","Privacy policy","Security"],
              },
            ].map((col) => (
              <div key={col.heading}>
                <h4 className="text-[12px] font-bold text-[var(--text-primary,#ffffff)] mb-3">{col.heading}</h4>
                <ul className="space-y-2">
                  {col.links.map((link) => (
                    <li key={link}>
                      <Link
                        href={link === "Pricing" ? "/pricing" : link === "Sign in" ? "/login" : link === "Get started" ? "/onboarding" : "#"}
                        className="text-[12px] text-[var(--text-muted,#64748b)] hover:text-[var(--text-primary,#ffffff)] transition-colors"
                      >
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-[var(--border-subtle,rgba(255,255,255,0.05))]">
            <span className="font-mono text-[11px] text-[var(--text-muted,#64748b)]">
              {t("© 2026 Trade Wolf OS. All rights reserved.", "© ২০২৬ Trade Wolf OS. সর্বস্বত্ব সংরক্ষিত।")}
            </span>
            <span className="font-mono text-[11px] text-slate-700">
              {t("Built for Bangladesh. Ready for scale.", "বাংলাদেশের জন্য তৈরি। বৃদ্ধির জন্য প্রস্তুত।")}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
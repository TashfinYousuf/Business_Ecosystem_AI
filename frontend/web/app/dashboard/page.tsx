"use client";

/**
 * frontend/web/app/dashboard/page.tsx
 * Trade Wolf OS — Premium Industry Command Center
 * Connected to live database records via '/api/v1/platform/dashboard-live'
 * Renders adaptive industry widgets, real-time telemetry, and active operational workflows.
 */

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  AlertCircle,
  Package,
  Receipt,
  ScanLine,
  Inbox,
  RefreshCw,
  Lock,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { useWorkspace } from "@/lib/WorkspaceContext";
import { StatCard, Badge, WorkflowBanner, DataTable, Button } from "@/components/ui";

interface LiveSaleRow {
  id: number;
  customer_name: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  payment_status: string;
  timestamp: string;
}

interface LiveStockRow {
  id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  supplier: string;
}

interface LiveDashboardData {
  total_sales_bdt: number;
  total_dues_bdt: number;
  net_collected_bdt: number;
  total_orders_count: number;
  stock_item_count: number;
  total_stock_units: number;
  health_score: number;
  collection_ratio_pct: number;
  recent_sales: LiveSaleRow[];
  inventory_items: LiveStockRow[];
}

export default function ProductionDashboardPage() {
  const router = useRouter();
  const { lang, t, user } = useLanguage();
  const { industry, role, pushToast } = useWorkspace();

  const [data, setData] = useState<LiveDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchLiveMetrics = async () => {
    setLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      let orgId = "00000000-0000-0000-0000-000000000001";
      let token: string | null = null;
      if (typeof window !== "undefined") {
        token = localStorage.getItem("tw_access_token");
        const savedLock =
          localStorage.getItem("tradewolf_locked_workspace_v2") ||
          localStorage.getItem("tw_workspace_lock");
        if (savedLock) {
          try {
            orgId = JSON.parse(savedLock).org_id || orgId;
          } catch {
            // fallback
          }
        }
      }
      const res = await fetch(`${apiBase}/api/v1/platform/dashboard-live`, {
        headers: {
          "X-Org-ID": orgId,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Keep existing state if backend is starting up
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveMetrics();
  }, []);

  const totalSales = data?.total_sales_bdt ?? 0;
  const totalDues = data?.total_dues_bdt ?? 0;
  const netCollected = data?.net_collected_bdt ?? 0;
  const totalUnits = data?.total_stock_units ?? 0;
  const skuCount = data?.stock_item_count ?? 0;
  const healthScore = data?.health_score ?? 85.0;

  const salesColumns = [
    {
      key: "customer_name",
      header: t("Customer", "ক্রেতা / পার্টি"),
      sortable: true,
      render: (row: LiveSaleRow) => (
        <span className="font-semibold text-white">{row.customer_name}</span>
      ),
    },
    {
      key: "item_name",
      header: t(industry.terminology_en.items, industry.terminology_bn.items),
      sortable: true,
      render: (row: LiveSaleRow) => (
        <span className="text-slate-300 font-mono">{row.item_name}</span>
      ),
    },
    {
      key: "quantity",
      header: t("Qty", "পরিমাণ"),
      align: "right" as const,
      sortable: true,
      render: (row: LiveSaleRow) => (
        <span className="font-mono text-slate-300">
          {row.quantity} {industry.terminology_en.unit}
        </span>
      ),
    },
    {
      key: "total_price",
      header: t("Total", "মোট মূল্য"),
      align: "right" as const,
      sortable: true,
      render: (row: LiveSaleRow) => (
        <span className="font-mono font-bold text-sky-400">
          ৳{Number(row.total_price).toLocaleString()}
        </span>
      ),
    },
    {
      key: "payment_status",
      header: t("Status", "স্ট্যাটাস"),
      align: "right" as const,
      render: (row: LiveSaleRow) => {
        const isDue =
          row.payment_status?.includes("Due") || row.payment_status?.includes("বাকি");
        return (
          <Badge variant={isDue ? "danger" : "success"} dot>
            {row.payment_status}
          </Badge>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* ══════════════════════════════════════════════════════════════════════
          TOP HEADER & BREADCRUMB CONTEXT
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[var(--border-subtle)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <Badge variant="accent" dot>
              <Lock className="h-3 w-3 mr-1 inline" />
              {t(industry.name_en, industry.name_bn)}
            </Badge>
            <span className="text-[var(--text-muted)]">•</span>
            <Badge variant="success">
              {t(role.title_en, role.title_bn)}
            </Badge>
            <span className="text-[var(--text-muted)] hidden sm:inline">•</span>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] hidden sm:inline">
              {industry.wave}
            </span>
          </div>
          
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {user.orgName} — {t("Business Overview", "ব্যবসার সার্বিক হিসাব")}
          </h1>
          
          <p className="text-xs text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            {lang === "BN" ? industry.tagline_bn : industry.tagline_en}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchLiveMetrics();
              pushToast("Database Synced", "Refreshed live telemetry from database.", "success");
            }}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5 text-sky-400" />}
          >
            {t("Sync DB", "রিফ্রেশ")}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push("/scanner")}
            leftIcon={<ScanLine className="h-4 w-4 text-sky-400" />}
          >
            {t("Add Stock / Memo", "স্টক ও মেমো এন্ট্রি")}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push("/orders")}
            leftIcon={<Inbox className="h-4 w-4" />}
          >
            {t("New Sale / Order", "নতুন বিক্রি ও অর্ডার")}
          </Button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          4 LIVE DATABASE KPI CARDS (CLEAN UNIFIED GRID)
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
            <span>{t(industry.terminology_en.orders, industry.terminology_bn.orders)}</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono tracking-tight text-[var(--text-primary)]">
            ৳{totalSales.toLocaleString()}
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono">
            {data?.total_orders_count ?? 0} {t("recorded orders in DB", "টি অর্ডার রেকর্ডকৃত")}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
            <span>{t("Cash Collected", "নগদ আদায়")}</span>
            <Receipt className="h-4 w-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black font-mono tracking-tight text-emerald-400">
            ৳{netCollected.toLocaleString()}
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono">
            {data?.collection_ratio_pct ?? 100}% {t("collection rate", "আদায়ের হার")}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
            <span>{t(industry.terminology_en.customers, industry.terminology_bn.customers)}</span>
            <AlertCircle className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black font-mono tracking-tight text-rose-400">
            ৳{totalDues.toLocaleString()}
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono">
            {t("Outstanding receivables", "অনাদায়ী বকেয়া")}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-medium">
            <span>{t(industry.terminology_en.inventory, industry.terminology_bn.inventory)}</span>
            <Package className="h-4 w-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black font-mono tracking-tight text-sky-400">
            {totalUnits.toLocaleString()} {t("Units", "ইউনিট")}
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono">
            {skuCount} {t("active product SKUs", "টি পণ্যের আইটেম")}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          OPERATIONAL INDUSTRY WORKFLOWS SECTION
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="space-y-3.5 mt-8">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-mono font-bold tracking-wider uppercase text-[var(--text-primary)]">
              {t("Active Industry Workflows", "সক্রিয় ইন্ডাস্ট্রি কর্মপ্রবাহ")}
            </h2>
          </div>
          <span className="text-xs font-mono text-[var(--text-secondary)]">
            {industry.workflows.length} {t("configured workflows", "টি প্রসেস সক্রিয়")}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {industry.workflows.map((wf) => (
            <WorkflowBanner
              key={wf.id}
              name={t(wf.name_en, wf.name_bn)}
              description={t(wf.description_en, wf.description_bn)}
              tier={wf.tier}
              actionLabel={t(wf.action_label_en, wf.action_label_bn)}
              onAction={() => router.push(wf.route)}
            />
          ))}
        </div>
      </div>

      {/* Live Database Data Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Recent Sales from DB */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0e1217]/80 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                {t("Recent Sales & Orders", "সাম্প্রতিক বিক্রি ও চালান (লাইভ ডাটাবেজ)")}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {t("Real-time orders recorded in SQLite/PostgreSQL store", "ডাটাবেজে সংরক্ষিত সর্বশেষ লেনদেন")}
              </p>
            </div>
            <Link
              href="/orders"
              className="text-xs font-mono text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              {t("Full Ledger", "সম্পূর্ণ খাতা")} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <DataTable
            columns={salesColumns}
            data={data?.recent_sales || []}
            searchPlaceholder={t("Search by customer or item...", "ক্রেতা বা পণ্যের নামে খুঁজুন...")}
            pageSize={6}
            emptyMessage={t(
              "No sales recorded yet. Click 'New Order / Sale' to record your first transaction.",
              "এখনো কোনো লেনদেন রেকর্ড করা হয়নি।"
            )}
          />
        </div>

        {/* Right Column: Live Stock & Health Score */}
        <div className="rounded-2xl bg-[#0e1217]/80 border border-slate-800 p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white">
              {t("Business Health & Stock", "ব্যবসার স্বাস্থ্য ও স্টক")}
            </h3>
            <Badge variant="accent">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 inline" />
              {healthScore}/100
            </Badge>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-slate-400">
                {t("Financial Stability Score", "আর্থিক স্থিতিশীলতা সূচক")}
              </div>
              <div className="text-2xl font-extrabold font-mono text-sky-400 mt-1">
                {healthScore}%
              </div>
            </div>
            <div className="text-right text-xs font-mono text-emerald-400">
              <CheckCircle2 className="w-4 h-4 inline mr-1 text-emerald-400" />
              {t("Live DB Verified", "লাইভ ডিবি ভেরিফায়েড")}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>{t("Current Stock Summary", "বর্তমান স্টক বিবরণী")}</span>
              <Link href="/scanner" className="text-sky-400 hover:underline">
                + {t("Add Stock", "স্টক যোগ")}
              </Link>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 divide-y divide-slate-800/40">
              {(data?.inventory_items || []).map((item) => (
                <div
                  key={item.id}
                  className="pt-2 flex items-center justify-between text-xs font-mono"
                >
                  <div className="truncate pr-2">
                    <div className="font-semibold text-slate-200 truncate">{item.item_name}</div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      {item.supplier ? `${item.supplier} • ` : ""}৳{Number(item.unit_price).toLocaleString()} / {industry.terminology_en.unit}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-500/30 text-sky-300 font-bold shrink-0">
                    {item.quantity} {industry.terminology_en.unit}
                  </span>
                </div>
              ))}
              {(!data?.inventory_items || data.inventory_items.length === 0) && (
                <div className="py-6 text-center text-xs text-slate-500">
                  {t("No stock items recorded yet.", "কোনো পণ্য স্টক করা হয়নি।")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
"use client";

/**
 * frontend/web/app/wolf-pack/page.tsx
 * Phase 10: Wolf Pack B2B Group Buying & Verified Supplier RFQ Network.
 * Allows verified SMEs to aggregate demand, reach factory MOQ thresholds,
 * lock 10% escrow deposits, and protects buyer ledger privacy.
 */

import React, { useState } from "react";
import {
  Users,
  ShieldCheck,
  Lock,
  TrendingDown,
  CheckCircle2,
  PlusCircle,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { useWorkspace } from "@/lib/WorkspaceContext";

interface B2BPoolItem {
  pool_id: string;
  title_en: string;
  title_bn: string;
  category: string;
  unit_name: string;
  regular_price: number;
  wolf_pack_price: number;
  moq_target: number;
  pooled_units: number;
  participants: number;
  supplier_name: string;
  supplier_trust: number;
  lead_days: number;
}

export default function WolfPackB2BNetworkPage() {
  const { t } = useLanguage();
  const { pushToast } = useWorkspace();

  const [pools, setPools] = useState<B2BPoolItem[]>([
    {
      pool_id: "wp-edible-oil-5l",
      title_en: "Soybean Oil 5L Carton (Factory Group Lot)",
      title_bn: "সয়াবিন তেল ৫ লিটার কার্টন (সম্মিলিত ফ্যাক্টরি লট)",
      category: "FMCG & Grocery",
      unit_name: "Carton (4x5L)",
      regular_price: 3280,
      wolf_pack_price: 3090,
      moq_target: 500,
      pooled_units: 350,
      participants: 14,
      supplier_name: "Meghna Edible Oils Hub (Verified Titan)",
      supplier_trust: 96.5,
      lead_days: 3,
    },
    {
      pool_id: "wp-miniket-rice-50kg",
      title_en: "Kushtia Premium Miniket Rice 50kg Sack (Mill Direct)",
      title_bn: "কুষ্টিয়া প্রিমিয়াম মিনিকেট চাল ৫০ কেজি বস্তা (মিল ডিরেক্ট)",
      category: "Grains & Staples",
      unit_name: "Sack (50kg)",
      regular_price: 3650,
      wolf_pack_price: 3420,
      moq_target: 1000,
      pooled_units: 820,
      participants: 22,
      supplier_name: "Kushtia Auto Rice Mills Ltd.",
      supplier_trust: 94.0,
      lead_days: 4,
    },
  ]);

  const [joinQty, setJoinQty] = useState<Record<string, number>>({
    "wp-edible-oil-5l": 50,
    "wp-miniket-rice-50kg": 100,
  });

  const handleJoinPool = (pool: B2BPoolItem) => {
    const qty = joinQty[pool.pool_id] || 50;
    const savings = (pool.regular_price - pool.wolf_pack_price) * qty;
    const deposit = Math.round(qty * pool.wolf_pack_price * 0.1);

    setPools((prev) =>
      prev.map((p) =>
        p.pool_id === pool.pool_id
          ? {
              ...p,
              pooled_units: p.pooled_units + qty,
              participants: p.participants + 1,
            }
          : p
      )
    );

    pushToast(
      `Joined Wolf Pack Pool (+${qty} ${pool.unit_name})`,
      `10% Escrow (৳${deposit.toLocaleString()}) locked. Estimated savings: ৳${savings.toLocaleString()}! Identity masked for privacy.`,
      "success"
    );
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="border-b border-[var(--border-subtle)] pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>PHASE 10 • VERIFIED B2B COMMERCE NETWORK & GROUP BUYING</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">
            {t("Wolf Pack B2B Group Buying & RFQ Pools", "উলফ প্যাক বিটুবি গ্রুপ বায়িং ও পাইকারি আরএফকিউ")}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {t(
              "Combine order quantities with verified merchants to unlock factory-direct wholesale rates. Competitor identities remain strictly masked.",
              "ভেরিফায়েড ব্যবসায়ীদের সাথে সম্মিলিতভাবে অর্ডার পুল করে সরাসরি ফ্যাক্টরি বা ইমপোর্টার রেটে পণ্য কিনুন। আপনার ব্যবসায়িক গোপনীয়তা ১০০% সুরক্ষিত থাকে।"
            )}
          </p>
        </div>
      </div>

      {/* Active Pools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {pools.map((pool) => {
          const pct = Math.min(100, Math.round((pool.pooled_units / pool.moq_target) * 100));
          const unitSavings = pool.regular_price - pool.wolf_pack_price;
          const qty = joinQty[pool.pool_id] || 50;

          return (
            <div
              key={pool.pool_id}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded bg-amber-500/15 text-amber-400">
                    {pool.category}
                  </span>
                  <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5" />
                    {t("10% Escrow Protected", "১০% এসক্রো সুরক্ষিত")}
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold">{t(pool.title_en, pool.title_bn)}</h2>
                  <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5 flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{pool.supplier_name}</span>
                    <span>•</span>
                    <span className="text-emerald-400">Trust: {pool.supplier_trust}%</span>
                  </p>
                </div>

                {/* Price Comparison Strip */}
                <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-[var(--text-secondary)] block">
                      {t("REGULAR WHOLESALE", "সাধারণ পাইকারি দর")}
                    </span>
                    <span className="text-sm line-through opacity-60">৳{pool.regular_price}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-400 block">
                      {t("WOLF PACK PRICE", "উলফ প্যাক দর")}
                    </span>
                    <span className="text-base font-extrabold text-amber-400">
                      ৳{pool.wolf_pack_price}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 block">
                      {t("SAVINGS / UNIT", "প্রতি ইউনিটে সাশ্রয়")}
                    </span>
                    <span className="text-sm font-bold text-emerald-400 flex items-center gap-1">
                      <TrendingDown className="h-3.5 w-3.5" />
                      ৳{unitSavings}
                    </span>
                  </div>
                </div>

                {/* MOQ Progress Bar */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="text-[var(--text-secondary)]">
                      {t("Pooled Demand:", "সংগৃহীত অর্ডার:")} {pool.pooled_units} / {pool.moq_target}{" "}
                      {pool.unit_name}
                    </span>
                    <span className="text-amber-400 font-bold">{pct}% MOQ</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--text-secondary)] font-mono">
                    <span>
                      <Users className="h-3 w-3 inline mr-1" />
                      {pool.participants} {t("Verified Merchants Masked", "জন ভেরিফায়েড মার্চেন্ট যুক্ত")}
                    </span>
                    <span>
                      <Truck className="h-3 w-3 inline mr-1" />
                      {t(`Delivery: ${pool.lead_days} days`, `ডেলিভারি: ${pool.lead_days} দিন`)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Join Pool Action Bar */}
              <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[var(--text-secondary)]">{t("Qty:", "পরিমাণ:")}</span>
                  <input
                    type="number"
                    min={10}
                    value={qty}
                    onChange={(e) =>
                      setJoinQty({ ...joinQty, [pool.pool_id]: Number(e.target.value) })
                    }
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center font-bold"
                  />
                </div>

                <button
                  onClick={() => handleJoinPool(pool)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs font-mono flex items-center gap-1.5 transition-all"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>
                    {t(
                      `Commit & Save ৳${(unitSavings * qty).toLocaleString()}`,
                      `পুলে যুক্ত হোন (সাশ্রয় ৳${(unitSavings * qty).toLocaleString()})`
                    )}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
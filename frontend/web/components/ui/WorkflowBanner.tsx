"use client";

import React from "react";
import { CheckCircle2, Layers, AlertCircle, ArrowRight } from "lucide-react";
import Badge from "./Badge";
import { WorkflowTier } from "@/lib/industryRegistry";

export interface WorkflowBannerProps {
  name: string;
  nameBn?: string;
  description: string;
  tier: WorkflowTier;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function WorkflowBanner({
  name,
  nameBn,
  description,
  tier,
  actionLabel,
  onAction,
  className = "",
}: WorkflowBannerProps) {
  const meta = {
    LIVE_INTEGRATED: {
      badgeVariant: "success" as const,
      badgeText: "Live Connected",
      icon: CheckCircle2,
      border: "border-emerald-500/30 bg-[#0c1815]/90",
      accentText: "text-emerald-400",
      indicator: "Full Backend Integration Active",
    },
    SCHEMA_ACTIVE: {
      badgeVariant: "info" as const,
      badgeText: "Schema Active",
      icon: Layers,
      border: "border-cyan-500/30 bg-[#0c1619]/90",
      accentText: "text-cyan-400",
      indicator: "Schema & Staging Pipeline Ready",
    },
    BETA_PREVIEW: {
      badgeVariant: "warning" as const,
      badgeText: "Beta Preview",
      icon: AlertCircle,
      border: "border-amber-500/30 bg-[#19150d]/90",
      accentText: "text-amber-400",
      indicator: "Wave 2/3 Feature in Development",
    },
  }[tier];

  const Icon = meta.icon;

  return (
    <div
      className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 backdrop-blur-sm transition-all ${meta.border} ${className}`}
    >
      <div className="flex items-start gap-3.5">
        <div className={`p-2 rounded-lg bg-black/40 border border-slate-800 ${meta.accentText} mt-0.5 sm:mt-0`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-semibold text-white tracking-wide">
              {name}
            </h4>
            {nameBn && (
              <span className="text-xs text-slate-400 font-sans">
                ({nameBn})
              </span>
            )}
            <Badge variant={meta.badgeVariant} dot pulse={tier === "LIVE_INTEGRATED"}>
              {meta.badgeText}
            </Badge>
          </div>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            {description}
          </p>
          <span className="text-[10px] font-mono text-slate-500 mt-1 block">
            {meta.indicator}
          </span>
        </div>
      </div>

      {actionLabel && (
        <button
          onClick={onAction}
          className="self-end sm:self-center px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-medium text-white border border-slate-700/80 transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 shadow"
        >
          {actionLabel}
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}
    </div>
  );
}

export default WorkflowBanner;


"use client";

import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import Badge from "./Badge";

export interface StatCardProps {
  label: string;
  labelBn?: string;
  value: string | number;
  delta?: {
    value: string;
    trend: "up" | "down" | "neutral";
    label?: string;
  };
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "default" | "success" | "warning" | "danger" | "info" | "accent";
  subtitle?: string;
  className?: string;
  onClick?: () => void;
}

export function StatCard({
  label,
  labelBn,
  value,
  delta,
  icon: Icon,
  tone = "default",
  subtitle,
  className = "",
  onClick,
}: StatCardProps) {
  const toneGlow = {
    default: "border-slate-800 bg-[#0e1217]/90 hover:border-slate-700",
    success: "border-emerald-500/20 bg-[#0c1815]/80 hover:border-emerald-500/40",
    warning: "border-amber-500/20 bg-[#19150d]/80 hover:border-amber-500/40",
    danger: "border-rose-500/20 bg-[#1a0f12]/80 hover:border-rose-500/40",
    info: "border-cyan-500/20 bg-[#0c1619]/80 hover:border-cyan-500/40",
    accent: "border-sky-500/20 bg-[#12111c]/80 hover:border-sky-500/40",
  }[tone];

  return (
    <div
      onClick={onClick}
      className={`relative p-5 rounded-2xl border transition-all duration-200 backdrop-blur-sm ${toneGlow} ${
        onClick ? "cursor-pointer hover:-translate-y-0.5 shadow-lg" : ""
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-mono font-medium tracking-wider uppercase text-slate-400">
            {label}
            {labelBn && (
              <span className="block text-[11px] text-slate-500 font-sans tracking-normal mt-0.5">
                {labelBn}
              </span>
            )}
          </p>
          <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-white mt-2 tabular-nums">
            {value}
          </div>
        </div>

        {Icon && (
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 text-slate-300">
            <Icon className="w-5 h-5 text-slate-300" />
          </div>
        )}
      </div>

      {(delta || subtitle) && (
        <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-800/60 text-xs">
          {delta && (
            <div className="flex items-center gap-1.5 font-mono">
              <Badge
                variant={
                  delta.trend === "up"
                    ? "success"
                    : delta.trend === "down"
                    ? "danger"
                    : "default"
                }
                dot
              >
                {delta.trend === "up" && <TrendingUp className="w-3 h-3 mr-0.5 inline" />}
                {delta.trend === "down" && <TrendingDown className="w-3 h-3 mr-0.5 inline" />}
                {delta.trend === "neutral" && <Minus className="w-3 h-3 mr-0.5 inline" />}
                {delta.value}
              </Badge>
              {delta.label && (
                <span className="text-slate-500 text-[11px]">{delta.label}</span>
              )}
            </div>
          )}

          {subtitle && (
            <span className="text-slate-400 text-[11px] font-sans truncate ml-auto">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default StatCard;


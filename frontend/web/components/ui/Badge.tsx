"use client";

import React from "react";

export type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent"
  | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  pulse?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, { container: string; dot: string }> = {
  default: {
    container: "bg-slate-800 text-slate-300 border border-slate-700/60",
    dot: "bg-slate-400",
  },
  success: {
    container: "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30",
    dot: "bg-emerald-400",
  },
  warning: {
    container: "bg-amber-950/60 text-amber-300 border border-amber-500/30",
    dot: "bg-amber-400",
  },
  danger: {
    container: "bg-rose-950/60 text-rose-300 border border-rose-500/30",
    dot: "bg-rose-400",
  },
  info: {
    container: "bg-cyan-950/60 text-cyan-300 border border-cyan-500/30",
    dot: "bg-cyan-400",
  },
  accent: {
    container: "bg-sky-950/60 text-sky-300 border border-sky-500/30",
    dot: "bg-sky-400",
  },
  outline: {
    container: "bg-transparent text-slate-400 border border-slate-700 hover:text-slate-200",
    dot: "bg-slate-500",
  },
};

export function Badge({
  variant = "default",
  dot = false,
  pulse = false,
  children,
  className = "",
  ...props
}: BadgeProps) {
  const styles = variantStyles[variant] || variantStyles.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium tracking-wide transition-colors ${styles.container} ${className}`}
      {...props}
    >
      {dot && (
        <span className="relative flex h-2 w-2">
          {pulse && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${styles.dot}`}
            />
          )}
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${styles.dot}`}
          />
        </span>
      )}
      {children}
    </span>
  );
}

export default Badge;


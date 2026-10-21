"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "accent";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-sky-500 hover:bg-sky-400 text-black font-semibold shadow-lg shadow-sky-500/20 active:scale-95 border border-sky-400",
  secondary:
    "bg-slate-800 hover:bg-slate-700 text-white font-medium border border-slate-700 active:scale-95",
  outline:
    "bg-transparent hover:bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700 active:scale-95",
  ghost:
    "bg-transparent hover:bg-slate-850 text-slate-400 hover:text-white active:scale-95",
  danger:
    "bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-lg shadow-rose-600/20 border border-rose-500 active:scale-95",
  accent:
    "bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-semibold shadow-lg shadow-sky-500/25 active:scale-95",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-xs sm:text-sm rounded-xl gap-2",
  lg: "h-12 px-5 text-sm sm:text-base rounded-xl gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const variantStyle = variantClasses[variant] || variantClasses.primary;
  const sizeStyle = sizeClasses[size] || sizeClasses.md;

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-mono tracking-wide transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed select-none ${variantStyle} ${sizeStyle} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}

export default Button;


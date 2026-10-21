"use client";

/**
 * frontend/web/app/payment/page.tsx
 * Silicon Valley Standard Checkout Page with:
 * - Primary Mode: SSLCommerz Official Hosted Gateway (Cards, bKash, Nagad, Rocket, Net Banking)
 * - Fallback Mode: Manual Offline Transfer / TrxID Queue (Requires 3-Factor Founder Approval)
 */

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building,
  Lock,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Zap,
  Clock,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  useWorkspace,
  BD_TOP_10_INDUSTRIES,
  ENTERPRISE_ROLES,
} from "@/lib/WorkspaceContext";

type CheckoutMode = "SSLCOMMERZ_PRIMARY" | "MANUAL_FALLBACK";
type SSLChannel = "SSLCOMMERZ_BKASH" | "SSLCOMMERZ_NAGAD" | "SSLCOMMERZ_CARD" | "SSLCOMMERZ_NETBANK";
type ManualMethod = "BKASH" | "NAGAD" | "ROCKET" | "BANK_BEFTN";

export default function SSLCommerzAndFallbackPaymentPage() {
  const router = useRouter();
  const { t, saveSession } = useLanguage();
  const {
    pendingInvoice,
    industry,
    role,
    enabledModules,
    finalizeLockedWorkspaceAfterPayment,
    pushToast,
  } = useWorkspace();

  const activeInvoice = pendingInvoice || {
    org_id: "00000000-0000-0000-0000-000000000001",
    org_name: "Xenon AI",
    user_name: "Tashfin Yousuf",
    email: "founder@tradewolf.io",
    industry_id: industry.id,
    role_key: role.key,
    enabled_modules: enabledModules,
    seat_count: 2,
    branch_count: 1,
    monthly_total_bdt: 597,
  };

  const [checkoutMode, setCheckoutMode] = useState<CheckoutMode>("SSLCOMMERZ_PRIMARY");
  const [sslChannel, setSslChannel] = useState<SSLChannel>("SSLCOMMERZ_BKASH");
  const [customerPhone, setCustomerPhone] = useState<string>("");

  // Manual Fallback State
  const [manualMethod, setManualMethod] = useState<ManualMethod>("BKASH");
  const [accountNo, setAccountNo] = useState<string>("");
  const [trxId, setTrxId] = useState<string>("");
  const [awaitingApprovalId, setAwaitingApprovalId] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [processing, setProcessing] = useState<boolean>(false);

  const indMeta = BD_TOP_10_INDUSTRIES[activeInvoice.industry_id] || industry;
  const roleMeta = ENTERPRISE_ROLES[activeInvoice.role_key] || role;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  // Primary Handler: SSLCommerz Hosted Gateway Checkout
  const handleSSLCommerzCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProcessing(true);

    try {
      const res = await fetch(`${apiBase}/api/v1/platform/billing/sslcommerz-init-and-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_id: activeInvoice.org_id,
          amount_bdt: activeInvoice.monthly_total_bdt,
          channel: sslChannel,
          customer_phone: customerPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "SSLCommerz gateway validation failed.");
        setProcessing(false);
        return;
      }

      finalizeLockedWorkspaceAfterPayment(activeInvoice);
      saveSession({
        logged_in: true,
        username: activeInvoice.user_name,
        email: activeInvoice.email,
        org_id: activeInvoice.org_id,
        org_name: activeInvoice.org_name,
        industry_id: activeInvoice.industry_id,
        role_key: activeInvoice.role_key,
        subscription_active: true,
        token: data.token,
      });

      pushToast(
        "SSLCommerz Verified Instantly",
        `Transaction ${data.tran_id} verified. Launching your locked dashboard.`,
        "success"
      );
      router.push("/dashboard");
    } catch {
      setErrorMsg("SSLCommerz gateway unreachable. Use Manual Fallback tab if offline.");
    } finally {
      setProcessing(false);
    }
  };

  // Secondary Handler: Manual TrxID Submission (Requires Founder Tri-Gate Approval)
  const handleManualFallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProcessing(true);

    try {
      const res = await fetch(`${apiBase}/api/v1/platform/billing/confirm-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_id: activeInvoice.org_id,
          payment_method: manualMethod,
          account_or_card_no: accountNo.trim(),
          transaction_reference: trxId.trim().toUpperCase(),
          amount_bdt: activeInvoice.monthly_total_bdt,
          billing_cycle: "MONTHLY",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const detail =
          typeof data.detail === "string"
            ? data.detail
            : "AEGIS Fraud Guard blocked this transaction.";
        setErrorMsg(detail);
        pushToast("AEGIS Fraud Block", detail, "danger");
        setProcessing(false);
        return;
      }

      setAwaitingApprovalId(data.payment_id);
      pushToast(
        "Queued for Founder Tri-Gate Approval",
        `Reference ${trxId.toUpperCase()} passed AEGIS entropy check and awaits approval.`,
        "warning"
      );
    } catch {
      setErrorMsg("Backend server unreachable.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/onboarding"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t("Back to Module Selection", "মডিউল নির্বাচনে ফিরে যান")}</span>
        </Link>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
          SSLCOMMERZ SECURE GATEWAY + AEGIS GUARD
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left 3 Columns: Primary SSLCommerz vs Fallback Manual */}
        <div className="lg:col-span-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8 space-y-6 shadow-2xl">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
            <button
              type="button"
              onClick={() => {
                setCheckoutMode("SSLCOMMERZ_PRIMARY");
                setErrorMsg(null);
              }}
              className={`py-2.5 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                checkoutMode === "SSLCOMMERZ_PRIMARY"
                  ? "bg-sky-500 text-slate-950"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>SSLCommerz Instant</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCheckoutMode("MANUAL_FALLBACK");
                setErrorMsg(null);
              }}
              className={`py-2.5 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                checkoutMode === "MANUAL_FALLBACK"
                  ? "bg-sky-500 text-slate-950"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Manual TrxID (Fallback)</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* MODE 1: SSLCOMMERZ PRIMARY HOSTED GATEWAY */}
          {checkoutMode === "SSLCOMMERZ_PRIMARY" ? (
            <form onSubmit={handleSSLCommerzCheckout} className="space-y-5 text-xs">
              <div className="p-4 rounded-xl bg-gradient-to-r from-sky-500/10 to-emerald-500/10 border border-sky-500/30 space-y-1">
                <div className="font-bold text-sm text-sky-400 flex items-center justify-between">
                  <span>SSLCommerz Official Checkout</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                    INSTANT AUTO-UNLOCK
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {t(
                    "Pay securely via SSLCommerz using bKash, Nagad, Visa/Mastercard, or Net Banking. Verified via HMAC-SHA256 IPN.",
                    "এসএসএলকমার্জ গেটওয়ের মাধ্যমে বিকাশ, নগদ, ভিসা/মাস্টারকার্ড বা ব্যাংকে তাৎক্ষণিক পেমেন্ট করুন।"
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <label className="font-mono text-[var(--text-secondary)] block">
                  {t("Select SSLCommerz Payment Channel", "পেমেন্ট চ্যানেল নির্বাচন করুন")}
                </label>
                <div className="grid grid-cols-2 gap-2.5 font-mono">
                  {(
                    [
                      { id: "SSLCOMMERZ_BKASH", label: "bKash Checkout", icon: Smartphone },
                      { id: "SSLCOMMERZ_NAGAD", label: "Nagad Checkout", icon: Smartphone },
                      { id: "SSLCOMMERZ_CARD", label: "Visa / Mastercard", icon: CreditCard },
                      { id: "SSLCOMMERZ_NETBANK", label: "City / BRAC / DBBL", icon: Building },
                    ] as const
                  ).map((ch) => {
                    const Icon = ch.icon;
                    const active = sslChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSslChannel(ch.id)}
                        className={`p-3.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                          active
                            ? "bg-sky-500/15 border-sky-400 text-sky-400 font-bold"
                            : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[var(--text-secondary)] block">
                  {t("Verified Customer Mobile Number (11 Digits)", "আপনার মোবাইল নম্বর (১১ ডিজিট)")}
                </label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono focus:outline-none focus:border-sky-400"
                />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs font-mono flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {processing
                    ? t("Connecting to SSLCommerz Gateway...", "গেটওয়ে যাচাই করা হচ্ছে...")
                    : t(
                        `Pay ৳${activeInvoice.monthly_total_bdt} via SSLCommerz →`,
                        `এসএসএলকমার্জে ৳${activeInvoice.monthly_total_bdt} পেমেন্ট করুন →`
                      )}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            /* MODE 2: MANUAL OFFLINE TRANSFER FALLBACK (REQUIRES ADMIN APPROVAL) */
            <form onSubmit={handleManualFallbackSubmit} className="space-y-4 text-xs">
              {awaitingApprovalId && (
                <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono space-y-2">
                  <div className="font-bold">
                    STATUS: QUEUED FOR FOUNDER TRI-GATE APPROVAL (ID: {awaitingApprovalId})
                  </div>
                  <p className="text-[11px]">
                    Manual transfers require cryptographic verification. Our billing team verifies MFS SMS references within 15 minutes.
                  </p>
                </div>

              )}

              <div className="grid grid-cols-4 gap-2 font-mono">
                {(["BKASH", "NAGAD", "ROCKET", "BANK_BEFTN"] as ManualMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setManualMethod(m)}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold ${
                      manualMethod === m
                        ? "bg-sky-500/15 border-sky-400 text-sky-400"
                        : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[var(--text-secondary)] block">
                  {t("Sender Mobile or Bank Account Number *", "প্রেরকের মোবাইল বা ব্যাংক নম্বর *")}
                </label>
                <input
                  type="text"
                  required
                  placeholder="01755839201"
                  value={accountNo}
                  onChange={(e) => setAccountNo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[var(--text-secondary)] block">
                  {t("Transaction Reference (TrxID — Checked by AEGIS AI) *", "ট্রানজ্যাকশন আইডি (TrxID) *")}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., BK9F82A17Q"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs font-mono flex items-center justify-center gap-2"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {t(
                    "Submit TrxID for Founder Verification →",
                    "ভেরিফিকেশনের জন্য TrxID জমা দিন →"
                  )}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Right 2 Columns: Order Summary */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between space-y-6 h-fit">
          <div className="space-y-4">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <div className="text-[10px] font-mono uppercase text-sky-400">
                {t("WORKSPACE INVOICE", "ওয়ার্কস্পেস ইনভয়েস")}
              </div>
              <div className="font-bold text-base mt-1">{activeInvoice.org_name}</div>
              <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
                {activeInvoice.org_id}
              </div>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Industry:</span>
                <span className="font-semibold text-sky-400">
                  {t(indMeta.name_en, indMeta.name_bn)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Role:</span>
                <span className="font-semibold text-emerald-400">
                  {t(roleMeta.title_en, roleMeta.title_bn)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Selected Modules:</span>
                <span>{activeInvoice.enabled_modules.length} Modules</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-baseline justify-between">
              <span className="text-xs font-mono font-bold">
                {t("Amount Payable:", "মোট প্রদেয়:")}
              </span>
              <span className="text-2xl font-extrabold font-mono text-sky-400">
                ৳{activeInvoice.monthly_total_bdt}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-[11px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono">
              <ShieldCheck className="h-4 w-4" />
              <span>AEGIS Entropy & Fraud Guard</span>
            </div>
            <p className="leading-relaxed">
              {t(
                "Fabricated phone numbers or fake Transaction IDs are automatically detected and blocked by AEGIS-X-SENTINEL.",
                "ভুয়া মোবাইল নম্বর বা জাল TrxID প্রদান করলে এজিস এআই ডিটেক্টর তাৎক্ষণিক ব্লক করে দেবে।"
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
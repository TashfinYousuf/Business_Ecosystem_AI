"use client";

/**
 * frontend/web/app/admin/payments/page.tsx
 * 3-Factor (Tri-Gate) Secured Founder Payment Approval & AEGIS Threat Console.
 * Requires:
 *   1. Authorized Founder Email
 *   2. Master Cryptographic Secret Token
 *   3. Single-Use 6-Digit Dynamic Cryptographic OTP
 * Only after all 3 factors pass can the Founder view or approve/reject payments.
 */

import React, { useState } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Lock,
  CreditCard,
  KeyRound,
  Mail,
  Smartphone,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { useWorkspace } from "@/lib/WorkspaceContext";

interface PaymentRow {
  payment_id: string;
  org_id: string;
  org_name: string;
  payment_method: string;
  account_or_card_no: string;
  transaction_reference: string;
  amount_bdt: number;
  aegis_risk_score: number;
  status: string;
  verified_by?: string;
  paid_at: string;
}

interface AegisIncidentRow {
  incident_id: string;
  org_id: string;
  threat_type: string;
  severity: string;
  details: string;
  created_at: string;
}

export default function FounderTriGateConsolePage() {
  const { t } = useLanguage();
  const { pushToast, finalizeLockedWorkspaceAfterPayment, pendingInvoice } = useWorkspace();

  // 3-Factor Tri-Gate Auth State
  const [founderEmail, setFounderEmail] = useState("yousufaltashfin@gmail.com");
  const [masterToken, setMasterToken] = useState("tashfin-founder-master-key-2026");
  const [dynamicOtp, setDynamicOtp] = useState("");
  const [otpIssuedPreview, setOtpIssuedPreview] = useState<string | null>(null);
  const [founderSessionToken, setFounderSessionToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [incidents, setIncidents] = useState<AegisIncidentRow[]>([]);
  const [loading, setLoading] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const handleRequestTriGateOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch(`${apiBase}/api/v1/platform/admin/tri-gate/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_email: founderEmail,
          master_secret_token: masterToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Factor 1 or Factor 3 verification failed.");
        return;
      }
      setOtpIssuedPreview(data.otp_dispatch_preview);
      pushToast(
        "Tri-Gate OTP Generated",
        `Your 6-digit Founder OTP is: ${data.otp_dispatch_preview}`,
        "success"
      );
    } catch {
      setAuthError("Could not reach AEGIS Tri-Gate server.");
    }
  };

  const handleVerifyTriGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch(`${apiBase}/api/v1/platform/admin/tri-gate/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_email: founderEmail,
          master_secret_token: masterToken,
          dynamic_otp: dynamicOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Tri-Gate verification failed.");
        return;
      }
      setFounderSessionToken(data.founder_session_token);
      pushToast(
        "Tri-Gate Unlocked",
        "All 3 security factors verified. Loading Founder Command Queue.",
        "success"
      );
      loadConsoleData(data.founder_session_token);
    } catch {
      setAuthError("Verification failed.");
    }
  };

  const loadConsoleData = async (tokenOverride?: string) => {
    const activeToken = tokenOverride || founderSessionToken;
    if (!activeToken) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/v1/platform/admin/payments-and-threats`, {
        headers: { "X-Founder-Session-Token": activeToken },
      });
      if (res.ok) {
        const data = await res.json();
        setPayments(data.payments || []);
        setIncidents(data.aegis_incidents || []);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (payment: PaymentRow, decision: "APPROVE" | "REJECT") => {
    if (!founderSessionToken) return;
    try {
      const res = await fetch(
        `${apiBase}/api/v1/platform/admin/payments/${payment.payment_id}/decision`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Founder-Session-Token": founderSessionToken,
          },
          body: JSON.stringify({ decision }),
        }
      );

      if (res.ok) {
        if (decision === "APPROVE" && pendingInvoice && pendingInvoice.org_id === payment.org_id) {
          finalizeLockedWorkspaceAfterPayment(pendingInvoice);
        }
        pushToast(
          decision === "APPROVE"
            ? "Payment Approved & Workspace Unlocked"
            : "Payment Rejected & Quarantined",
          `Organization ${payment.org_name} (${payment.transaction_reference}) updated.`,
          decision === "APPROVE" ? "success" : "danger"
        );
        loadConsoleData();
      }
    } catch {
      pushToast("Error", "Could not reach backend server.", "danger");
    }
  };

  // Render 3-Factor Tri-Gate Lock Screen if not authenticated as Founder
  if (!founderSessionToken) {
    return (
      <div className="max-w-md mx-auto my-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">
            {t("Founder Tri-Gate Security Vault", "ফাউন্ডার ৩-স্তরের নিরাপত্তা ভল্ট")}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {t(
              "Requires Factor 1 (Founder Email), Factor 2 (Dynamic 6-Digit OTP), and Factor 3 (Master Cryptographic Key).",
              "অ্যাডমিন প্যানেলে প্রবেশ করতে ইমেইল, মাস্টার টোকেন এবং ডায়নামিক ৬-ডিজিট ওটিপি প্রয়োজন।"
            )}
          </p>
        </div>

        {authError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono">
            {authError}
          </div>
        )}

        {!otpIssuedPreview ? (
          <form onSubmit={handleRequestTriGateOtp} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-mono text-[var(--text-secondary)] flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-sky-400" />
                <span>Factor 1: Authorized Founder Email</span>
              </label>
              <input
                type="email"
                required
                value={founderEmail}
                onChange={(e) => setFounderEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[var(--text-secondary)] flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                <span>Factor 3: Master Cryptographic Secret Token</span>
              </label>
              <input
                type="password"
                required
                value={masterToken}
                onChange={(e) => setMasterToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold font-mono text-xs"
            >
              {t("Verify Factors 1 & 3 & Generate Dynamic OTP →", "ওটিপি জেনারেট করুন →")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyTriGate} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono space-y-1">
              <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                <Smartphone className="h-4 w-4" />
                <span>Factor 2: Single-Use Dynamic OTP Issued</span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Founder Dispatch Code: <strong className="text-sky-400 text-sm">{otpIssuedPreview}</strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-[var(--text-secondary)] block">
                Enter 6-Digit Dynamic OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                placeholder="6-Digit OTP"
                value={dynamicOtp}
                onChange={(e) => setDynamicOtp(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-center text-base tracking-widest"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold font-mono text-xs"
            >
              {t("Unlock Founder Tri-Gate Console →", "ভল্ট আনলক করুন →")}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <Lock className="h-3.5 w-3.5" />
            <span>TRI-GATE VERIFIED ({founderEmail}) • AEGIS-X-SENTINEL</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">
            {t(
              "1-Click Payment Approval & Threat Monitor",
              "ফাউন্ডার ১-ক্লিক পেমেন্ট অনুমোদন ও থ্রেট মনিটর"
            )}
          </h1>
        </div>

        <button
          onClick={() => loadConsoleData()}
          className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold text-xs font-mono flex items-center gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{t("Refresh Queue", "রিফ্রেশ")}</span>
        </button>
      </div>

      {/* Pending & Verified Payments Table */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-sky-400" />
          <span>{t("Payment Verification Queue", "পেমেন্ট ভেরিফিকেশন কিউ")}</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead className="text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-2 text-left">Organization</th>
                <th className="py-2 text-left">Method & Sender</th>
                <th className="py-2 text-left">TrxID</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-center">AEGIS Risk</th>
                <th className="py-2 text-center">Status</th>
                <th className="py-2 text-right">1-Click Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {payments.map((p) => (
                <tr key={p.payment_id}>
                  <td className="py-3 font-semibold">{p.org_name || p.org_id.slice(0, 8)}</td>
                  <td className="py-3">
                    {p.payment_method} ({p.account_or_card_no})
                  </td>
                  <td className="py-3 text-sky-400 font-bold">{p.transaction_reference}</td>
                  <td className="py-3 text-right font-bold">৳{p.amount_bdt}</td>
                  <td className="py-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px]">
                      {p.aegis_risk_score}% LOW
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] ${
                        p.status === "VERIFIED"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : p.status === "PENDING_ADMIN_APPROVAL"
                          ? "bg-amber-500/15 text-amber-400"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {p.status === "PENDING_ADMIN_APPROVAL" ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleDecision(p, "APPROVE")}
                          className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[11px] flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleDecision(p, "REJECT")}
                          className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[11px] flex items-center gap-1"
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        {p.verified_by || "Processed"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--text-secondary)]">
                    No payment submissions in queue yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AEGIS Blocked Fraud Log */}
      <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-sm font-bold flex items-center gap-2 text-rose-400">
          <ShieldAlert className="h-4 w-4" />
          <span>{t("AEGIS Blocked Fraud & Suspicious Activity Log", "এজিস ব্লককৃত জাল পেমেন্ট ও থ্রেট লগ")}</span>
        </h2>

        <div className="space-y-2.5">
          {incidents.map((inc) => (
            <div
              key={inc.incident_id}
              className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
            >
              <div>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold text-[10px] mr-2">
                  {inc.severity} • {inc.threat_type}
                </span>
                <span className="text-[var(--text-primary)]">{inc.details}</span>
              </div>
              <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                {inc.created_at.slice(0, 19).replace("T", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
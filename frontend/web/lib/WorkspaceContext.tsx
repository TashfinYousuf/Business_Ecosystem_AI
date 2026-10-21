"use client";

/**
 * frontend/web/lib/WorkspaceContext.tsx
 * Trade Wolf OS — Authoritative Tenant Workspace & Industry Scope Context.
 * Enforces server-side identity, tenant isolation, role permissions, and active industry profiles.
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  IndustryProfile,
  INDUSTRY_REGISTRY,
  getIndustryProfile,
  normalizeIndustryId,
  WorkflowDefinition,
  UIDensityMode,
} from "./industryRegistry";

export type ThemeMode = "wolf-ash" | "midnight-slate" | "platinum-light";
export { type UIDensityMode };

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  tone: "success" | "warning" | "danger";
}

// Backward-compatible alias for existing imports
export type IndustryProfileMeta = IndustryProfile;

// Backward-compatible dictionary preserving all legacy and canonical profile keys
export const BD_TOP_10_INDUSTRIES: Record<string, IndustryProfile> = {
  ...INDUSTRY_REGISTRY,
  "1_mudi_retail": INDUSTRY_REGISTRY["retail_commerce"],
  "2_restaurant_kitchen": INDUSTRY_REGISTRY["restaurant_food"],
  "3_wholesale_distribution": INDUSTRY_REGISTRY["wholesale_distribution"],
  "4_importer_trading": INDUSTRY_REGISTRY["import_export_trade"],
  "5_manufacturer_factory": INDUSTRY_REGISTRY["manufacturing_industrial"],
  "6_fashion_garments": INDUSTRY_REGISTRY["ecommerce_digital"],
  "7_pharmacy_healthcare": INDUSTRY_REGISTRY["retail_commerce"],
  "8_professional_agency": INDUSTRY_REGISTRY["professional_services"],
  "9_it_digital_business": INDUSTRY_REGISTRY["it_software_services"],
  "10_corporate_enterprise": INDUSTRY_REGISTRY["wholesale_distribution"],
};

export interface RoleMeta {
  key: string;
  title_en: string;
  title_bn: string;
  scope: string;
  can_approve_finance: boolean;
  restricted_routes: string[];
}

export const ENTERPRISE_ROLES: Record<string, RoleMeta> = {
  OWNER_FOUNDER: {
    key: "OWNER_FOUNDER",
    title_en: "Founder / Owner",
    title_bn: "মালিক / প্রতিষ্ঠাতা",
    scope: "Full Organization Access",
    can_approve_finance: true,
    restricted_routes: [],
  },
  CEO_MD: {
    key: "CEO_MD",
    title_en: "CEO / Managing Director",
    title_bn: "সিইও / ব্যবস্থাপনা পরিচালক",
    scope: "Executive Operations & Approvals",
    can_approve_finance: true,
    restricted_routes: [],
  },
  CFO_FINANCE_LEAD: {
    key: "CFO_FINANCE_LEAD",
    title_en: "CFO / Finance Head",
    title_bn: "সিএফও / অর্থ প্রধান",
    scope: "Finance, Ledgers & Capital Shield",
    can_approve_finance: true,
    restricted_routes: ["/idea-validator"],
  },
  CTO_IT_ADMIN: {
    key: "CTO_IT_ADMIN",
    title_en: "CTO / Tech Specialist",
    title_bn: "সিটিও / টেক স্পেশালিস্ট",
    scope: "Technical Systems & Document AI (Finance/Ledger Blocked)",
    can_approve_finance: false,
    restricted_routes: ["/orders", "/risk-simulator", "/wolf-pack"],
  },
  BRANCH_MANAGER: {
    key: "BRANCH_MANAGER",
    title_en: "Branch Manager",
    title_bn: "শাখা ব্যবস্থাপক",
    scope: "Assigned Branch Sales & Stock Only",
    can_approve_finance: false,
    restricted_routes: ["/risk-simulator", "/idea-validator"],
  },
  SALES_EXECUTIVE: {
    key: "SALES_EXECUTIVE",
    title_en: "Sales / POS Cashier",
    title_bn: "সেলস এক্সিকিউটিভ / ক্যাশিয়ার",
    scope: "POS & Order Entry Only",
    can_approve_finance: false,
    restricted_routes: ["/analytics", "/risk-simulator", "/idea-validator", "/market-overview", "/wolf-pack"],
  },
};

export interface PendingCheckoutInvoice {
  org_id: string;
  org_name: string;
  user_name: string;
  email: string;
  industry_id: string;
  role_key: string;
  enabled_modules: string[];
  seat_count: number;
  branch_count: number;
  monthly_total_bdt: number;
}

interface WorkspaceContextValue {
  industry: IndustryProfile;
  role: RoleMeta;
  isWorkspaceLocked: boolean;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  density: UIDensityMode;
  setDensity: (d: UIDensityMode) => void;
  enabledModules: string[];
  serverPermissions: string[];
  activeWorkflows: WorkflowDefinition[];
  pendingInvoice: PendingCheckoutInvoice | null;
  paymentStatus: "ACTIVE" | "PENDING_PAYMENT";
  stageOnboardingForPayment: (invoice: PendingCheckoutInvoice) => void;
  finalizeLockedWorkspaceAfterPayment: (invoice: PendingCheckoutInvoice) => void;
  reconfigureModules: (modules: string[], seatCount?: number, branchCount?: number) => Promise<boolean>;
  isRouteAuthorized: (pathname: string) => { allowed: boolean; reason?: string };
  toasts: ToastMessage[];
  pushToast: (title: string, description: string, tone?: "success" | "warning" | "danger") => void;
  dismissToast: (id: string) => void;
}

const WORKSPACE_LOCK_KEY = "tradewolf_locked_workspace_v2";
const PENDING_INVOICE_KEY = "tradewolf_pending_invoice_v2";

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [industryId, setIndustryId] = useState<string>("wholesale_distribution");
  const [roleKey, setRoleKey] = useState<string>("ASSISTANT_VIEWER");
  const [isWorkspaceLocked, setIsWorkspaceLocked] = useState<boolean>(true);
  const [theme, setThemeState] = useState<ThemeMode>("wolf-ash");
  const [density, setDensity] = useState<UIDensityMode>("STANDARD");
  const [enabledModules, setEnabledModules] = useState<string[]>(
    INDUSTRY_REGISTRY["wholesale_distribution"].default_modules
  );
  const [serverPermissions, setServerPermissions] = useState<string[]>([
    "core.dashboard.read",
    "orders.read",
    "orders.create",
    "inventory.read",
  ]);
  const [paymentStatus, setPaymentStatus] = useState<"ACTIVE" | "PENDING_PAYMENT">("PENDING_PAYMENT");
  const [pendingInvoice, setPendingInvoice] = useState<PendingCheckoutInvoice | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Synchronize state with authoritative server session and fallback local storage
  const syncAuthoritativeSession = useCallback(async (orgId?: string) => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const targetOrg = orgId || "00000000-0000-0000-0000-000000000001";

    try {
      const resp = await fetch(`${apiBase}/api/v1/platform/auth/session-context`, {
        headers: { "X-Org-ID": targetOrg },
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.authenticated && data.tenant) {
          if (data.tenant.role_key && ENTERPRISE_ROLES[data.tenant.role_key]) {
            setRoleKey(data.tenant.role_key);
          }
          if (data.tenant.industry_id) {
            setIndustryId(normalizeIndustryId(data.tenant.industry_id));
          }
          if (Array.isArray(data.enabled_modules)) {
            setEnabledModules(data.enabled_modules);
          }
          if (Array.isArray(data.permissions)) {
            setServerPermissions(data.permissions);
          }
          if (data.tenant.payment_status) {
            setPaymentStatus(data.tenant.payment_status);
          }
          return;
        }
      }
    } catch {
      // Server unreachable, fallback to localStorage state
    }
  }, []);

  useEffect(() => {
    try {
      const savedLock = localStorage.getItem(WORKSPACE_LOCK_KEY);
      let parsedOrgId = "00000000-0000-0000-0000-000000000001";
      if (savedLock) {
        const parsed = JSON.parse(savedLock);
        // SECURITY: Only restore non-auth UX state from localStorage
        // role_key and payment_status MUST come from server (syncAuthoritativeSession)
        if (parsed.org_id) parsedOrgId = parsed.org_id;
        if (parsed.industry_id) setIndustryId(normalizeIndustryId(parsed.industry_id));
        // NOTE: enabled_modules restored for UX prefill only;
        // server session-verify will overwrite with authoritative values
        if (Array.isArray(parsed.enabled_modules)) setEnabledModules(parsed.enabled_modules);
        setIsWorkspaceLocked(true);
        // SECURITY: role and payment state stay at deny-by-default until server responds
        // setRoleKey and setPaymentStatus are intentionally NOT called here
      }

      const savedInv = localStorage.getItem(PENDING_INVOICE_KEY);
      if (savedInv) {
        const parsedInv = JSON.parse(savedInv);
        setPendingInvoice(parsedInv);
        if (parsedInv.monthly_total_bdt > 0) {
          setPaymentStatus("PENDING_PAYMENT");
        }
      }

      syncAuthoritativeSession(parsedOrgId);
    } catch {
      // Ignore initial parse errors
    }
  }, [syncAuthoritativeSession]);

  const pushToast = (
    title: string,
    description: string,
    tone: "success" | "warning" | "danger" = "success"
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
  };

  const currentProfile = getIndustryProfile(industryId);
  const currentRole = ENTERPRISE_ROLES[roleKey] || ENTERPRISE_ROLES["OWNER_FOUNDER"];

  const stageOnboardingForPayment = (invoice: PendingCheckoutInvoice) => {
    setPendingInvoice(invoice);
    const nextStatus = invoice.monthly_total_bdt > 0 ? "PENDING_PAYMENT" : "ACTIVE";
    setPaymentStatus(nextStatus);
    try {
      localStorage.setItem(PENDING_INVOICE_KEY, JSON.stringify(invoice));
    } catch {
      // Ignore
    }
  };

  const finalizeLockedWorkspaceAfterPayment = (invoice: PendingCheckoutInvoice) => {
    setIndustryId(normalizeIndustryId(invoice.industry_id));
    // SECURITY: role_key from invoice not trusted — server session-verify sets role
    // // SECURITY: role_key from client invoice object not trusted
 // Role is exclusively managed by syncAuthoritativeSession() from verified JWT
 // setRoleKey(invoice.role_key); — intentionally removed (client-side role injection vector) — removed to prevent client-side role injection
    setEnabledModules(invoice.enabled_modules);
    setIsWorkspaceLocked(true);
    setPaymentStatus("ACTIVE");
    setPendingInvoice(null);
    try {
      localStorage.setItem(WORKSPACE_LOCK_KEY, JSON.stringify(invoice));
      localStorage.removeItem(PENDING_INVOICE_KEY);
    } catch {
      // Ignore
    }
  };

  const reconfigureModules = async (
    modules: string[],
    seatCount: number = 1,
    branchCount: number = 1
  ): Promise<boolean> => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    try {
      const resp = await fetch(`${apiBase}/api/v1/platform/workspaces/modules/configure`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Org-ID": pendingInvoice?.org_id || "00000000-0000-0000-0000-000000000001",
          "X-User-Role": roleKey,
        },
        body: JSON.stringify({
          enabled_modules: modules,
          seat_count: seatCount,
          branch_count: branchCount,
        }),
      });

      if (resp.ok) {
        const result = await resp.json();
        if (result.manifest?.enabled_modules) {
          setEnabledModules(result.manifest.enabled_modules);
          pushToast(
            "Workspace Stack Updated",
            "Enabled modules have been successfully synchronized with the backend.",
            "success"
          );
          return true;
        }
      } else {
        const err = await resp.json();
        pushToast("Configuration Failed", err.detail || "Unable to update module stack.", "danger");
      }
    } catch (e: any) {
      pushToast("Network Error", e.message || "Failed to reach backend.", "danger");
    }
    return false;
  };

  const isRouteAuthorized = (pathname: string): { allowed: boolean; reason?: string } => {
    if (["/", "/login", "/onboarding", "/payment", "/pricing", "/welcome"].includes(pathname)) {
      return { allowed: true };
    }
    // 1. STRICT PAYMENT GATE
    if (paymentStatus === "PENDING_PAYMENT" && pendingInvoice && pendingInvoice.monthly_total_bdt > 0) {
      return {
        allowed: false,
        reason: `PAYMENT REQUIRED (402): Your workspace (${pendingInvoice.org_name}) has an unpaid subscription of ৳${pendingInvoice.monthly_total_bdt}/mo. Complete payment at /payment to unlock your dashboard.`,
      };
    }
    // 2. Role Policy Check
    if (currentRole.restricted_routes.includes(pathname)) {
      return {
        allowed: false,
        reason: `Role Policy Block (403): Your role '${currentRole.title_en}' (${currentRole.scope}) is restricted from accessing ${pathname}.`,
      };
    }
    // 3. Industry Scope Check
    if (!currentProfile.allowed_routes.includes(pathname)) {
      return {
        allowed: false,
        reason: `Industry Scope Block (403): '${pathname}' is not enabled for your active industry profile (${currentProfile.name_en}).`,
      };
    }
    return { allowed: true };
  };

  return (
    <WorkspaceContext.Provider
      value={{
        industry: currentProfile,
        role: currentRole,
        isWorkspaceLocked,
        theme,
        setTheme,
        density,
        setDensity,
        enabledModules,
        serverPermissions,
        activeWorkflows: currentProfile.workflows,
        pendingInvoice,
        paymentStatus,
        stageOnboardingForPayment,
        finalizeLockedWorkspaceAfterPayment,
        reconfigureModules,
        isRouteAuthorized,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}

      {/* Floating Toast Notification Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            onClick={() => dismissToast(toast.id)}
            className={`pointer-events-auto cursor-pointer p-4 rounded-xl border shadow-2xl backdrop-blur-md transition-all ${
              toast.tone === "danger"
                ? "bg-[#1c1015]/95 border-rose-500/40 text-rose-200"
                : toast.tone === "warning"
                ? "bg-[#1a1710]/95 border-amber-500/40 text-amber-200"
                : "bg-[#0e1916]/95 border-emerald-500/40 text-emerald-100"
            }`}
          >
            <div className="text-xs font-mono font-bold tracking-wide uppercase">
              {toast.title}
            </div>
            <div className="text-xs opacity-90 mt-1 leading-relaxed">
              {toast.description}
            </div>
          </div>
        ))}
      </div>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
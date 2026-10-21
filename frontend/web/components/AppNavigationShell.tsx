"use client";

/**
 * frontend/web/components/AppNavigationShell.tsx
 * Production SaaS Navigation Shell with:
 * 1. Responsive Mobile Drawer / Hamburger Menu
 * 2. 3-Tier Modular Sidebar Separation (Global Core, Industry Workspace, Role Intelligence)
 * 3. Dual RBAC & Module Entitlement Lock Screen (Instant Block on unauthorized or disabled module routes)
 * 4. Working Read-Only Profile Popover & Session Logout Handler
 * 5. Clickable Brand Header with /logo.png & Tenant Context Breadcrumbs
 */

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Radio,
  Globe,
  ShieldCheck,
  Package,
  Compass,
  Rocket,
  ScanLine,
  Inbox,
  FileText,
  Users,
  Sun,
  Moon,
  Monitor,
  UserCircle2,
  LogOut,
  ChevronRight,
  Lock,
  ShieldAlert,
  Menu,
  X,
  Sliders,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";
import { useWorkspace, ThemeMode } from "@/lib/WorkspaceContext";

interface NavItem {
  href: string;
  module_id?: string;
  label_en: string;
  label_bn: string;
  icon: React.ComponentType<{ className?: string }>;
  section: "GLOBAL_CORE" | "INDUSTRY_STACK" | "ROLE_INTELLIGENCE";
}

export default function AppNavigationShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, toggleLang, t, user, clearSession } = useLanguage();
  const {
    industry,
    role,
    enabledModules,
    theme,
    setTheme,
    isRouteAuthorized,
    pushToast,
  } = useWorkspace();

  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const { session } = useLanguage();

  React.useEffect(() => {
    // 1. Unauthenticated user trying to access protected workspace -> Redirect to /login
    if (!session.logged_in && !["/", "/login"].includes(pathname)) {
      router.replace("/login");
      return;
    }
    // 2. Authenticated user with active locked session trying to visit '/' or '/login' -> Redirect to /dashboard
    if (session.logged_in && session.subscription_active && ["/", "/login", "/welcome"].includes(pathname)) {
      router.replace("/dashboard");
      return;
    }
    // 3. Authenticated user attempting to visit an unauthorized Role/Industry route -> Block & Redirect to /dashboard
    if (
      session.logged_in &&
      !["/", "/login", "/onboarding", "/payment", "/pricing", "/admin/payments"].includes(pathname)
    ) {
      const check = isRouteAuthorized(pathname);
      if (!check.allowed) {
        pushToast("AEGIS Instant Block (403)", check.reason || "Unauthorized route.", "danger");
        router.replace("/dashboard");
      }
    }
  }, [pathname, session.logged_in, session.subscription_active]);

  
  const isPublicFlow = [
    "/",
    "/login",
    "/onboarding",
    "/payment",
    "/pricing",
    "/welcome",
  ].includes(pathname);

  const cycleTheme = () => {
    const order: ThemeMode[] = ["wolf-ash", "midnight-slate", "platinum-light"];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("tw_workspace_theme", next);
    }
    pushToast(
      "Theme Updated",
      `Visual workspace theme switched to ${next.toUpperCase().replace("-", " ")}.`,
      "success"
    );
  };

  const handleSignOut = () => {
    clearSession();
    setAccountOpen(false);
    setMobileDrawerOpen(false);
    pushToast(
      "Signed Out Safely",
      "Your active tenant session has been terminated.",
      "warning"
    );
    router.push("/login");
  };

  // Dynamic Navigation Matrix bound to Industry Terminology, Module Stack & Role Scope
  const dynamicNavItems: NavItem[] = [
    // 1. Universal Global Features (Available across all tenants)
    {
      href: "/dashboard",
      module_id: "core.command_center",
      label_en: "Command Dashboard",
      label_bn: "কমান্ড ড্যাশবোর্ড",
      icon: LayoutDashboard,
      section: "GLOBAL_CORE",
    },
    {
      href: "/rag-chat",
      label_en: "Document AI (RAG)",
      label_bn: "ডকুমেন্ট এআই",
      icon: FileText,
      section: "GLOBAL_CORE",
    },

    // 2. Industry-Adaptive Stack Modules (Uses Locked Industry Terminology)
    {
      href: "/scanner",
      module_id: "ai.smart_memo_scanner",
      label_en: industry.terminology_en.orders,
      label_bn: industry.terminology_bn.orders,
      icon: ScanLine,
      section: "INDUSTRY_STACK",
    },
    {
      href: "/orders",
      module_id: "commerce.baki_ledger",
      label_en: industry.terminology_en.customers,
      label_bn: industry.terminology_bn.customers,
      icon: Inbox,
      section: "INDUSTRY_STACK",
    },
    {
      href: "/analytics",
      module_id: "commerce.inventory_stock",
      label_en: industry.terminology_en.inventory,
      label_bn: industry.terminology_bn.inventory,
      icon: Package,
      section: "INDUSTRY_STACK",
    },

    // 3. Role-Governed Market & Strategic Intelligence
    {
      href: "/terminal",
      label_en: "Live Market Terminal",
      label_bn: "লাইভ মার্কেট টার্মিনাল",
      icon: Radio,
      section: "ROLE_INTELLIGENCE",
    },
    {
      href: "/market-overview",
      label_en: "Import & Market Pulse",
      label_bn: "ইমপোর্ট ও বাজার দর",
      icon: Globe,
      section: "ROLE_INTELLIGENCE",
    },
    {
      href: "/trust-radar",
      label_en: industry.terminology_en.suppliers,
      label_bn: industry.terminology_bn.suppliers,
      icon: ShieldCheck,
      section: "ROLE_INTELLIGENCE",
    },
    {
      href: "/wolf-pack",
      module_id: "wholesale.dealer_credit",
      label_en: "Wolf Pack Group Buying",
      label_bn: "উলফ প্যাক গ্রুপ বায়িং",
      icon: Users,
      section: "ROLE_INTELLIGENCE",
    },
    {
      href: "/risk-simulator",
      label_en: "Capital Risk Shield",
      label_bn: "ক্যাপিটাল রিস্ক শিল্ড",
      icon: Compass,
      section: "ROLE_INTELLIGENCE",
    },
    {
      href: "/idea-validator",
      label_en: "Business Plan Builder",
      label_bn: "নতুন বিজনেস প্ল্যান",
      icon: Rocket,
      section: "ROLE_INTELLIGENCE",
    },
  ];

  const isModuleEnabledForRoute = (routePath: string): boolean => {
    const matched = dynamicNavItems.find((i) => i.href === routePath);
    if (!matched || !matched.module_id) return true;
    return enabledModules.includes(matched.module_id);
  };

  const visibleGlobalItems = dynamicNavItems.filter(
    (i) => i.section === "GLOBAL_CORE" && isRouteAuthorized(i.href).allowed
  );
  const visibleStackItems = dynamicNavItems.filter(
    (i) =>
      i.section === "INDUSTRY_STACK" &&
      isRouteAuthorized(i.href).allowed &&
      isModuleEnabledForRoute(i.href)
  );
  const visibleRoleIntelItems = dynamicNavItems.filter(
    (i) =>
      i.section === "ROLE_INTELLIGENCE" &&
      isRouteAuthorized(i.href).allowed &&
      isModuleEnabledForRoute(i.href)
  );

  // ==========================================================================
  // PUBLIC & ONBOARDING HEADER SHELL
  // ==========================================================================
  if (isPublicFlow) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <header className="h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md sticky top-0 z-50 px-6 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Trade Wolf OS"
                className="h-8 w-8 rounded-lg object-contain border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 shrink-0"
              />
              <div>
                <span className="font-mono font-bold tracking-tight text-sm md:text-base block leading-none">
                  TRADE WOLF <span className="text-sky-400">OS</span>
                </span>
                <span className="text-[9px] font-mono text-[var(--text-secondary)] tracking-wider block mt-0.5">
                  POWERED BY AEGIS-X-SENTINEL
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
              <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">
                {t("Overview", "ওভারভিউ")}
              </Link>
              <Link href="/onboarding" className="hover:text-[var(--text-primary)] transition-colors">
                {t("Pricing & Plans", "প্রাইসিং ও প্ল্যান")}
              </Link>
              <Link href="/dashboard" className="hover:text-[var(--text-primary)] transition-colors">
                {t("Dashboard", "ড্যাশবোর্ড")}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={cycleTheme}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono flex items-center gap-1.5 hover:border-sky-500/40 transition-colors"
              title="Switch Theme"
            >
              {theme === "platinum-light" ? (
                <Sun className="h-3.5 w-3.5 text-sky-500" />
              ) : theme === "midnight-slate" ? (
                <Monitor className="h-3.5 w-3.5 text-indigo-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-sky-400" />
              )}
            </button>

            <button
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono font-semibold hover:border-sky-500/40 transition-colors"
            >
              <span className={lang === "EN" ? "text-sky-400" : "opacity-50"}>EN</span>
              <span className="mx-1 opacity-30">/</span>
              <span className={lang === "BN" ? "text-sky-400" : "opacity-50"}>বাংলা</span>
            </button>

            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-xs font-medium transition-colors"
            >
              {t("Sign In", "লগইন")}
            </Link>
            <Link
              href="/onboarding"
              className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              {t("Get Started", "শুরু করুন")}
            </Link>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    );
  }

  // ==========================================================================
  // AUTHENTICATED WORKSPACE SHELL (WITH RBAC & MODULE LOCK GUARD)
  // ==========================================================================
  const routeCheck = isRouteAuthorized(pathname);
  const moduleEnabled = isModuleEnabledForRoute(pathname);
  const isAccessPermitted = routeCheck.allowed && moduleEnabled;

  // Reusable Sidebar Content for both Desktop Sticky Sidebar and Mobile Drawer
  const renderSidebarNavigation = (onNavigate?: () => void) => (
    <div className="p-4 space-y-5">
      {/* Clickable Brand Header */}
      <div className="flex items-center justify-between px-2">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <img
            src="/logo.png"
            alt="Trade Wolf OS"
            className="h-8 w-8 rounded-lg object-contain border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 shrink-0"
          />
          <div>
            <div className="font-mono font-bold text-sm leading-none">
              TRADE WOLF <span className="text-sky-400">OS</span>
            </div>
            <div className="text-[9px] font-mono text-[var(--text-secondary)] mt-1 tracking-wider">
              POWERED BY AEGIS-X-SENTINEL
            </div>
          </div>
        </Link>
      </div>

      {/* Read-Only Locked Tenant & Role Badge */}
      <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-sky-400">
          <span className="flex items-center gap-1">
            <Lock className="h-3 w-3" />
            {t("WORKSPACE", "ওয়ার্কস্পেস")}
          </span>
        </div>
        <div className="text-xs font-semibold truncate">
          {t(industry.name_en, industry.name_bn)}
        </div>
        <div className="text-[11px] font-mono text-emerald-400 truncate">
          {t(role.title_en, role.title_bn)}
        </div>
      </div>

      {/* Group 1: Global Core */}
      <div className="space-y-1">
        <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
          {t("Global Features", "গ্লোবাল ফিচারসমূহ")}
        </div>
        {visibleGlobalItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                active
                  ? "bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.label_en, item.label_bn)}</span>
            </Link>
          );
        })}
      </div>

      {/* Group 2: Enabled Industry Stack (Adapted to Industry Terminology) */}
      {visibleStackItems.length > 0 && (
        <div className="space-y-1">
          <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-sky-400">
            {t("Industry Workspace", "ইন্ডাস্ট্রি ওয়ার্কস্পেস")}
          </div>
          {visibleStackItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? "bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t(item.label_en, item.label_bn)}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Group 3: Role-Scoped Intelligence & B2B Network */}
      {visibleRoleIntelItems.length > 0 && (
        <div className="space-y-1">
          <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
            {t(
              `Role Access (${role.key.split("_")[0]})`,
              `রোল অ্যাক্সেস (${role.title_bn})`
            )}
          </div>
          {visibleRoleIntelItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? "bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t(item.label_en, item.label_bn)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sticky Sidebar */}
      <aside className="w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] hidden lg:flex flex-col justify-between sticky top-0 h-screen overflow-y-auto">
        {renderSidebarNavigation()}

        {/* Sidebar Footer Security Status */}
        <div className="p-4 border-t border-[var(--border-subtle)] text-[11px] font-mono space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">TENANT ISOLATION</span>
            <span className="text-emerald-400 font-semibold">ENFORCED</span>
          </div>
          <div className="text-[10px] text-[var(--text-secondary)] truncate">
            {user.orgName}
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer Menu */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] h-full overflow-y-auto flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-end p-3 border-b border-[var(--border-subtle)]">
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarNavigation(() => setMobileDrawerOpen(false))}
            </div>
            <div className="p-4 border-t border-[var(--border-subtle)] text-[11px] font-mono">
              <span className="text-emerald-400">AEGIS-X-SENTINEL ACTIVE</span>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Operational Header */}
        <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs truncate">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <span className="font-semibold text-[var(--text-primary)] truncate">
              {user.orgName}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
            <span className="text-[var(--text-secondary)] truncate">
              {t(industry.name_en, industry.name_bn)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Theme Switcher */}
            <button
              onClick={cycleTheme}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono flex items-center gap-1.5 hover:border-sky-500/40 transition-colors"
              title="Switch Theme"
            >
              {theme === "platinum-light" ? (
                <Sun className="h-3.5 w-3.5 text-sky-500" />
              ) : theme === "midnight-slate" ? (
                <Monitor className="h-3.5 w-3.5 text-indigo-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-sky-400" />
              )}
            </button>

            {/* EN / বাংলা Toggle */}
            <button
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono font-semibold hover:border-sky-500/40 transition-colors"
            >
              <span className={lang === "EN" ? "text-sky-400" : "opacity-50"}>EN</span>
              <span className="mx-1 opacity-30">/</span>
              <span className={lang === "BN" ? "text-sky-400" : "opacity-50"}>বাংলা</span>
            </button>

            {/* Account Profile Popover */}
            <div className="relative">
              <button
                onClick={() => setAccountOpen(!accountOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-sky-500/40 text-xs transition-colors"
              >
                <UserCircle2 className="h-4 w-4 text-sky-400" />
                <span className="hidden sm:inline font-medium">{user.name}</span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl p-4 z-50 space-y-3 text-xs">
                  <div className="border-b border-[var(--border-subtle)] pb-3 space-y-1">
                    <div className="font-bold text-sm">{user.name}</div>
                    <div className="text-[var(--text-secondary)] font-mono text-[11px]">
                      {user.email}
                    </div>
                  </div>

                  <div className="space-y-2 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Organization:</span>
                      <span className="font-semibold">{user.orgName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Industry:</span>
                      <span className="text-sky-400">
                        {t(industry.name_en, industry.name_bn)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Role:</span>
                      <span className="text-emerald-400">
                        {t(role.title_en, role.title_bn)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <Link
                      href="/onboarding"
                      onClick={() => setAccountOpen(false)}
                      className="text-sky-400 hover:underline font-mono text-[11px] flex items-center gap-1"
                    >
                      <Sliders className="h-3 w-3" />
                      {t("Manage Plan", "প্ল্যান আপগ্রেড")}
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center gap-1 text-rose-400 hover:underline font-mono text-[11px]"
                    >
                      <LogOut className="h-3 w-3" />
                      {t("Sign Out", "লগআউট")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Strict Dual RBAC & Module Lock Enforcement Screen */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {!isAccessPermitted ? (
            <div className="my-16 max-w-lg mx-auto rounded-2xl border border-rose-500/40 bg-[var(--bg-surface)] p-8 text-center space-y-4 shadow-2xl">
              <ShieldAlert className="h-10 w-10 text-rose-400 mx-auto" />
              <h2 className="text-xl font-bold">
                {!routeCheck.allowed
                  ? t(
                      "Access Blocked by Role / Industry Policy (403)",
                      "রোল বা ইন্ডাস্ট্রি পলিসি দ্বারা অ্যাক্সেস সংরক্ষিত (403)"
                    )
                  : t(
                      "Module Not Enabled in Your Plan",
                      "এই মডিউলটি আপনার বর্তমান প্ল্যানে চালু নেই"
                    )}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-mono">
                {!routeCheck.allowed
                  ? routeCheck.reason
                  : t(
                      "This workspace feature was unchecked during your stack setup. You can enable it anytime from the Plan Configurator.",
                      "অনবোর্ডিংয়ের সময় এই মডিউলটি বাদ দেওয়া হয়েছিল। আপনি চাইলে প্ল্যান কনফিগারার থেকে এটি সক্রিয় করতে পারেন।"
                    )}
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-xl bg-sky-500 text-slate-950 font-semibold text-xs"
                >
                  {t("Return to Dashboard", "ড্যাশবোর্ডে ফিরে যান")}
                </Link>
                {!moduleEnabled && (
                  <Link
                    href="/onboarding"
                    className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-mono"
                  >
                    {t("Enable Module →", "মডিউল চালু করুন →")}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
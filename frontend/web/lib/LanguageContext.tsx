"use client";

/**
 * frontend/web/lib/LanguageContext.tsx
 * Hybrid Enterprise Bilingual Dictionary & Translator (EN default / BN toggle).
 * Supports BOTH legacy dictionary property access (e.g., t.term_title, t.sales_title, t.over_cap)
 * AND function call translation (e.g., t("English Text", "বাংলা টেক্সট")) with zero TypeScript errors.
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type LanguageCode = "EN" | "BN";

export const TEXT = {
  EN: {
    menu_command: "Dashboard",
    menu_terminal: "Live Market",
    menu_overview: "Import & Market Pulse",
    menu_radar: "Verified Suppliers",
    menu_analysis: "Sales & Stock Analytics",
    menu_risk: "Capital Risk Shield",
    menu_validator: "Business Plan Builder",
    menu_scanner: "Add Stock & Sales",
    menu_ledger: "Orders & Customer Dues",
    menu_rag: "Document AI",

    term_title: "Live Market Terminal",
    term_cap: "Real-time wholesale price tracking and retail arbitrage scanner.",
    vol_title: "Market Activity",
    sentiment_title: "Buyer Demand",
    margin_title: "Avg. Net Margin",
    tab_gainers: "High Demand Items",
    tab_losers: "Slow Moving Stock",
    tab_arbitrage: "Retail vs Wholesale Spread",
    btn_scrape: "Sync Live Market Prices",
    msg_success: "Market prices synced from live database.",

    over_title: "Market & Import Overview",
    over_cap: "Live inventory valuation and global import exchange indicators.",

    scan_title: "Add Stock & Sales",
    scan_cap: "Upload paper memos, record voice notes, or log stock entries directly to database.",

    sales_title: "Customer Orders & Dues Ledger",
    sales_cap: "Manage orders, deduct stock automatically, and track customer receivables.",
    sales_record: "Order Entry",
    sales_info: 'Example: "Sold 5 units of Miniket 25kg to Rahim Store at 1850 tk"',
    btn_process_sale: "Record Transaction",
    sales_ledger: "Customer Dues Ledger",
  },
  BN: {
    menu_command: "ড্যাশবোর্ড",
    menu_terminal: "লাইভ মার্কেট",
    menu_overview: "ইমপোর্ট ও বাজার দর",
    menu_radar: "ভেরিফায়েড সাপ্লায়ার",
    menu_analysis: "বিক্রি ও স্টক রিপোর্ট",
    menu_risk: "ক্যাপিটাল রিস্ক শিল্ড",
    menu_validator: "নতুন বিজনেস প্ল্যান",
    menu_scanner: "স্টক ও বিক্রি এন্ট্রি",
    menu_ledger: "অর্ডার ও বাকির খাতা",
    menu_rag: "ডকুমেন্ট এআই",

    term_title: "লাইভ মার্কেট টার্মিনাল",
    term_cap: "পাইকারি বাজারের লাইভ দর এবং খুচরা বনাম পাইকারি দামের তুলনা।",
    vol_title: "বাজারের গতিপ্রকৃতি",
    sentiment_title: "ক্রেতাদের চাহিদা",
    margin_title: "গড় মুনাফা",
    tab_gainers: "বেশি চাহিদার পণ্য",
    tab_losers: "কম চলমান পণ্য",
    tab_arbitrage: "পাইকারি বনাম খুচরা পার্থক্য",
    btn_scrape: "লাইভ বাজার দর সিঙ্ক করুন",
    msg_success: "লাইভ ডাটাবেজ থেকে বাজার দর আপডেট হয়েছে।",

    over_title: "মার্কেট ও ইমপোর্ট ওভারভিউ",
    over_cap: "আপনার বর্তমান স্টক ভ্যালু এবং গ্লোবাল ডলার/ইমপোর্ট ইন্ডিকেটর।",

    scan_title: "স্টক ও বিক্রি এন্ট্রি",
    scan_cap: "মেমোর ছবি, ভয়েস নোট অথবা টেক্সট দিয়ে সরাসরি ডাটাবেজে স্টক ও বিক্রি যোগ করুন।",

    sales_title: "অর্ডার ও কাস্টমার বাকির খাতা",
    sales_cap: "সহজে বেচাকেনা রেকর্ড করুন এবং কাস্টমারের বকেয়া হিসাব রাখুন।",
    sales_record: "নতুন অর্ডার এন্ট্রি",
    sales_info: 'উদাহরণ: "রহিম স্টোরকে ১৮৫০ টাকা দরে ৫ বস্তা মিনিকেট চাল দিলাম"',
    btn_process_sale: "অর্ডার সেভ করুন",
    sales_ledger: "কাস্টমারের বাকির খাতা",
  },
} as const;

export type TranslationKeys = {
  [K in keyof typeof TEXT.EN]: string;
};

export type HybridTranslator = ((enText: string, bnText?: string) => string) &
  TranslationKeys &
  Record<string, string>;

export interface SessionState {
  logged_in: boolean;
  username: string;
  email: string;
  org_id: string;
  org_name: string;
  industry_id: string;
  role_key: string;
  subscription_active: boolean;
  token?: string;
}

export interface UserSession {
  name: string;
  email: string;
  orgName: string;
  roleTitle: string;
  isVerified: boolean;
}

interface LanguageContextValue {
  language: LanguageCode;
  lang: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  setLang: (lang: LanguageCode) => void;
  toggleLang: () => void;
  t: HybridTranslator;
  session: SessionState;
  saveSession: (session: SessionState) => void;
  clearSession: () => void;
  user: UserSession;
  setUser: React.Dispatch<React.SetStateAction<UserSession>>;
}

const STORAGE_KEY = "tradewolf_session_cache_v2";
const LANG_KEY = "tradewolf_language_v2";

function buildHybridTranslator(lang: LanguageCode): HybridTranslator {
  const dict = TEXT[lang];
  const fn = (enText: string, bnText?: string): string => {
    if (bnText !== undefined) {
      return lang === "EN" ? enText : bnText;
    }
    return (dict as Record<string, string>)[enText] ?? enText;
  };
  return Object.assign(fn, dict) as HybridTranslator;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("EN");
  const [session, setSessionState] = useState<SessionState>({
    logged_in: true,
    username: "Tashfin Yousuf",
    email: "founder@tradewolf.io",
    org_id: "org-prod-bd-01",
    org_name: "Xenon AI",
    industry_id: "3_wholesale_distribution",
    role_key: "OWNER_FOUNDER",
    subscription_active: true,
  });

  const [user, setUser] = useState<UserSession>({
    name: "Tashfin Yousuf",
    email: "founder@tradewolf.io",
    orgName: "Xenon AI",
    roleTitle: "Founder / Owner",
    isVerified: true,
  });

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY) as LanguageCode | null;
      if (savedLang === "EN" || savedLang === "BN") {
        setLanguageState(savedLang);
      }
      const savedSession = localStorage.getItem(STORAGE_KEY);
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && typeof parsed.logged_in === "boolean") {
          setSessionState(parsed);
          setUser({
            name: parsed.username || "User",
            email: parsed.email || "",
            orgName: parsed.org_name || "Organization",
            roleTitle: parsed.role_key || "MEMBER",
            isVerified: Boolean(parsed.subscription_active),
          });
        }
      }
    } catch {
      // Ignore storage access errors in SSR/restricted contexts
    }
  }, []);

  const setLanguage = (nextLang: LanguageCode) => {
    setLanguageState(nextLang);
    try {
      localStorage.setItem(LANG_KEY, nextLang);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => {
    setLanguage(language === "EN" ? "BN" : "EN");
  };

  const saveSession = (newSession: SessionState) => {
    setSessionState(newSession);
    setUser({
      name: newSession.username,
      email: newSession.email,
      orgName: newSession.org_name,
      roleTitle: newSession.role_key,
      isVerified: newSession.subscription_active,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
    } catch {
      // Ignore
    }
  };

  const clearSession = () => {
    const loggedOut: SessionState = {
      logged_in: false,
      username: "",
      email: "",
      org_id: "",
      org_name: "",
      industry_id: "1_mudi_retail",
      role_key: "ASSISTANT_VIEWER",
      subscription_active: false,
    };
    setSessionState(loggedOut);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedOut));
    } catch {
      // Ignore
    }
  };

  const translator = useMemo(() => buildHybridTranslator(language), [language]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        lang: language,
        setLanguage,
        setLang: setLanguage,
        toggleLang,
        t: translator,
        session,
        saveSession,
        clearSession,
        user,
        setUser,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    const fallbackT = buildHybridTranslator("EN");
    return {
      language: "EN",
      lang: "EN",
      setLanguage: () => {},
      setLang: () => {},
      toggleLang: () => {},
      t: fallbackT,
      session: {
        logged_in: true,
        username: "Tashfin Yousuf",
        email: "founder@tradewolf.io",
        org_id: "org-prod-bd-01",
        org_name: "Xenon AI",
        industry_id: "3_wholesale_distribution",
        role_key: "OWNER_FOUNDER",
        subscription_active: true,
      },
      saveSession: () => {},
      clearSession: () => {},
      user: {
        name: "Tashfin Yousuf",
        email: "founder@tradewolf.io",
        orgName: "Xenon AI",
        roleTitle: "OWNER_FOUNDER",
        isVerified: true,
      },
      setUser: () => {},
    };
  }
  return ctx;
}
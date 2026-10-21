/**
 * frontend/web/app/layout.tsx
 * Root Layout featuring Premium Silicon Valley Typography:
 * - Plus Jakarta Sans (Modern ChatGPT / Gemini / Linear UI & prose font)
 * - JetBrains Mono (TradingView-grade financial tabular numbers & telemetry)
 * - Hind Siliguri (Crisp, authentic Bengali script rendering)
 */

import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import React from "react";
import { LanguageProvider } from "@/lib/LanguageContext";
import { WorkspaceProvider } from "@/lib/WorkspaceContext";
import AppNavigationShell from "@/components/AppNavigationShell";
import PWARegister from "@/components/PWARegister";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0b0d12",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Trade Wolf OS | Digital Business Operating System",
  description:
    "Industry-adaptive Business Operating System with governed AI and AEGIS-X-SENTINEL security.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Trade Wolf OS",
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="wolf-ash"
      className={`${jakartaSans.variable} ${jetbrainsMono.variable} ${hindSiliguri.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var saved = localStorage.getItem("tw_workspace_theme") || localStorage.getItem("tw_theme") || "wolf-ash";
                document.documentElement.setAttribute("data-theme", saved);
              } catch (e) {}
            `,
          }}
        />
      </head>
      
      <body className="antialiased selection:bg-sky-500/20 selection:text-sky-400">
        <PWARegister />
        <LanguageProvider>
          <WorkspaceProvider>
            <AppNavigationShell>{children}</AppNavigationShell>
          </WorkspaceProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
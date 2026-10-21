"use client";

/**
 * frontend/web/components/PWARegister.tsx
 * Registers the Level 2 PWA Service Worker (/sw.js) on client mount.
 */

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Silent fallback if service worker registration is restricted in local dev
        });
    }
  }, []);

  return null;
}
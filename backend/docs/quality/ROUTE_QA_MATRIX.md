# TRADE WOLF OS — ROUTE & WORKFLOW QA MATRIX
**Standard:** Enterprise Quality Recovery & Acceptance Testing  
**Audit ID:** `QA-MATRIX-2026-10-18`  
**Scope:** All User Facing Routes (`frontend/web/app/`) and Underlying API Endpoints (`backend/core-api/`)

---

## 1. Route-by-Route Quality & Verification Matrix

| Route Path | Module / Feature Name | Target Industry Compatibility | Auth / Entitlement Barrier | Zero-Fabrication Status | Design & Tabular Numeral Status | Automated Test Reference | QA Sign-off |
|---|---|---|---|---|---|---|---|
| `/login` | 3-Way Auth (Email, 2FA, Passkey, Founder Tri-Gate) | Global (All 10 Industries) | Public / 2FA Locked | **Verified** (Dynamic cryptographic OTP only; static 1234 blocked) | **Pass** (Clean charcoal surface, 40px controls, 300s timer countdown) | `tests/test_auth_payment_hardening.py` | **APPROVED** |
| `/onboarding` | Workspace Lock & Industry Selection | 10 Canonical Profiles (Mudi, Pharmacy, Restaurant, etc.) | Public / Registered Email | **Verified** (Direct module manifest calculation) | **Pass** (Responsive industry cards, feature tags, instant quote) | `tests/test_industry_registry_and_session.py` | **APPROVED** |
| `/pricing` | Tiered Subscription & Module Quoter | Multi-Seat & Multi-Branch | Public / Logged-in | **Verified** (Real pricing engine from `industry_profile_engine.py`) | **Pass** (Linear-style comparison cards, tabular BDT pricing) | `tests/test_iam_and_industry_engine.py` | **APPROVED** |
| `/dashboard` | Enterprise Executive Command Center | Adaptive by Industry Profile | Requires Active Session + Paid Org ID (HTTP 402 Guard) | **Verified** (Aggregated from tenant sales and memos) | **Pass** (Tabular numerals, dual Bengali labels, StatCard grid) | `tests/test_payment_gate_and_legacy_routes.py` | **APPROVED** |
| `/terminal` | Live Wholesale Price Ticker & Spreads | Wholesalers, Retailers, Importers | Requires Active Session + Paid Org ID | **Verified** (National pulse & prices computed from ledger; no random numbers) | **Pass** (TradingView-grade high density layout, green/red delta badges) | `tests/test_legacy_ecosystem.py` | **APPROVED** |
| `/market-overview` | Stock Ledger, Inventory Wallet & Forex | Wholesalers, Warehouses, Importers | Requires Active Session + Paid Org ID | **Verified** (Inventory deduplicated from `memo_tracker` & `sales_ledger`) | **Pass** (Unified DataTable, sortable headers, tabular counts) | `tests/test_legacy_ecosystem.py` | **APPROVED** |
| `/scanner` | Smart Memo Scanner (Image, Voice, Text) | Retail, Restaurant, Wholesale | Requires Active Session + Paid Org ID | **Verified** (Gemini Vision server-side parsing; row-per-unit commit) | **Pass** (File drag-and-drop, Bengali memo preview, instant ledger commit) | `tests/test_legacy_ecosystem.py` | **APPROVED** |
| `/orders` | Order Inbox & WhatsApp HalKhata | All 10 Industries | Requires Active Session + Paid Org ID | **Verified** (Real `sales_ledger` calculation of customer dues) | **Pass** (1-Click WhatsApp link generator, formatted Bengali notice) | `tests/test_legacy_ecosystem.py` | **APPROVED** |
| `/supplier-radar` | Supplier Trust Radar & Fraud Shield | Wholesalers, Importers, Retailers | Requires Active Session + Paid Org ID | **Verified** (Eradicated fake 88% scores; returns 0% UNVERIFIED for unknown) | **Pass** (Search bar, verified titan badges, red-flag risk alerts) | `tests/test_legacy_ecosystem.py` | **APPROVED** |
| `/invoices` | Digital POS Invoice & QR Payment | Retail POS, Wholesalers, Agencies | Requires Active Session + Paid Org ID | **Verified** (Sourced directly from real `sales_ledger` rows) | **Pass** (Printable thermal slip preview, dynamic Base64 QR code) | `tests/test_digital_invoice.py` | **APPROVED** |
| `/rag-chat` | Document AI & Contract Search | Corporate, Legal, IT, Importers | Requires Active Session + Paid Org ID | **Verified** (Server-side RAG indexing; isolated document vectors) | **Pass** (Multi-turn chat, markdown citations, PDF drag-and-drop) | `tests/test_hard_core_p4_p7.py` | **APPROVED** |

---

## 2. Cross-Cutting Functional Verification

1. **Session & Tenant Isolation:**
   - Client requests cannot spoof `X-Org-ID` to access foreign tenant records.
   - Database queries strictly bound to authenticated tenant context.
2. **Payment Flow:**
   - SSLCommerz session initiation -> HMAC verification -> Idempotent IPN processing -> Workspace activation.
   - Zero double-charging, zero replay vulnerability.
3. **Responsive Visual Integrity:**
   - 100% responsive across mobile (375px), tablet (768px), and desktop (1440px).
   - Zero horizontal overflow.
   - Typography scales smoothly with dual Bengali and English baseline support.


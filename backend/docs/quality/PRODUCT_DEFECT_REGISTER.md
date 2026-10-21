# Trade Wolf OS — Product Defect & Quality Register (Phase 0 Baseline)

**Document Version:** 1.0.0-PROD-RECOVERY  
**Status:** ACTIVE BASELINE AUDIT  
**Date:** 2026-10-18  
**Audit Standard:** Master Directive & Non-Negotiable Reality Rules  

---

## 1. Executive Summary

This register catalogs all architectural, security, data-integrity, and UI/UX defects identified during the Phase 0 deep code and runtime inspection of Trade Wolf OS across `backend/core-api`, `frontend/web`, and `legacy-streamlit-mvp`.

Every defect listed here includes reproduction steps, observed vs expected behavior, data integrity implications, remediation plan, and the automated/manual test required to verify resolution.

---

## 2. Defect Inventory

### DEFECT-AUTH-001: OTP Lifespan, Attempt Throttling & Security Audit
- **Category:** Authentication & Identity Integrity (Security Track)
- **Location:** `backend/core-api/routes/platform_core_routes.py` (`_DYNAMIC_OTP_CHALLENGES`, `/auth/verify-otp`, Tri-Gate Founder flow)
- **Reproduction Steps:**
  1. Trigger dynamic OTP dispatch for 2FA or Founder login.
  2. Inspect storage dictionary and expiry mechanics.
  3. Attempt brute force with incorrect 6-digit codes.
- **Expected Behavior:** OTP must strictly expire within 5 minutes (300 seconds), enforce a maximum of 3 failed attempts before invalidation, reject rapid consecutive resends, and never leak in response payloads or logs.
- **Observed Behavior:** Dynamic OTP is in-memory and partially throttled, but lacks explicit per-IP/account rate-limit locking and standardized audit emission upon repeated invalid attempts.
- **Security Implication:** Potential brute force risk on 6-digit codes if max attempt lockout is not strictly enforced.
- **Fix Required:** Add strict 3-attempt lockout with immediate revocation, 300s TTL verification, and cryptographic audit log emission on failure.
- **Verification Test:** `test_otp_max_three_attempts_lockout` and `test_otp_expired_after_ttl`.

---

### DEFECT-PAY-002: Payment Webhook Signature & Idempotent Entitlement Lifecycle
- **Category:** Billing & Entitlement Integrity (Security & Functional Track)
- **Location:** `backend/core-api/routes/platform_core_routes.py` (`/billing/sslcommerz-ipn`, `/billing/confirm-payment`)
- **Reproduction Steps:**
  1. POST duplicate transaction payloads to `/billing/sslcommerz-ipn`.
  2. POST invalid HMAC signature payloads.
  3. Inspect subscription entitlement transitions in `tenant_workspaces`.
- **Expected Behavior:** IPN must verify HMAC-SHA256 signature using the server-side store secret, process webhooks idempotently (duplicate transactions ignored without double-crediting), and only activate modules after verified payment confirmation.
- **Observed Behavior:** HMAC signature verification is present, but replay duplicate handling requires strict database transaction uniqueness checks to prevent race conditions during network retries.
- **Security Implication:** Financial manipulation or double-fulfillment if webhooks are replayed concurrently.
- **Fix Required:** Enforce unique constraint on `payment_id` / `val_id` in database transaction, and log payment audits to immutable ledger.
- **Verification Test:** `test_sslcommerz_ipn_hmac_replay_idempotency` and `test_unverified_payment_denies_entitlement`.

---

### DEFECT-DATA-003: Fabricated Macro Market Pulse & Simulated Sentiment
- **Category:** Data Provenance & Integrity (Zero Fake Data Track)
- **Location:** `backend/core-api/domain/market_data_engine.py` (`get_national_market_pulse`)
- **Reproduction Steps:**
  1. Call `get_national_market_pulse()`.
  2. Inspect values: `random.uniform(1.2, 4.5)` generates fake volatility, market volume, active wholesalers, and sentiment ("🔥 Bullish").
- **Expected Behavior:** Macro data must either come from verified database records or live external aggregators. If live telemetry is unavailable, it must state `"status": "UNAVAILABLE"` with transparent source attribution and timestamp.
- **Observed Behavior:** Randomly generated fluctuations masquerading as real-time market data.
- **Data Integrity Implication:** High risk of misleading business owners relying on market sentiment for inventory procurement.
- **Fix Required:** Replace random simulation with real database metrics derived from `sales_ledger` and `memo_tracker`, or provide an explicit "Oracle Disconnected / Historical Benchmark" indicator with provenance timestamp.
- **Verification Test:** `test_market_pulse_never_uses_random` and `test_market_pulse_explicit_provenance_metadata`.

---

### DEFECT-DATA-004: Static Mock Gainers & Losers masquerading as Live Terminal
- **Category:** Data Provenance & Integrity (Zero Fake Data Track)
- **Location:** `backend/core-api/domain/market_data_engine.py` (`get_live_market_terminal_snapshot`)
- **Reproduction Steps:**
  1. Call `GET /api/v1/market/terminal`.
  2. Inspect `gainers` and `losers` lists.
- **Expected Behavior:** Gainers, losers, and price changes must be derived from actual recorded entries in `memo_tracker` and `price_history`. If scan records are insufficient, return `"status": "INSUFFICIENT_SCAN_DATA"` with transparent explanation.
- **Observed Behavior:** Hardcoded static lists ("AirPods Pro 2", "MagSafe Battery Pack") with hardcoded 24h percentage deltas ("+15.2%", "-18.2%").
- **Data Integrity Implication:** Misleading price trends presented to wholesale and retail operators.
- **Fix Required:** Dynamically compute top movers from `memo_tracker` price variations and timestamped price histories. Label benchmark references clearly.
- **Verification Test:** `test_market_terminal_gainers_losers_dynamic_provenance`.

---

### DEFECT-DATA-005: Fabricated Supplier Trust Scores on Unmatched Search
- **Category:** Data Integrity & SME Guardian (Security & Trust Track)
- **Location:** `backend/core-api/domain/market_data_engine.py` (`get_supplier_trust_radar`)
- **Reproduction Steps:**
  1. Call `GET /api/v1/suppliers/trust-radar?search=NonExistentScamShop`.
  2. Inspect response line 380: returns `"trust_score": "🟢 88%"`, `"Verified merchant history"`.
- **Expected Behavior:** If a searched merchant has no verified ledger records or memo transactions in the database, return `found: False`, `trust_score: null`, with explicit warning: "No verified transaction history or memo records found for this merchant. Exercise caution."
- **Observed Behavior:** Fabricates an 88% green trust score for any non-existent searched merchant.
- **Data Integrity Implication:** Critical hazard — business owners could trust fraudulent suppliers based on a fake 88% verified rating.
- **Fix Required:** Remove simulated fallback for searched queries; return explicit unverified status with 0 recorded transactions.
- **Verification Test:** `test_unmatched_supplier_returns_unverified_warning`.

---

### DEFECT-DATA-006: Hardcoded ROI Metrics in `ai-saved-you` & Sample Digital Invoice
- **Category:** Business Logic Integrity (Functional Parity Track)
- **Location:** `backend/core-api/routes/business_routes.py` (`get_ai_saved_metrics`, `get_digital_invoice_view`)
- **Reproduction Steps:**
  1. Request `GET /api/v1/business/ai-saved-you`.
  2. Request `GET /api/v1/business/sales/invoices/{id}/digital`.
- **Expected Behavior:** Metrics must be calculated from the tenant's actual `sales_ledger` and `memo_tracker` data. Digital invoices must retrieve actual items and amounts for the given `invoice_id`.
- **Observed Behavior:** Returns hardcoded 42.5 hours and 85,000 BDT; returns mock "Xenon AI" invoice payload regardless of `invoice_id`.
- **Data Integrity Implication:** Prevents business owners from seeing their actual financial recovery and generates fake receipts.
- **Fix Required:** Connect `ai-saved-you` to real database calculations, and connect `/sales/invoices/{id}/digital` to live sales ledger records.
- **Verification Test:** `test_ai_saved_metrics_derived_from_db` and `test_digital_invoice_queries_real_record`.

---

### DEFECT-UI-007: Typography Tokens, Tabular Numerals & Design System Uniformity
- **Category:** Product Design & Accessibility (Design Standard Track)
- **Location:** `frontend/web/app/` across all pages and components
- **Reproduction Steps:**
  1. Inspect typography scale, control heights, and border radius across login, dashboard, terminal, and settings.
  2. Inspect financial numbers rendering (lack of tabular numeral enforcement creates layout jitter during refreshes).
  3. Inspect contrast ratios and Bengali conjunct font rendering.
- **Expected Behavior:** Strict design system following "Precision Commerce Terminal" guidelines:
  - English: Inter / Geist Sans with `font-feature-settings: "tnum"` for numbers.
  - Bengali: Hind Siliguri / Noto Sans Bengali with verified conjunct baseline alignment.
  - Controls: Height ~40px, border-radius 6-10px, restrained palette (charcoal, slate, warm white, single brand accent).
  - Explicit empty, loading, error, and stale-data states on all tables and widgets.
- **Observed Behavior:** Inconsistent control heights, missing tabular numerals on several tables, and raw fallback values on terminal widgets.
- **Fix Required:** Create comprehensive design token system in `docs/quality/DESIGN_SYSTEM.md` and enforce across components.
- **Verification Test:** Browser-based visual audit at desktop (1440px), tablet (768px), and mobile (375px) viewports with zero layout shift.


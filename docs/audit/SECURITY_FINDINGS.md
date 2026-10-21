# docs/audit/SECURITY_FINDINGS.md
# Comprehensive Security Audit Findings (SEC-AUTH-001 to SEC-AI-010)

## Overview
This document records the 10 proven security vulnerabilities identified during the Stage A Code Audit, together with their technical risk analysis, root cause evidence, exploitability, and remediation specifications.

---

### SEC-AUTH-001: Static Hardcoded '1234' OTP Backdoor
- **Severity:** CRITICAL
- **File & Lines:** `backend/core-api/routes/legacy_ecosystem_routes.py` (L104, L236, L240–L244)
- **Vulnerability:** The `/api/v1/auth/verify-otp` route verified accounts using `if payload.otp != "1234"` and issued authentic JWT access tokens upon submission of `"1234"`.
- **Exploit Scenario:** Any attacker could register or claim any email address and supply `"1234"` to generate valid bearer credentials.
- **Remediation:** Remove hardcoded check. Reject `"1234"` with HTTP 400/403. Require cryptographically random dynamic 6-digit OTP verified against an expiring challenge store.

---

### SEC-AUTH-002: Dynamic OTP Dispatch Preview Leaked in Public HTTP Response
- **Severity:** CRITICAL
- **File & Lines:** `backend/core-api/routes/platform_core_routes.py` (L465–L474)
- **Vulnerability:** Login responses returned `{"dynamic_otp_dispatch_preview": dynamic_otp}` in the JSON payload sent back to the browser.
- **Exploit Scenario:** An attacker observing network responses or intercepted HTTP traffic could obtain the 2FA token directly without access to the user's phone or email.
- **Remediation:** Completely excise `dynamic_otp_dispatch_preview` from HTTP responses. In testing environments, store dispatched OTPs in an isolated test fixture notification sink.

---

### SEC-IAM-003: Cross-Tenant Authorization Bypass via Client Header Spoofing (IDOR)
- **Severity:** CRITICAL
- **File & Lines:** `backend/core-api/middleware/auth_middleware.py` (L77–L88), `business_routes.py` (L53, L76, L86, L106, L137, L152)
- **Vulnerability:** Middleware accepted arbitrary client `X-Org-ID` headers without bearer token verification and assigned them `SYSTEM_WORKER` status. Business endpoints trusted `x_org_id = Header(default=DEFAULT_ORG_ID)`.
- **Exploit Scenario:** A tenant could spoof another company's UUID in the `X-Org-ID` header to read invoices, approve transactions, and alter financial metrics.
- **Remediation:** Disallow unauthenticated `X-Org-ID` headers. Require verified JWT tokens; extract `org_id` strictly from token claims; return 403 Forbidden on tenant context mismatch.

---

### SEC-PAY-004: Synchronous Simulated Payment Auto-Verification (Payment Gate Bypass)
- **Severity:** CRITICAL
- **File & Lines:** `backend/core-api/routes/platform_core_routes.py` (L705–L765), `frontend/web/app/payment/page.tsx` (L85)
- **Vulnerability:** `/api/v1/platform/billing/sslcommerz-init-and-verify` synchronously generated a mock `val_id`, recorded status as `VERIFIED`, and unlocked workspaces to `ACTIVE` in a single unverified client call.
- **Exploit Scenario:** Users clicking the SSLCommerz payment button gained instant subscription access without paying or routing through gateway settlements.
- **Remediation:** Decouple checkout initiation (`/billing/sslcommerz-init`, status `PENDING`) from asynchronous gateway IPN verification (`/billing/sslcommerz-ipn`), requiring valid cryptographic signature and amount validation.

---

### SEC-IAM-005: Client-Side Authorization & LocalStorage State Dependency
- **Severity:** HIGH
- **File & Lines:** `frontend/web/lib/WorkspaceContext.tsx` (L257–L403), `LanguageContext.tsx`
- **Vulnerability:** Role keys, payment status (`ACTIVE`), and module authorizations were stored and evaluated directly from browser `localStorage`.
- **Exploit Scenario:** Any user opening browser Developer Tools could modify `localStorage.setItem("tw_active_role", "OWNER_FOUNDER")` and `paymentStatus: "ACTIVE"` to bypass frontend gates.
- **Remediation:** Server-side authoritative validation on all API endpoints. Frontend UI queries `/api/v1/platform/auth/me` to refresh and verify state.

---

### SEC-CRYPTO-006: Hardcoded Fallback Secrets & Non-Standard Stream Cipher
- **Severity:** HIGH
- **File & Lines:** `commutative_ledger_and_vault.py` (L98, L108, L214), `iam_rbac_engine.py` (L209)
- **Vulnerability:** Production fallback secrets (`"tradewolf-tier3-envelope-secret-2026"`) and home-brewed XOR keystream ciphers were used for data privacy.
- **Exploit Scenario:** Anyone inspecting repository source code could decrypt vault secrets and forge HMAC audit chains.
- **Remediation:** Enforce environment variable configuration. Replace XOR stream cipher with standard AES-256-GCM (`cryptography.hazmat.primitives.ciphers.aead.AESGCM`).

---

### SEC-DB-007: SQLite Direct Dependencies & Runtime DDL Mutations in API Paths
- **Severity:** HIGH
- **File & Lines:** `platform_core_routes.py` (L70–L168), `legacy_store.py` (L49–L509)
- **Vulnerability:** Multiple endpoints initiated raw `sqlite3.connect()` calls and executed `ALTER TABLE` commands during request processing.
- **Exploit Scenario:** Concurrency locks under multi-tenant load (`database is locked`), schema corruption, and data loss upon container termination.
- **Remediation:** Introduce `UnifiedDBAdapter` abstracting PostgreSQL and SQLite WAL mode. Remove runtime schema modifications into versioned migration scripts.

---

### SEC-RAG-008: Insecure Client-Side Document Storage in SessionStorage
- **Severity:** MEDIUM
- **File & Lines:** `frontend/web/lib/api.ts` (L657–L680), `frontend/web/app/rag-chat/page.tsx`
- **Vulnerability:** RAG document content was stored in browser `sessionStorage` (`tw_rag_doc_text`) and retrieved in client-side fallback mocks.
- **Exploit Scenario:** Documents were lost upon tab closure, large documents crashed browser memory, and confidential company files lacked server-side access controls.
- **Remediation:** Store indexed documents and embeddings in the server database (`rag_documents` table) bounded to the tenant `org_id`.

---

### SEC-REPO-009: Sensitive Files Tracked in Repository & Missing Gitignore Entries
- **Severity:** HIGH
- **File & Lines:** Root `.gitignore`, `session_cache.json`, `market_data.db-shm`, `market_data.db-wal`
- **Vulnerability:** `session_cache.json` containing user credentials was tracked in git. SQLite WAL files were not ignored.
- **Exploit Scenario:** Accidental commits could push session tokens, keys, and live transactional state to remote repositories.
- **Remediation:** Add `*.db-shm`, `*.db-wal`, `session_cache.json` to `.gitignore`; untrack sensitive files from the git index.

---

### SEC-AI-010: Unrestricted LLM API Consumption & Missing AI Guardrails in Core Routes
- **Severity:** MEDIUM
- **File & Lines:** `backend/agent-runtime/runtime.py`, `backend/ai-engine/gateway.py`
- **Vulnerability:** AI endpoints lacked per-tenant rate limits, token quotas, and automated firewall checks for prompt injections and financial alterations.
- **Exploit Scenario:** Attackers could exhaust third-party LLM API budgets (Denial of Wallet) or manipulate financial calculations via prompt injection.
- **Remediation:** Implement tenant-based token rate limiting in AI Gateway and enforce AEGIS Sentinel Firewall inspection across all AI prompts.


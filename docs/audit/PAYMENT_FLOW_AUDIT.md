# docs/audit/PAYMENT_FLOW_AUDIT.md
# Payment & Subscription Lifecycle Security Audit

## 1. MFS Manual Transfer Flow (bKash / Nagad / Rocket / Bank)
- **Lifecycle State:** `PENDING_VERIFICATION` -> `VERIFIED` or `REJECTED_FRAUD`.
- **Security Controls:**
  1. AEGIS entropy validation (`_shannon_entropy` >= 2.5) blocks repetitive or patterned TrxIDs (e.g. `AAA111111`).
  2. Bangladeshi mobile number regex and uniqueness check blocks fabricated sender phone numbers (e.g. `01711111111`).
  3. Workspaces remain locked with `HTTP 402 Payment Required` until platform founder explicitly approves the payment.
  4. Deduplication of TrxID is enforced at the database level (`UNIQUE(payment_method, transaction_reference)`).

## 2. SSLCommerz Primary Gateway Flow
- **Remediated Architecture:**
  1. `POST /api/v1/platform/billing/sslcommerz-init`:
     - Validates tenant workspace and recalculates billable subscription price server-side.
     - Creates transaction record with status `PENDING_GATEWAY_SETTLEMENT`.
     - Returns gateway session metadata and payment redirect parameters.
  2. `POST /api/v1/platform/billing/sslcommerz-ipn`:
     - Asynchronous server-to-server webhook callback.
     - Validates SSLCommerz HMAC-SHA256 signature using `SSLCOMMERZ_STORE_PASSWORD`.
     - Verifies settlement amount against database order amount.
     - Atomically transitions status to `VERIFIED` and updates `tenant_workspaces.payment_status` to `ACTIVE`.
     - Idempotent: repeated callbacks produce zero side-effects.

## 3. Tri-Gate Platform Admin Console
- Requires 3 distinct validation factors:
  1. Founder Master Admin Key (`X-Founder-Admin-Key`)
  2. Verified Session Token (`X-Founder-Session-Token`)
  3. Dynamic 6-Digit OTP challenge.
- Admin actions are signed into the immutable tamper-evident audit log ledger.


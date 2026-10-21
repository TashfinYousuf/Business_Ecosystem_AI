# docs/audit/API_AUTHORIZATION_MATRIX.md
# API Endpoint Authorization Matrix

| Endpoint Route Path | HTTP Method | Target Classification | Authentication Dependency | Required Scope / Module | Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| `/healthz` | GET | Public | None | None | VERIFIED |
| `/api/v1/ui/dictionary` | GET | Public | None | None | VERIFIED |
| `/api/v1/platform/auth/authenticate` | POST | Public (Rate-Limited) | Password + Hash | Account Active (No OTP leak) | HARDENED |
| `/api/v1/platform/auth/verify-2fa` | POST | Public (Rate-Limited) | Dynamic OTP session | Valid 6-Digit Challenge | HARDENED |
| `/api/v1/auth/register` | POST | Public (Rate-Limited) | User registration | Dynamic OTP dispatched | HARDENED |
| `/api/v1/auth/verify-otp` | POST | Public (Rate-Limited) | Dynamic OTP check | Rejects '1234' (400/403) | HARDENED |
| `/api/v1/platform/onboarding/lock-workspace` | POST | Authenticated | Token / Session | `workspace.configure` | HARDENED |
| `/api/v1/platform/billing/confirm-payment` | POST | Tenant Scoped | Verified JWT | `payments.initiate` | HARDENED |
| `/api/v1/platform/billing/sslcommerz-init` | POST | Tenant Scoped | Verified JWT | `payments.initiate` | HARDENED |
| `/api/v1/platform/billing/sslcommerz-ipn` | POST | Signed Webhook | HMAC Signature | Validated SSLCommerz IPN | HARDENED |
| `/api/v1/platform/admin/tri-gate/*` | POST/GET | Platform SuperAdmin | Founder Session Key | `platform.billing.approve` | HARDENED |
| `/api/v1/platform/dashboard-live` | GET | Tenant Scoped | Verified JWT + 402 Gate | `dashboard.read` (Active Sub) | HARDENED |
| `/api/v1/sales/invoices` | POST/GET | Tenant Scoped | Verified JWT | `core.invoicing` Module | HARDENED |
| `/api/v1/approvals/pending` | GET | Privileged Tenant | Verified JWT | `governance.approvals` | HARDENED |
| `/api/v1/approvals/{id}/resolve` | POST | Privileged Tenant | Verified JWT (Maker!=Checker)| `governance.approvals` | HARDENED |
| `/api/v1/health-score` | GET | Tenant Scoped | Verified JWT | `core.analytics` Module | HARDENED |
| `/api/v1/ai-saved-you` | GET | Tenant Scoped | Verified JWT | `core.analytics` Module | HARDENED |
| `/api/v1/market/*` | GET/POST | Tenant Scoped | Verified JWT | `market.read` Module | HARDENED |
| `/api/v1/scanner/*` | POST | Tenant Scoped | Verified JWT | `scanner.extract` Module | HARDENED |
| `/api/v1/rag/*` | POST | Tenant Scoped | Verified JWT | `rag.chat` Module | HARDENED |


# docs/audit/TARGET_ARCHITECTURE_AND_THREAT_MODEL.md
# Stage B — Target Architecture & STRIDE Threat Model

## 1. System Target Architecture

```
[ Browser / Next.js 14 App Router ]
                  │
                  ▼ (TLS / HTTPS + Strict JWT Bearer Context)
[ FastAPI API Gateway (`backend/core-api/main.py`) ]
  ├── CORS & GZip Compression Middleware
  ├── `TenantContextMiddleware` (Enforces verified Bearer token; prevents header IDOR)
  └── AEGIS-X-SENTINEL Inbound Threat Firewall
                  │
                  ├──────────────────────┬──────────────────────┐
                  ▼                      ▼                      ▼
        [ Business Routes ]     [ Platform Core ]      [ Legacy Bridges ]
        - Invoicing             - Auth & MFA           - Quant Terminal
        - Approvals (M-C)       - 402 Gate             - Idea Validator
        - Health Score          - SSLCommerz IPN       - Scanner & RAG
                  │                      │                      │
                  └──────────────────────┼──────────────────────┘
                                         ▼
                 [ Domain Services & Unified DB Adapter ]
                                         │
                         ┌───────────────┴───────────────┐
                         ▼                               ▼
              [ PostgreSQL 16 / SQLite WAL ]     [ AEGIS AI Gateway ]
              - Multi-tenant RLS                - Deterministic Failover
              - Immutable Audit Ledger          - Token Budget & Quota
              - Deduplicated MFS TrxIDs         - Sentinel Rules Firewall
```

## 2. Trust Boundaries & Security Zones
- **Zone 0 (Untrusted Client):** Browser frontend and mobile clients. Zero trust in client-supplied role or payment assertions.
- **Zone 1 (API Edge):** FastAPI gateway terminating TLS, validating cryptographic JWT signatures, resolving verified `org_id`.
- **Zone 2 (Internal Domain Services):** Enterprise IAM engine, commutative ledger, and industry profile engines.
- **Zone 3 (Authoritative Data Store):** PostgreSQL 16 with Row-Level Security, database unique constraints, and cryptographic vault.
- **Zone 4 (External AI Providers):** Google Gemini 2.5 Flash, Groq Cloud, and local Ollama, accessed through AEGIS AI Gateway with strict redaction.

## 3. STRIDE Threat Model Analysis

| Threat (STRIDE) | Attack Vector | High-Risk Impact | Target Architectural Countermeasure | Finding Ref |
| :--- | :--- | :--- | :--- | :--- |
| **Spoofing Identity** | Attacker presents static '1234' OTP or forges client `X-Org-ID` header. | Complete account takeover & cross-tenant data access. | Dynamic 6-digit random OTP verified against hash store; JWT-enforced tenant identity resolution. | SEC-AUTH-001, SEC-IAM-003 |
| **Tampering with Data** | Attacker repeats bKash TrxID or alters sales ledger balances. | Financial fraud and incorrect inventory balance. | Commutative Delta Ledger with database `UNIQUE(payment_method, transaction_reference)` constraint. | SEC-PAY-004, SEC-DB-007 |
| **Repudiation** | Privileged user denies executing administrative action. | Lack of legal audit trail for regulatory compliance. | Cryptographic HMAC-SHA256 chained audit log persisted in `audit_chain_ledger`. | SEC-IAM-003, SEC-CRYPTO-006 |
| **Information Disclosure** | Dynamic OTP leaked in JSON response or vault data decrypted with hardcoded key. | Attacker bypasses 2FA or intercepts classified business data. | Complete removal of OTP from response bodies; standard AES-256-GCM encryption with env secrets. | SEC-AUTH-002, SEC-CRYPTO-006 |
| **Denial of Service** | Unrestricted AI requests or concurrent SQLite table locks during peak hours. | Backend crashes (`database is locked`) or third-party LLM wallet depletion. | PostgreSQL connection pool, removal of runtime DDL mutations, and per-tenant AI token rate limits. | SEC-DB-007, SEC-AI-010 |
| **Elevation of Privilege** | Maker approves their own transaction or client alters `localStorage` role. | Unauthorized financial approvals and unrestricted module access. | Server-side Maker-Checker enforcement and authoritative `/auth/me` session validation. | SEC-IAM-003, SEC-IAM-005 |


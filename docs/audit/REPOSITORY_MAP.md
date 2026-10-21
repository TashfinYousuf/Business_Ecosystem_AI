# docs/audit/REPOSITORY_MAP.md
# Repository Architecture & Sub-Package Map

## 1. Overview
Trade Wolf OS + AEGIS-X-SENTINEL is an enterprise-grade multi-tenant business operating system tailored for the Bangladesh market with global-standard security architecture.

## 2. Core Entry Points
- **Backend Core Entry Point:** `backend/core-api/main.py`
  - FastAPI application with GZip compression, TenantContextMiddleware, CORS middleware.
  - Routers mounted:
    - `business_routes.py` (`/api/v1`)
    - `platform_core_routes.py` (`/api/v1/platform`)
    - `legacy_ecosystem_routes.py` (`/api/v1`)
    - `legacy_bridge_router` (`/api/v1/legacy`)
- **Frontend Entry Point:** `frontend/web/`
  - Next.js 14 App Router (`app/layout.tsx`, `app/page.tsx`).
  - 16 Route Pages: `/login`, `/onboarding`, `/payment`, `/pricing`, `/welcome`, `/dashboard`, `/admin/payments`, `/analytics`, `/idea-validator`, `/market-overview`, `/orders`, `/rag-chat`, `/risk-simulator`, `/scanner`, `/terminal`, `/trust-radar`, `/wolf-pack`.

## 3. Backend Sub-Packages
- `backend/core-api/domain/`: 11 domain service modules:
  - `iam_rbac_engine.py` (12 Enterprise Role Templates, 31 Granular Permissions, Maker-Checker)
  - `industry_profile_engine.py` (10 Bangladesh Industry Profiles, Module Entitlements, Stack Pricing)
  - `commutative_ledger_and_vault.py` (4-Tier Privacy Vault, Commutative Delta-Sync, MFS TrxID Dedup)
  - `wolf_pack_network.py` (B2B Group Buying, MOQ Escrow Pools, Identity Masking)
  - `legacy_store.py` (Data access for users, price history, sales ledger, inventory)
  - `legacy_ai_services.py` (Flywheel, Market Insights, Idea Validator, Document Chat)
  - `market_data_engine.py` (Live terminal data, quantitative arbitrage scanning)
  - `debt_recovery.py` (Customer dues, automated reminder generation)
  - `health_score.py` (Financial health metrics and collection ratios)
  - `ai_impact_tracker.py` (AI hours and costs saved calculations)
  - `invoice_generator.py` (Compliant digital sales invoice formatting)
- `backend/aegis-sentinel/`: Cybersecurity and threat prevention:
  - `firewall.py` (Prompt injection, financial tampering, entropy detection)
  - `kill_switch.py` (Tenant circuit breaker and emergency session revocation)
  - `rules.json` (Deterministic regex threat signatures)
- `backend/agent-runtime/`: Autonomous task execution:
  - `runtime.py` (Durable execution state machine, Human-in-the-Loop gates)
  - `tools.py` (Registered operational tools)
- `backend/ai-engine/`: Multi-provider LLM gateway:
  - `gateway.py` (Deterministic failover: Gemini 2.5 Flash -> Groq -> Local Ollama)
  - `memo_vision_parser.py` (Document OCR and handwritten memo extraction)
  - `audio_voice_parser.py` (Bengali voice-to-order parsing)
- `backend/database/migrations/`: Database schema versioning:
  - `001_initial_schema.sql` to `006_ai_impact_metrics.sql`
  - `007_unified_identity_and_workspaces.sql`
  - `008_payment_ledger_and_audit.sql`
  - `009_legacy_tables_tenant_scoped.sql`


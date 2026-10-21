# docs/audit/FEATURE_PARITY_MATRIX.md
# Feature Parity Matrix: Legacy Streamlit vs Production Next.js + FastAPI

| Feature Area | Legacy MVP Source | Backend Route & Domain Service | Frontend Route | Persistence Model | Auth & Entitlement Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Market Terminal & Quant Arbitrage** | `app.py`, `data_engine.py` | `/api/v1/market/terminal`, `/arbitrage-scan` (`market_data_engine.py`) | `/terminal` | PostgreSQL / SQLite WAL | Tenant-isolated + JWT validated |
| **Market Overview & Macro Pulse** | `app.py`, `data_engine.py` | `/api/v1/market/overview`, `/live-product-price` | `/market-overview` | PostgreSQL / SQLite WAL | Tenant-isolated + JWT validated |
| **Supplier Trust Radar** | `app.py`, `legacy_ai_services.py` | `/api/v1/suppliers/trust-radar` | `/trust-radar` | PostgreSQL / SQLite WAL | Tenant-isolated + JWT validated |
| **Business Flywheel & Analytics** | `app.py`, `legacy_ai_services.py` | `/api/v1/analytics/flywheel`, `/market-insight` | `/analytics` | PostgreSQL / SQLite WAL | Tenant-isolated + Module Entitled |
| **Capital Shield & Risk Simulator** | `app.py`, `legacy_ai_services.py` | `/api/v1/risk/context`, `/risk/simulate` | `/risk-simulator` | PostgreSQL / SQLite WAL | Tenant-isolated + Module Entitled |
| **Business Idea Validator** | `app.py`, `legacy_ai_services.py` | `/api/v1/validator/idea`, `/legacy/idea-validator` | `/idea-validator` | PostgreSQL / SQLite WAL | Tenant-isolated + Rate Limited |
| **Smart Memo Scanner (Vision/Voice/Text)**| `app.py`, `ai_engine.py` | `/api/v1/scanner/*` (`memo_vision_parser.py`) | `/scanner` | PostgreSQL / SQLite WAL | Tenant-isolated + Audit Chained |
| **Orders & Customer Debt Recovery** | `app.py`, `database.py` | `/api/v1/orders/*` (`debt_recovery.py`, `legacy_store.py`) | `/orders` | PostgreSQL / SQLite WAL | Tenant-isolated + RBAC Enforced |
| **Digital Invoice Generation** | New in v2 | `/api/v1/sales/invoices` (`invoice_generator.py`) | `/orders`, `/dashboard` | PostgreSQL / SQLite WAL | Tenant-isolated + Module Entitled |
| **Document RAG Chat** | `document_ai.py` | `/api/v1/rag/*`, `/legacy/document-chat` | `/rag-chat` | Server DB (`rag_documents`) | Tenant-isolated + Server Vault |
| **Wolf Pack B2B Group Buying** | New in v2 | `/api/v1/platform/wolf-pack/*` (`wolf_pack_network.py`)| `/wolf-pack` | PostgreSQL / SQLite WAL | KYC & Escrow Verified |


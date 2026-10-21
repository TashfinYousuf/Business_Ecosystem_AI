# docs/audit/DATABASE_REALITY.md
# Database Reality & Persistence Audit

## 1. Executive Findings
During Stage A audit inspection, the database persistence layer exhibited critical architectural discrepancies between production design and actual code execution:

1. **PostgreSQL vs SQLite Duality:**
   - `DATABASE_URL` was configured in `backend/core-api/database.py` targeting PostgreSQL with Row-Level Security (`SET LOCAL app.current_org_id`).
   - However, in runtime development and route implementations (`platform_core_routes.py`, `legacy_store.py`, `legacy_ai_services.py`), multiple direct connections to SQLite (`market_data.db`) were executed without unified abstraction.

2. **Runtime Schema Mutation (Auto-Healer Anti-Pattern):**
   - Active request paths executed `CREATE TABLE IF NOT EXISTS` and `ALTER TABLE ... ADD COLUMN` on live incoming requests.
   - This anti-pattern introduces concurrency locks, non-deterministic performance degradation, and schema divergence across deployment environments.

3. **Volatile In-Memory State Structures:**
   - OTP verification challenges were stored in raw Python dictionaries (`_DYNAMIC_OTP_CHALLENGES`).
   - MFS duplicate TrxID fraud prevention (`_verified_mfs_trx_ids`) in `commutative_ledger_and_vault.py` was stored in an in-memory set, risking duplicate claims upon server restart.
   - Cryptographic audit chain entries were held in a memory list (`_audit_chain`) instead of persistent immutable ledger storage.

## 2. Target Remediation State
1. **Unified Database Adapter (`database_adapter.py`):**
   - Implements seamless database access abstraction.
   - Automatically connects to PostgreSQL when `DATABASE_URL` is available, and provides thread-safe SQLite WAL fallback for local development and offline environments.
   - Normalizes SQL parameter binding (`%s` vs `?`) transparently.
2. **Versioned Migrations:**
   - All table schemas (`saas_user_accounts`, `tenant_workspaces`, `tenant_payment_ledger`, `audit_chain_ledger`, `verified_mfs_transactions`, `rag_documents`) are governed by versioned SQL migration scripts (`007`, `008`, `009`).
   - Runtime `ALTER TABLE` in request handlers is completely eliminated.
3. **Database-Backed Ledgers:**
   - MFS TrxIDs and audit chains are committed to disk with database unique constraints and indexed lookups.


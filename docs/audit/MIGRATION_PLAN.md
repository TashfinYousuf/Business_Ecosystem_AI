# docs/audit/MIGRATION_PLAN.md
# Stage C — Approved Migration & Data Reconciliation Plan

## 1. Migration Strategy
To transition from non-standard runtime schema mutations to an authoritative PostgreSQL 16 database while maintaining continuous offline capability and green test suites:

1. **Dual-Compatible Repository Adapter:**
   - Deploy `backend/core-api/database_adapter.py`.
   - Allows seamless fallback to SQLite WAL mode in environments without PostgreSQL, while directing all production workloads to PostgreSQL with RLS.
2. **Versioned SQL Schema Migrations:**
   - `007_unified_identity_and_workspaces.sql`: Creates `saas_user_accounts` and `tenant_workspaces` with UUID primary keys and tenant indexes.
   - `008_payment_ledger_and_audit.sql`: Creates `tenant_payment_ledger`, `audit_chain_ledger`, `aegis_security_incidents`, and `verified_mfs_transactions`.
   - `009_legacy_tables_tenant_scoped.sql`: Ensures legacy tables (`users`, `sales_ledger`, `memo_tracker`, `price_history`, `rag_documents`) are strictly scoped by `org_id`.
3. **Zero-Data-Loss Migration Procedure:**
   - Step 1: Export existing SQLite records to staged JSON migration buffers.
   - Step 2: Execute versioned migrations on PostgreSQL / target SQLite DB.
   - Step 3: Populate target database with backfilled tenant UUIDs for orphaned records.
   - Step 4: Run reconciliation queries verifying `COUNT(*)`, sum of `total_price`, and audit chain integrity before switching write traffic.
4. **Rollback Plan:**
   - In the event of schema migration failure, transactions roll back atomically.
   - SQLite files are version-backed up (`market_data.db.bak`).


# docs/audit/MIGRATION_RISKS.md
# Database & Architecture Migration Risk Assessment

| Risk ID | Technical Risk Description | Affected Subsystems | Severity | Mitigated Resolution |
| :--- | :--- | :--- | :---: | :--- |
| **MIG-001** | Query placeholder and dialect differences between PostgreSQL (`%s`, `$1`, `RETURNING`) and SQLite (`?`, `last_insert_rowid`). | `legacy_store.py`, `platform_core_routes.py`, `database.py` | HIGH | Designed and implemented `UnifiedDBAdapter` that normalizes parameter placeholders and row formatting across both database engines. |
| **MIG-002** | Automated test breakage resulting from removing hardcoded '1234' OTP and enforcing strict token authentication. | `test_legacy_ecosystem.py`, `test_payment_gate_and_legacy_routes.py` | MEDIUM | Created test-isolated OTP sink fixtures that capture authentic cryptographic OTP challenges for test assertions without leaking them in public HTTP responses. |
| **MIG-003** | Schema drift between live SQLite tables and PostgreSQL migration scripts (001–006 missing SaaS auth and payment ledger). | `backend/database/migrations/` | HIGH | Penned versioned migrations `007_unified_identity_and_workspaces.sql`, `008_payment_ledger_and_audit.sql`, and `009_legacy_tables_tenant_scoped.sql` to bring PostgreSQL and SQLite into 100% schema alignment. |


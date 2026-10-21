#!/usr/bin/env bash
set -euo pipefail

OUTPUT_DIR="audit_artifacts"
mkdir -p "$OUTPUT_DIR"
echo "[*] Initializing Trade Wolf OS Security Audit Extraction..."

# 1. Bandit AST Vulnerability Scan
echo "[*] Step 1: Running Bandit AST Security Scan..."
if command -v bandit &> /dev/null; then
  bandit -r backend/core-api backend/ai-engine backend/aegis-sentinel backend/agent-runtime \
    -ll -ii -f json -o "$OUTPUT_DIR/bandit_security_report.json" || true
  bandit -r backend/core-api backend/ai-engine backend/aegis-sentinel backend/agent-runtime \
    -ll -ii -f txt -o "$OUTPUT_DIR/bandit_summary.txt" || true
else
  echo "[!] Bandit not installed in path. Using static grep heuristics." > "$OUTPUT_DIR/bandit_summary.txt"
fi

# 2. Multi-Tenant Query Audit: Detect Queries Missing org_id
echo "[*] Step 2: Extracting potential Cross-Tenant query anomalies (missing org_id)..."
grep -rnE "(execute|query)\s*\(\s*(\"|\')(SELECT|UPDATE|DELETE)" backend/core-api/ 2>/dev/null \
  | grep -ivE "(sqlite_master|information_schema|pg_|org_id)" \
  > "$OUTPUT_DIR/tenant_query_anomalies.txt" || true

# 3. Direct Raw DB Connections bypassing database_adapter.py
echo "[*] Step 3: Checking for raw sqlite3/psycopg2 connections outside database_adapter..."
grep -rnE "sqlite3\.connect\(|psycopg2\.connect\(" backend/core-api/ 2>/dev/null \
  | grep -v "database_adapter.py" \
  > "$OUTPUT_DIR/unwrapped_db_connections.txt" || true

# 4. Sensitive Financial & Payment Mutation Audit
echo "[*] Step 4: Extracting Payment & Ledger mutations..."
grep -rnE "(mfs_trx_id|transaction_reference|payment_status|monthly_total_bdt|settlement)" backend/core-api/ 2>/dev/null \
  > "$OUTPUT_DIR/payment_lifecycle_map.txt" || true

# 5. Route Inventory
echo "[*] Step 5: Auditing route definitions..."
grep -rnE "@router\.(get|post|put|delete|patch)" backend/core-api/routes/ 2>/dev/null \
  > "$OUTPUT_DIR/route_inventory.txt" || true

# 6. Hardcoded Secrets & Unsafe Defaults Scan
echo "[*] Step 6: Scanning for hardcoded keys and fallback secrets..."
git grep -i -E "(secret_key|api_key|password|jwt_secret|hmac_secret|store_secret)" \
  -- ":(exclude)*.env*" ":(exclude)*.json" ":(exclude)*.md" ":(exclude)*.sql" 2>/dev/null \
  > "$OUTPUT_DIR/potential_hardcoded_secrets.txt" || true

# 7. Frontend State Tampering Audit
echo "[*] Step 7: Scanning frontend localStorage usages for sensitive states..."
if [ -d "frontend/web" ]; then
  grep -rnE "localStorage\.(getItem|setItem)\s*\(\s*[\"\'](role|role_key|paymentStatus|tw_workspace_lock)" frontend/web/ 2>/dev/null \
    > "$OUTPUT_DIR/frontend_state_tampering_points.txt" || true
fi

echo "[✓] Audit Context Extraction Complete. Artifacts stored in '$OUTPUT_DIR/'"
ls -la "$OUTPUT_DIR"

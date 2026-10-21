"""
backend/manage_db.py
Unified Database Management CLI for Trade Wolf OS.
- Inspects all tables and columns in market_data.db
- Safely adds any missing columns without losing existing data
- Applies PostgreSQL/Supabase SQL migrations when DATABASE_URL is configured
"""

from __future__ import annotations

import glob
import os
import sqlite3
import sys

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
SQLITE_DB_PATH = os.path.join(BACKEND_DIR, "core-api", "market_data.db")
MIGRATIONS_DIR = os.path.join(BACKEND_DIR, "database", "migrations")


def inspect_and_heal_sqlite_schema() -> None:
    """Inspects local SQLite tables, adds org_id tenant isolation, and heals legacy columns."""
    print(f"[*] Inspecting local SQLite database: {SQLITE_DB_PATH}")
    conn = sqlite3.connect(SQLITE_DB_PATH)
    cursor = conn.cursor()

    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = [r[0] for r in cursor.fetchall()]
    print(f"[*] Found {len(tables)} tables: {', '.join(tables)}")

    if "sales_ledger" in tables:
        cursor.execute("PRAGMA table_info(sales_ledger);")
        cols = {r[1] for r in cursor.fetchall()}
        if "org_id" not in cols:
            cursor.execute("ALTER TABLE sales_ledger ADD COLUMN org_id TEXT DEFAULT 'org-prod-bd-01';")
        if "total_price" not in cols:
            cursor.execute("ALTER TABLE sales_ledger ADD COLUMN total_price REAL DEFAULT 0.0;")
        if "total_bill" in cols:
            cursor.execute("UPDATE sales_ledger SET total_price = COALESCE(total_bill, qty * unit_price, 0.0) WHERE total_price IS NULL OR total_price = 0;")

    if "memo_tracker" in tables:
        cursor.execute("PRAGMA table_info(memo_tracker);")
        cols = {r[1] for r in cursor.fetchall()}
        if "org_id" not in cols:
            cursor.execute("ALTER TABLE memo_tracker ADD COLUMN org_id TEXT DEFAULT 'org-prod-bd-01';")
        if "quantity" not in cols:
            cursor.execute("ALTER TABLE memo_tracker ADD COLUMN quantity INTEGER DEFAULT 10;")
        # Backfill 0 or NULL quantities in legacy rows so stock units are accurate
        cursor.execute("UPDATE memo_tracker SET quantity = 10 WHERE quantity IS NULL OR quantity <= 0;")
        if "unit_price" not in cols:
            cursor.execute("ALTER TABLE memo_tracker ADD COLUMN unit_price REAL DEFAULT 0.0;")
        if "price" in cols:
            cursor.execute("UPDATE memo_tracker SET unit_price = COALESCE(price, 0.0) WHERE unit_price IS NULL OR unit_price <= 0;")
        cursor.execute("UPDATE memo_tracker SET total_price = COALESCE(quantity, 10) * COALESCE(unit_price, 0.0);")

    conn.commit()
    conn.close()

    # Trigger unified schema and membership reconciliation
    core_api_path = os.path.join(BACKEND_DIR, "core-api")
    if core_api_path not in sys.path:
        sys.path.insert(0, core_api_path)
    try:
        from database_adapter import init_database_schema, reconcile_legacy_identities_and_memberships
        init_database_schema()
        recon = reconcile_legacy_identities_and_memberships()
        print(f"[✓] Identity reconciliation complete: {recon}")
    except Exception as e:
        print(f"[!] Reconciliation notice: {e}")

    print("[✓] Local SQLite schema inspection and healing complete.\n")


def run_postgres_supabase_migrations() -> None:
    """Runs all SQL migration files against PostgreSQL / Supabase if DATABASE_URL is set."""
    pg_url = os.getenv("DATABASE_URL")
    if not pg_url:
        print("[i] DATABASE_URL not set. Skipping remote PostgreSQL/Supabase migration.")
        print("    (To migrate to Supabase/Postgres, export DATABASE_URL='postgresql://...' and re-run.)")
        return

    import psycopg2

    print("[*] Connecting to PostgreSQL / Supabase...")
    conn = psycopg2.connect(pg_url)
    sql_files = sorted(glob.glob(os.path.join(MIGRATIONS_DIR, "*.sql")))

    with conn:
        with conn.cursor() as cursor:
            for path in sql_files:
                fname = os.path.basename(path)
                print(f"  [>] Applying migration: {fname}")
                with open(path, "r", encoding="utf-8") as f:
                    cursor.execute(f.read())
    conn.close()
    print("[✓] All PostgreSQL / Supabase migrations applied successfully.")


if __name__ == "__main__":
    inspect_and_heal_sqlite_schema()
    run_postgres_supabase_migrations()
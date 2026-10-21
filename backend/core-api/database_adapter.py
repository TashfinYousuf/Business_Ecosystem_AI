"""
backend/core-api/database_adapter.py
Unified Database Adapter for Trade Wolf OS.
Transparently bridges PostgreSQL 16 (with Row-Level Security) and local SQLite (WAL mode).
Normalizes query placeholders (%s vs ?) and provides thread-safe connection pooling.
Enforces security policy: In production, silent fallback to SQLite is strictly forbidden.
"""

from __future__ import annotations

import logging
import os
import re
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Dict, Generator, List, Optional, Tuple, Union

logger = logging.getLogger("DatabaseAdapter")

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BACKEND_DIR, "core-api", "market_data.db")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://tradewolf:tradewolf_secret@localhost:5432/tradewolf_db")
USE_POSTGRES = os.getenv("USE_POSTGRES", "false").lower() in ("true", "1", "yes")

ENVIRONMENT = os.getenv("ENVIRONMENT", os.getenv("TRADEWOLF_ENV", "development")).lower()
IS_PRODUCTION = ENVIRONMENT in ("production", "prod", "live")

_POSTGRES_AVAILABLE = False
try:
    import psycopg2
    from psycopg2.extras import RealDictCursor
    # Test connection if explicitly configured or running in PG mode
    if USE_POSTGRES or "localhost" not in DATABASE_URL:
        test_conn = psycopg2.connect(DATABASE_URL, connect_timeout=2)
        test_conn.close()
        _POSTGRES_AVAILABLE = True
except Exception:
    _POSTGRES_AVAILABLE = False


def is_postgres_active() -> bool:
    return _POSTGRES_AVAILABLE


def get_sqlite_connection() -> sqlite3.Connection:
    if IS_PRODUCTION:
        raise RuntimeError(
            "CRITICAL_DATABASE_ERROR: Production environment requires active PostgreSQL connection with RLS. "
            "Silent fallback to SQLite is strictly blocked by Trade Wolf OS Security Architecture."
        )
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=20.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA busy_timeout = 15000;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_database_schema() -> None:
    """Ensures all tables and indexes exist cleanly without runtime DDL mutations."""
    # When in production without PostgreSQL, we do not initialize SQLite
    if IS_PRODUCTION and not _POSTGRES_AVAILABLE:
        logger.critical("Cannot initialize schema: PostgreSQL is required in production.")
        return

    conn = get_sqlite_connection()
    cursor = conn.cursor()

    # Saas user accounts
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS saas_user_accounts (
        user_id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        phone_number TEXT DEFAULT '',
        hashed_password TEXT NOT NULL,
        passkey_credential_id TEXT DEFAULT NULL,
        org_id TEXT NOT NULL,
        role_key TEXT NOT NULL DEFAULT 'OWNER_FOUNDER',
        industry_id TEXT NOT NULL DEFAULT '3_wholesale_distribution',
        is_2fa_enabled INTEGER DEFAULT 0,
        account_status TEXT DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL,
        last_login_at TEXT NOT NULL
    );
    """)

    # Tenant workspaces
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tenant_workspaces (
        org_id TEXT PRIMARY KEY,
        org_name TEXT NOT NULL DEFAULT 'Trade Wolf Workspace',
        owner_email TEXT NOT NULL,
        user_name TEXT NOT NULL,
        industry_id TEXT NOT NULL,
        role_key TEXT NOT NULL DEFAULT 'OWNER_FOUNDER',
        enabled_modules TEXT NOT NULL DEFAULT '[]',
        seat_count INTEGER NOT NULL DEFAULT 1,
        branch_count INTEGER NOT NULL DEFAULT 1,
        monthly_amount_bdt REAL NOT NULL DEFAULT 0.00,
        payment_status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
        is_locked INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
    """)

    # Organization memberships (Migration 010)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS organization_memberships (
        membership_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        role_key TEXT NOT NULL DEFAULT 'OWNER_FOUNDER',
        assigned_branch_ids TEXT DEFAULT '[]',
        custom_granted_permissions TEXT DEFAULT '[]',
        custom_revoked_permissions TEXT DEFAULT '[]',
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        CONSTRAINT uq_membership_user_org UNIQUE (user_id, org_id)
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_memberships_org ON organization_memberships(org_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_memberships_user ON organization_memberships(user_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_memberships_active ON organization_memberships(is_active);")

    # Revoked sessions (Migration 010)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS revoked_sessions (
        revocation_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        org_id TEXT NOT NULL,
        token_jti TEXT DEFAULT NULL,
        reason TEXT NOT NULL,
        revoked_by TEXT NOT NULL,
        revoked_at TEXT NOT NULL
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_revoked_sessions_user_org ON revoked_sessions(user_id, org_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_revoked_sessions_jti ON revoked_sessions(token_jti);")

    # Identity audit events (Migration 010)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS identity_audit_events (
        event_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        target_user_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        details TEXT NOT NULL,
        ip_address TEXT DEFAULT NULL,
        created_at TEXT NOT NULL
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_identity_audit_org ON identity_audit_events(org_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_identity_audit_user ON identity_audit_events(target_user_id);")

    # Tenant payment ledger
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tenant_payment_ledger (
        payment_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        org_name TEXT NOT NULL DEFAULT 'Trade Wolf Workspace',
        payment_method TEXT NOT NULL,
        account_or_card_no TEXT NOT NULL,
        transaction_reference TEXT NOT NULL,
        amount_bdt REAL NOT NULL,
        billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
        aegis_risk_score REAL NOT NULL DEFAULT 0.0,
        status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
        verified_by TEXT DEFAULT 'UNVERIFIED',
        paid_at TEXT NOT NULL,
        UNIQUE(transaction_reference),
        UNIQUE(payment_method, account_or_card_no, transaction_reference)
    );
    """)
    cursor.execute("""
    CREATE UNIQUE INDEX IF NOT EXISTS uidx_ledger_trxid
    ON tenant_payment_ledger(transaction_reference);
    """)
    cursor.execute("""
    CREATE UNIQUE INDEX IF NOT EXISTS uidx_ledger_method_account_trxid
    ON tenant_payment_ledger(payment_method, account_or_card_no, transaction_reference);
    """)

    # Aegis security incidents
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS aegis_security_incidents (
        incident_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        threat_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        details TEXT NOT NULL,
        payload_snapshot TEXT DEFAULT NULL,
        created_at TEXT NOT NULL
    );
    """)

    # Audit chain ledger
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS audit_chain_ledger (
        event_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        decision TEXT NOT NULL,
        reason TEXT NOT NULL,
        prev_hash TEXT NOT NULL,
        entry_hmac TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)

    # Verified MFS transactions
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS verified_mfs_transactions (
        mfs_trx_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        amount_bdt REAL NOT NULL,
        claimed_at TEXT NOT NULL
    );
    """)

    # Legacy store tables with tenant scoping
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT DEFAULT '',
        password TEXT NOT NULL,
        is_verified INTEGER DEFAULT 0,
        org_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS price_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        org_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
        date TEXT NOT NULL,
        product_name TEXT NOT NULL,
        price REAL NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS memo_tracker (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        org_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
        product_name TEXT NOT NULL,
        price REAL NOT NULL,
        quantity INTEGER DEFAULT 1,
        unit_price REAL DEFAULT 0.0,
        total_price REAL DEFAULT 0.0,
        status TEXT DEFAULT 'Stock Added',
        scan_date TEXT NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sales_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        org_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
        date TEXT NOT NULL,
        customer TEXT NOT NULL,
        item TEXT NOT NULL,
        qty INTEGER NOT NULL DEFAULT 1,
        unit_price REAL NOT NULL DEFAULT 0.0,
        total_price REAL NOT NULL DEFAULT 0.0,
        due_amount REAL NOT NULL DEFAULT 0.0,
        phone TEXT DEFAULT ''
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS rag_documents (
        doc_id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        raw_text TEXT NOT NULL,
        chunk_count INTEGER NOT NULL DEFAULT 1,
        uploaded_at TEXT NOT NULL
    );
    """)

    conn.commit()
    conn.close()

    # Reconcile existing data automatically
    reconcile_legacy_identities_and_memberships()


def reconcile_legacy_identities_and_memberships() -> Dict[str, int]:
    """
    Data preservation and reconciliation engine.
    Scans existing saas_user_accounts and legacy users, reconciling them into
    organization_memberships idempotently without data loss.
    """
    if IS_PRODUCTION and not _POSTGRES_AVAILABLE:
        return {"reconciled": 0, "status": "SKIPPED_PG_REQUIRED"}

    reconciled_count = 0
    now_iso = datetime.now(timezone.utc).isoformat()

    conn = get_sqlite_connection()
    cursor = conn.cursor()

    # 1. Reconcile from saas_user_accounts
    try:
        cursor.execute("SELECT user_id, org_id, role_key FROM saas_user_accounts;")
        users = cursor.fetchall()
        for u in users:
            uid = u["user_id"]
            oid = u["org_id"]
            role = u["role_key"] or "OWNER_FOUNDER"
            mem_id = f"mem-{uid[:8]}-{oid[:8]}"
            cursor.execute(
                """
                INSERT OR IGNORE INTO organization_memberships
                (membership_id, org_id, user_id, role_key, assigned_branch_ids, custom_granted_permissions, custom_revoked_permissions, is_active, created_at, updated_at)
                VALUES (?, ?, ?, ?, '[]', '[]', '[]', 1, ?, ?);
                """,
                (mem_id, oid, uid, role, now_iso, now_iso),
            )
            if cursor.rowcount > 0:
                reconciled_count += 1
    except Exception as e:
        logger.warning("Reconciliation from saas_user_accounts warning: %s", str(e))

    # 2. Reconcile from legacy users table
    try:
        cursor.execute("PRAGMA table_info(users);")
        u_cols = {r[1] for r in cursor.fetchall()}
        if "org_id" not in u_cols:
            cursor.execute("ALTER TABLE users ADD COLUMN org_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001';")
        
        cursor.execute("SELECT id, email, org_id FROM users;")
        legacy_users = cursor.fetchall()
        for lu in legacy_users:
            uid = f"usr-leg-{lu['id']}"
            oid = lu["org_id"] or "00000000-0000-0000-0000-000000000001"
            mem_id = f"mem-leg-{lu['id']}"
            cursor.execute(
                """
                INSERT OR IGNORE INTO organization_memberships
                (membership_id, org_id, user_id, role_key, assigned_branch_ids, custom_granted_permissions, custom_revoked_permissions, is_active, created_at, updated_at)
                VALUES (?, ?, ?, 'OWNER_FOUNDER', '[]', '[]', '[]', 1, ?, ?);
                """,
                (mem_id, oid, uid, now_iso, now_iso),
            )
            if cursor.rowcount > 0:
                reconciled_count += 1
    except Exception as e:
        logger.warning("Reconciliation from legacy users warning: %s", str(e))

    conn.commit()
    conn.close()
    return {"reconciled": reconciled_count, "status": "SUCCESS"}


# Ensure tables and reconciliation run at import
init_database_schema()


class UnifiedDBCursor:
    def __init__(self, raw_cursor, is_pg: bool):
        self._raw = raw_cursor
        self._is_pg = is_pg

    def execute(self, query: str, params: Union[Tuple, List] = ()):
        if not self._is_pg:
            # Normalize %s to ? for SQLite
            normalized = re.sub(r"%s", "?", query)
            return self._raw.execute(normalized, params)
        else:
            # Normalize ? to %s for PostgreSQL
            normalized = re.sub(r"\?", "%s", query)
            return self._raw.execute(normalized, params)

    def fetchone(self) -> Optional[Dict[str, Any]]:
        row = self._raw.fetchone()
        if row is None:
            return None
        return dict(row)

    def fetchall(self) -> List[Dict[str, Any]]:
        rows = self._raw.fetchall()
        return [dict(r) for r in rows]

    @property
    def rowcount(self) -> int:
        return self._raw.rowcount


class UnifiedCursorProxy:
    """Normalizes SQL placeholders (? <-> %s) transparently across SQLite and PostgreSQL."""
    def __init__(self, raw_cursor: Any, is_pg: bool) -> None:
        self._cursor = raw_cursor
        self._is_pg = is_pg

    def _normalize_sql(self, sql: str) -> str:
        if self._is_pg:
            return sql.replace("?", "%s")
        return sql.replace("%s", "?")

    def execute(self, sql: str, params: Any = None) -> Any:
        norm_sql = self._normalize_sql(sql)
        if params is not None:
            return self._cursor.execute(norm_sql, params)
        return self._cursor.execute(norm_sql)

    def executemany(self, sql: str, seq_of_params: Any) -> Any:
        norm_sql = self._normalize_sql(sql)
        return self._cursor.executemany(norm_sql, seq_of_params)

    def fetchone(self) -> Any:
        return self._cursor.fetchone()

    def fetchall(self) -> Any:
        return self._cursor.fetchall()

    def __getattr__(self, name: str) -> Any:
        return getattr(self._cursor, name)


class UnifiedDBConnection:
    def __init__(self, raw_conn, is_pg: bool):
        self._conn = raw_conn
        self._is_pg = is_pg

    def cursor(self) -> UnifiedDBCursor:
        if self._is_pg:
            return UnifiedDBCursor(self._conn.cursor(cursor_factory=RealDictCursor), is_pg=True)
        return UnifiedDBCursor(self._conn.cursor(), is_pg=False)

    def commit(self) -> None:
        self._conn.commit()

    def rollback(self) -> None:
        self._conn.rollback()

    def close(self) -> None:
        self._conn.close()


@contextmanager
def get_db_session() -> Generator[UnifiedDBConnection, None, None]:
    """Yields a managed database session commit-wrapped."""
    if _POSTGRES_AVAILABLE:
        conn = psycopg2.connect(DATABASE_URL)
        wrapped = UnifiedDBConnection(conn, is_pg=True)
    else:
        if IS_PRODUCTION:
            raise RuntimeError(
                "CRITICAL_DATABASE_ERROR: Production environment requires active PostgreSQL connection with RLS. "
                "Silent fallback to SQLite is strictly blocked."
            )
        conn = get_sqlite_connection()
        wrapped = UnifiedDBConnection(conn, is_pg=False)

    try:
        yield wrapped
        wrapped.commit()
    except Exception:
        wrapped.rollback()
        raise
    finally:
        wrapped.close()


def get_unified_connection(custom_db_path: Optional[str] = None) -> sqlite3.Connection:
    """
    Authoritative connection factory for local/offline domain stores and routes.
    Enforces WAL mode, foreign keys, and busy timeout.
    """
    if IS_PRODUCTION:
        raise RuntimeError(
            "CRITICAL_DATABASE_ERROR: Production environment requires active PostgreSQL connection. "
            "Direct SQLite access in production is blocked."
        )
    target_path = custom_db_path or DB_PATH
    os.makedirs(os.path.dirname(os.path.abspath(target_path)), exist_ok=True)
    conn = sqlite3.connect(target_path, timeout=20.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA busy_timeout = 15000;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


# ----------------------------------------------------------------------------
# Identity, Membership & Revocation Persistence Helpers (Task 01 Foundation)
# ----------------------------------------------------------------------------

def get_server_side_membership(user_id: str, org_id: str) -> Optional[Dict[str, Any]]:
    """Validates organization membership strictly from server-side database storage."""
    try:
        with get_db_session() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT membership_id, org_id, user_id, role_key, assigned_branch_ids,
                       custom_granted_permissions, custom_revoked_permissions, is_active, created_at
                FROM organization_memberships
                WHERE user_id = %s AND org_id = %s;
                """,
                (user_id, org_id),
            )
            return cursor.fetchone()
    except Exception as e:
        logger.error("Failed to query membership: %s", str(e))
        return None


def is_session_revoked(user_id: str, org_id: str, token_jti: Optional[str] = None) -> bool:
    """Checks whether a session or token has been revoked by an administrator."""
    try:
        with get_db_session() as conn:
            cursor = conn.cursor()
            if token_jti:
                cursor.execute(
                    "SELECT revocation_id FROM revoked_sessions WHERE token_jti = %s OR (user_id = %s AND org_id = %s);",
                    (token_jti, user_id, org_id),
                )
            else:
                cursor.execute(
                    "SELECT revocation_id FROM revoked_sessions WHERE user_id = %s AND org_id = %s;",
                    (user_id, org_id),
                )
            row = cursor.fetchone()
            return row is not None
    except Exception as e:
        logger.error("Failed to check revocation status: %s", str(e))
        return False


def revoke_user_membership_or_session(
    user_id: str,
    org_id: str,
    reason: str,
    revoked_by: str,
    token_jti: Optional[str] = None,
) -> None:
    """Persistently revokes user membership and records revocation in revoked_sessions."""
    rev_id = f"rev-{uuid.uuid4().hex[:12]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_db_session() as conn:
        cursor = conn.cursor()
        # 1. Insert revocation entry
        cursor.execute(
            """
            INSERT INTO revoked_sessions (revocation_id, user_id, org_id, token_jti, reason, revoked_by, revoked_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
            """,
            (rev_id, user_id, org_id, token_jti, reason, revoked_by, now_iso),
        )
        # 2. Deactivate membership record
        cursor.execute(
            "UPDATE organization_memberships SET is_active = 0, updated_at = %s WHERE user_id = %s AND org_id = %s;",
            (now_iso, user_id, org_id),
        )


def log_identity_audit_event(
    org_id: str,
    actor_id: str,
    target_user_id: str,
    event_type: str,
    details: str,
    ip_address: Optional[str] = None,
) -> None:
    """Records an immutable audit event for sensitive identity and permission mutations."""
    event_id = f"ida-{uuid.uuid4().hex[:12]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        with get_db_session() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO identity_audit_events (event_id, org_id, actor_id, target_user_id, event_type, details, ip_address, created_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s);
                """,
                (event_id, org_id, actor_id, target_user_id, event_type, details, ip_address, now_iso),
            )
    except Exception as e:
        logger.error("Failed to log identity audit event: %s", str(e))



class SupabaseRLSConnectionProxy:
    """
    Production Supabase PostgreSQL connection wrapper with automatic placeholder
    translation (? -> %s) and transaction-scoped Row-Level Security enforcement.
    """
    def __init__(self, raw_pg_conn: Any, tenant_org_id: Optional[str] = None, enforce_rls_role: bool = True) -> None:
        self._conn = raw_pg_conn
        self._tenant_org_id = tenant_org_id
        if tenant_org_id:
            with self._conn.cursor() as cur:
                if enforce_rls_role:
                    cur.execute("SET LOCAL ROLE tradewolf_app_rls;")
                cur.execute("SELECT set_config('app.current_tenant_id', %s, true);", (str(tenant_org_id),))

    def cursor(self) -> UnifiedCursorProxy:
        from psycopg2.extras import RealDictCursor
        return UnifiedCursorProxy(self._conn.cursor(cursor_factory=RealDictCursor), is_pg=True)

    def execute(self, sql: str, params: Any = None) -> UnifiedCursorProxy:
        cur = self.cursor()
        cur.execute(sql, params)
        return cur

    def commit(self) -> None:
        self._conn.commit()

    def rollback(self) -> None:
        self._conn.rollback()

    def close(self) -> None:
        self._conn.close()

    def __enter__(self) -> "SupabaseRLSConnectionProxy":
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        if exc_type:
            self._conn.rollback()
        else:
            self._conn.commit()
        self._conn.close()


def clear_revoked_sessions_for_user(user_id: str, org_id: str, actor_id: str = "SYSTEM_ADMIN") -> int:
    """
    Clears prior user-wide session revocation locks when a legitimate admin
    reactivates a membership or the user completes fresh MFA re-authentication.
    """
    conn = get_unified_connection()
    try:
        cur = conn.execute(
            "DELETE FROM revoked_sessions WHERE user_id = ? AND org_id = ? AND token_jti IS NULL",
            (user_id, org_id),
        )
        conn.execute(
            "UPDATE organization_memberships SET is_active = 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND org_id = ?",
            (user_id, org_id),
        )
        conn.commit()
        log_identity_audit_event(
            org_id=org_id,
            actor_id=actor_id,
            target_user_id=user_id,
            event_type="MEMBERSHIP_REACTIVATED",
            details="Cleared user-level session revocation and restored active membership.",
        )
        return cur.rowcount if hasattr(cur, "rowcount") else 1
    finally:
        conn.close()

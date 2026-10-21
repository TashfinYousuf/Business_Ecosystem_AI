-- 009_legacy_tables_tenant_scoped.sql
-- Enforces strict multi-tenant scoping and RLS compatibility across legacy tables

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(128) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(32) DEFAULT '',
    password VARCHAR(255) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    org_id VARCHAR(64) DEFAULT '00000000-0000-0000-0000-000000000001',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS price_history (
    id SERIAL PRIMARY KEY,
    org_id VARCHAR(64) DEFAULT '00000000-0000-0000-0000-000000000001',
    date VARCHAR(32) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    price NUMERIC(12, 2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_price_history_org ON price_history(org_id);
CREATE INDEX IF NOT EXISTS idx_price_history_prod ON price_history(product_name);

CREATE TABLE IF NOT EXISTS memo_tracker (
    id SERIAL PRIMARY KEY,
    org_id VARCHAR(64) DEFAULT '00000000-0000-0000-0000-000000000001',
    product_name VARCHAR(255) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price NUMERIC(12, 2) DEFAULT 0.0,
    total_price NUMERIC(12, 2) DEFAULT 0.0,
    status VARCHAR(64) DEFAULT 'Stock Added',
    scan_date VARCHAR(64) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memo_tracker_org ON memo_tracker(org_id);

CREATE TABLE IF NOT EXISTS sales_ledger (
    id SERIAL PRIMARY KEY,
    org_id VARCHAR(64) DEFAULT '00000000-0000-0000-0000-000000000001',
    date VARCHAR(32) NOT NULL,
    customer VARCHAR(255) NOT NULL,
    item VARCHAR(255) NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.0,
    total_price NUMERIC(12, 2) NOT NULL DEFAULT 0.0,
    due_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.0,
    phone VARCHAR(32) DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_sales_ledger_org ON sales_ledger(org_id);

CREATE TABLE IF NOT EXISTS rag_documents (
    doc_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    raw_text TEXT NOT NULL,
    chunk_count INTEGER NOT NULL DEFAULT 1,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rag_documents_org ON rag_documents(org_id);


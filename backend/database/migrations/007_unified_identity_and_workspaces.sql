-- 007_unified_identity_and_workspaces.sql
-- Unified Multi-Tenant Identity & Workspaces Schema

CREATE TABLE IF NOT EXISTS saas_user_accounts (
    user_id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(32) DEFAULT '',
    hashed_password VARCHAR(255) NOT NULL,
    passkey_credential_id TEXT DEFAULT NULL,
    org_id VARCHAR(64) NOT NULL,
    role_key VARCHAR(64) NOT NULL DEFAULT 'OWNER_FOUNDER',
    industry_id VARCHAR(64) NOT NULL DEFAULT '3_wholesale_distribution',
    is_2fa_enabled BOOLEAN DEFAULT FALSE,
    account_status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_saas_user_email ON saas_user_accounts(email);
CREATE INDEX IF NOT EXISTS idx_saas_user_org ON saas_user_accounts(org_id);

CREATE TABLE IF NOT EXISTS tenant_workspaces (
    org_id VARCHAR(64) PRIMARY KEY,
    org_name VARCHAR(255) NOT NULL,
    owner_email VARCHAR(255) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    industry_id VARCHAR(64) NOT NULL,
    role_key VARCHAR(64) NOT NULL DEFAULT 'OWNER_FOUNDER',
    enabled_modules TEXT NOT NULL DEFAULT '[]',
    seat_count INTEGER NOT NULL DEFAULT 1,
    branch_count INTEGER NOT NULL DEFAULT 1,
    monthly_amount_bdt NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT',
    is_locked BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_workspaces_owner ON tenant_workspaces(owner_email);
CREATE INDEX IF NOT EXISTS idx_tenant_workspaces_status ON tenant_workspaces(payment_status);


-- ============================================================================
-- TRADE WOLF OS: MULTI-TENANT PRODUCTION DATABASE SCHEMA
-- Migration: 010_organization_membership_and_revocation.sql
-- Purpose: Establishes explicit organization membership, role binding,
--          instant session revocation, and sensitive identity audit logging.
-- Engine Compatibility: PostgreSQL 16+ / SQLite WAL
-- ============================================================================

-- 1. Organization Memberships Table
CREATE TABLE IF NOT EXISTS organization_memberships (
    membership_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    role_key VARCHAR(64) NOT NULL DEFAULT 'OWNER_FOUNDER',
    assigned_branch_ids TEXT DEFAULT '[]',
    custom_granted_permissions TEXT DEFAULT '[]',
    custom_revoked_permissions TEXT DEFAULT '[]',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_membership_user_org UNIQUE (user_id, org_id)
);

CREATE INDEX IF NOT EXISTS idx_memberships_org ON organization_memberships(org_id);
CREATE INDEX IF NOT EXISTS idx_memberships_user ON organization_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_active ON organization_memberships(is_active);

-- 2. Revoked Sessions Table (Instant Session & Token Revocation)
CREATE TABLE IF NOT EXISTS revoked_sessions (
    revocation_id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    org_id VARCHAR(64) NOT NULL,
    token_jti VARCHAR(128) DEFAULT NULL,
    reason TEXT NOT NULL,
    revoked_by VARCHAR(64) NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_revoked_sessions_user_org ON revoked_sessions(user_id, org_id);
CREATE INDEX IF NOT EXISTS idx_revoked_sessions_jti ON revoked_sessions(token_jti);

-- 3. Identity and Membership Audit Ledger
CREATE TABLE IF NOT EXISTS identity_audit_events (
    event_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    target_user_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    details TEXT NOT NULL,
    ip_address VARCHAR(45) DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_identity_audit_org ON identity_audit_events(org_id);
CREATE INDEX IF NOT EXISTS idx_identity_audit_user ON identity_audit_events(target_user_id);


-- 008_payment_ledger_and_audit.sql
-- Immutable Payment Ledger, Fraud Incidents, and Cryptographic Audit Chain

CREATE TABLE IF NOT EXISTS tenant_payment_ledger (
    payment_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    org_name VARCHAR(255) NOT NULL,
    payment_method VARCHAR(64) NOT NULL,
    account_or_card_no VARCHAR(128) NOT NULL,
    transaction_reference VARCHAR(128) NOT NULL,
    amount_bdt NUMERIC(12, 2) NOT NULL,
    billing_cycle VARCHAR(32) NOT NULL DEFAULT 'MONTHLY',
    aegis_risk_score NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    verified_by VARCHAR(64) DEFAULT 'UNVERIFIED',
    paid_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_payment_trx UNIQUE (payment_method, transaction_reference)
);

CREATE INDEX IF NOT EXISTS idx_payment_ledger_org ON tenant_payment_ledger(org_id);
CREATE INDEX IF NOT EXISTS idx_payment_ledger_status ON tenant_payment_ledger(status);

CREATE TABLE IF NOT EXISTS aegis_security_incidents (
    incident_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    threat_type VARCHAR(64) NOT NULL,
    severity VARCHAR(32) NOT NULL,
    details TEXT NOT NULL,
    payload_snapshot TEXT DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aegis_incidents_org ON aegis_security_incidents(org_id);

CREATE TABLE IF NOT EXISTS audit_chain_ledger (
    event_id VARCHAR(64) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    actor_id VARCHAR(64) NOT NULL,
    action VARCHAR(128) NOT NULL,
    decision VARCHAR(32) NOT NULL,
    reason TEXT NOT NULL,
    prev_hash VARCHAR(128) NOT NULL,
    entry_hmac VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_chain_org ON audit_chain_ledger(org_id);

CREATE TABLE IF NOT EXISTS verified_mfs_transactions (
    mfs_trx_id VARCHAR(128) PRIMARY KEY,
    org_id VARCHAR(64) NOT NULL,
    payment_method VARCHAR(32) NOT NULL,
    amount_bdt NUMERIC(12, 2) NOT NULL,
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_verified_mfs_org ON verified_mfs_transactions(org_id);


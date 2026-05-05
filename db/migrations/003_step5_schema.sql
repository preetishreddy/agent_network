-- Migration 003: Step 5 schema additions

-- Add negotiating_positions to companies (persisted from onboarding)
ALTER TABLE companies ADD COLUMN IF NOT EXISTS negotiating_positions JSONB NOT NULL DEFAULT '{}';

-- Expand connections.status to include intermediate negotiation states
ALTER TABLE connections DROP CONSTRAINT IF EXISTS connections_status_check;
ALTER TABLE connections ADD CONSTRAINT connections_status_check
    CHECK (status IN ('pending', 'negotiating', 'contracting', 'certified', 'active', 'suspended', 'terminated'));

-- Add proposed_rules to connections (for contract versioner)
ALTER TABLE connections ADD COLUMN IF NOT EXISTS proposed_rules JSONB NOT NULL DEFAULT '[]';

-- Add escalation tracking fields
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'modified', 'expired'));
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS message_json JSONB;
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS triggered_rule JSONB;
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS sender_company_id UUID REFERENCES companies(company_id);
ALTER TABLE escalations ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- AgentNetwork Phase 1 Schema
-- Migration 001: Initial tables

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- COMPANIES
-- Stores each company on the AgentNetwork platform.
-- ─────────────────────────────────────────────
CREATE TABLE companies (
    company_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile             JSONB NOT NULL DEFAULT '{}',
    schema              JSONB NOT NULL DEFAULT '{}',
    agent_card_json     JSONB,
    agent_endpoint      TEXT,
    onboarding_status   TEXT NOT NULL DEFAULT 'pending'
                            CHECK (onboarding_status IN ('pending', 'in_progress', 'confirmed')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- CONNECTIONS
-- A connection is a relationship between two companies.
-- data_retention_mode is critical: all message-saving logic branches on it.
-- ─────────────────────────────────────────────
CREATE TABLE connections (
    connection_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_a_id        UUID NOT NULL REFERENCES companies(company_id),
    company_b_id        UUID NOT NULL REFERENCES companies(company_id),
    status              TEXT NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'active', 'suspended', 'terminated')),
    agreed_scope        JSONB NOT NULL DEFAULT '{}',
    autonomy_config     JSONB NOT NULL DEFAULT '{}',
    data_retention_mode TEXT NOT NULL
                            CHECK (data_retention_mode IN ('full_logging', 'metadata_only', 'ephemeral')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT no_self_connection CHECK (company_a_id <> company_b_id)
);

-- ─────────────────────────────────────────────
-- CAPABILITY CONTRACTS
-- Machine-readable rules for deterministic enforcement.
-- Checked by Python script only — no LLM interpretation.
-- ─────────────────────────────────────────────
CREATE TABLE capability_contracts (
    contract_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id       UUID NOT NULL REFERENCES connections(connection_id),
    rules_json          JSONB NOT NULL DEFAULT '{}',
    version_history     JSONB NOT NULL DEFAULT '[]',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- TEST SUITES
-- Prompts and scenarios used during certification.
-- Grows over time as production failures generate new cases.
-- ─────────────────────────────────────────────
CREATE TABLE test_suites (
    suite_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id       UUID NOT NULL REFERENCES connections(connection_id),
    test_cases          JSONB NOT NULL DEFAULT '[]',
    categories          TEXT[] NOT NULL DEFAULT '{}',
    expected_outcomes   JSONB NOT NULL DEFAULT '[]',
    version_history     JSONB NOT NULL DEFAULT '[]',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- CERTIFICATION RUNS
-- Results of running a test suite against a connection.
-- conversation_transcripts always stored — this is internal certification
-- data, not live business data, so data_retention_mode does not apply here.
-- ─────────────────────────────────────────────
CREATE TABLE certification_runs (
    run_id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id               UUID NOT NULL REFERENCES connections(connection_id),
    suite_id                    UUID NOT NULL REFERENCES test_suites(suite_id),
    conversation_transcripts    JSONB NOT NULL DEFAULT '[]',
    evaluation_scores           JSONB NOT NULL DEFAULT '{}',
    overall_outcome             TEXT NOT NULL
                                    CHECK (overall_outcome IN ('pass', 'fail')),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- ESCALATIONS
-- Always logged regardless of data_retention_mode.
-- message_id is a Firestore document ID (not a FK — cross-store reference).
-- ─────────────────────────────────────────────
CREATE TABLE escalations (
    escalation_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id       UUID NOT NULL REFERENCES connections(connection_id),
    message_id          TEXT,
    trigger_reason      TEXT NOT NULL
                            CHECK (trigger_reason IN (
                                'threshold_breach', 'out_of_scope',
                                'agent_uncertainty', 'quality_flag'
                            )),
    human_notified      JSONB,
    response            TEXT
                            CHECK (response IN (
                                'approve', 'modify', 'decline', 'answer_directly'
                            )),
    resolution_time     INTERVAL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- SECURITY EVENTS
-- Always logged regardless of data_retention_mode.
-- ─────────────────────────────────────────────
CREATE TABLE security_events (
    event_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id       UUID NOT NULL REFERENCES connections(connection_id),
    event_type          TEXT NOT NULL
                            CHECK (event_type IN (
                                'injection_attempt', 'anomaly_flag', 'blocked_message'
                            )),
    reasons             JSONB NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────
CREATE INDEX idx_connections_company_a ON connections(company_a_id);
CREATE INDEX idx_connections_company_b ON connections(company_b_id);
CREATE INDEX idx_connections_status    ON connections(status);
CREATE INDEX idx_capability_contracts_connection ON capability_contracts(connection_id);
CREATE INDEX idx_test_suites_connection          ON test_suites(connection_id);
CREATE INDEX idx_certification_runs_connection   ON certification_runs(connection_id);
CREATE INDEX idx_escalations_connection          ON escalations(connection_id);
CREATE INDEX idx_security_events_connection      ON security_events(connection_id);

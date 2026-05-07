-- AgentNetwork Migration 004: Platform Trace Logging
-- Adds a central table for high-fidelity event logging across the lifecycle.

CREATE TABLE platform_traces (
    trace_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id   UUID REFERENCES connections(connection_id),
    company_id      UUID REFERENCES companies(company_id),
    event_type      TEXT NOT NULL, -- 'onboarding_turn', 'contract_generation', 'proxy_decision', 'certification_test'
    source_module   TEXT NOT NULL, -- 'onboarding', 'contract', 'proxy', 'certification'
    payload         JSONB NOT NULL DEFAULT '{}', -- Request/Response, LLM Prompts, etc.
    metadata        JSONB NOT NULL DEFAULT '{}', -- Timestamps, models used, etc.
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_platform_traces_connection ON platform_traces(connection_id);
CREATE INDEX idx_platform_traces_company    ON platform_traces(company_id);
CREATE INDEX idx_platform_traces_event      ON platform_traces(event_type);

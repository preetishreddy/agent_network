-- AgentNetwork Phase 1 Schema
-- Migration 002: Demo company internal data tables
-- These tables are queried by the demo agents' tools in Step 3.

-- ─────────────────────────────────────────────
-- ACMECO — IoT components manufacturer
-- ─────────────────────────────────────────────
CREATE TABLE acmeco_products (
    product_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku             TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    category        TEXT NOT NULL,
    unit_price      NUMERIC(10,2) NOT NULL,
    inventory_count INTEGER NOT NULL DEFAULT 0,
    min_order_qty   INTEGER NOT NULL DEFAULT 1,
    pricing_tiers   JSONB NOT NULL DEFAULT '[]',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- WALMART — Large retailer, smart store initiative
-- autonomy_limit: max order value agent can approve without human sign-off
-- ─────────────────────────────────────────────
CREATE TABLE walmart_purchase_orders (
    po_id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_number           TEXT NOT NULL UNIQUE,
    vendor_name         TEXT NOT NULL,
    items               JSONB NOT NULL DEFAULT '[]',
    total_value         NUMERIC(12,2) NOT NULL,
    autonomy_limit      NUMERIC(12,2) NOT NULL DEFAULT 50000.00,
    status              TEXT NOT NULL DEFAULT 'draft'
                            CHECK (status IN ('draft', 'pending_approval', 'approved', 'rejected', 'fulfilled')),
    requires_human      BOOLEAN GENERATED ALWAYS AS (total_value > autonomy_limit) STORED,
    delivery_deadline   DATE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE walmart_approved_vendors (
    vendor_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_name     TEXT NOT NULL UNIQUE,
    category        TEXT NOT NULL,
    max_po_value    NUMERIC(12,2),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    notes           TEXT
);

-- ─────────────────────────────────────────────
-- SMALLSHOP — Small electronics retailer
-- Simple catalog, low volume, no complexity
-- ─────────────────────────────────────────────
CREATE TABLE smallshop_inventory (
    item_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku             TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    stock_count     INTEGER NOT NULL DEFAULT 0,
    reorder_point   INTEGER NOT NULL DEFAULT 5,
    supplier        TEXT,
    unit_cost       NUMERIC(10,2)
);

-- ─────────────────────────────────────────────
-- FREIGHTCO — Logistics provider
-- Routes, capacity, and live tracking
-- ─────────────────────────────────────────────
CREATE TABLE freightco_routes (
    route_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_code          TEXT NOT NULL UNIQUE,
    origin              TEXT NOT NULL,
    destination         TEXT NOT NULL,
    transit_days        INTEGER NOT NULL,
    capacity_kg         NUMERIC(10,2) NOT NULL,
    rate_per_kg         NUMERIC(8,2) NOT NULL,
    active              BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE freightco_shipments (
    shipment_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tracking_number     TEXT NOT NULL UNIQUE,
    route_id            UUID NOT NULL REFERENCES freightco_routes(route_id),
    client_name         TEXT NOT NULL,
    cargo_description   TEXT,
    weight_kg           NUMERIC(10,2),
    status              TEXT NOT NULL DEFAULT 'scheduled'
                            CHECK (status IN ('scheduled', 'in_transit', 'delivered', 'delayed')),
    scheduled_date      DATE,
    estimated_delivery  DATE,
    actual_delivery     DATE
);

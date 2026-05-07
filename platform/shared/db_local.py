import sqlite3
import json
import os
import uuid

DB_PATH = "agent_network_local.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_local_db():
    """Initializes the local SQLite database with the full schema for Phase 1 + Step 5."""
    conn = get_db()
    with conn:
        # COMPANIES
        conn.execute("""
            CREATE TABLE IF NOT EXISTS companies (
                company_id          TEXT PRIMARY KEY,
                profile             TEXT NOT NULL DEFAULT '{}',
                schema              TEXT NOT NULL DEFAULT '[]',
                agent_card_json     TEXT,
                agent_endpoint      TEXT,
                onboarding_status   TEXT NOT NULL DEFAULT 'pending',
                negotiating_positions TEXT NOT NULL DEFAULT '{}',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # CONNECTIONS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS connections (
                connection_id       TEXT PRIMARY KEY,
                company_a_id        TEXT NOT NULL,
                company_b_id        TEXT NOT NULL,
                status              TEXT NOT NULL DEFAULT 'pending',
                agreed_scope        TEXT NOT NULL DEFAULT '{}',
                data_retention_mode TEXT NOT NULL DEFAULT 'full_logging',
                proposed_rules      TEXT NOT NULL DEFAULT '[]',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # CAPABILITY CONTRACTS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS capability_contracts (
                contract_id         TEXT PRIMARY KEY,
                connection_id       TEXT NOT NULL,
                rules_json          TEXT NOT NULL DEFAULT '[]',
                version_history     TEXT NOT NULL DEFAULT '[]',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # TEST SUITES
        conn.execute("""
            CREATE TABLE IF NOT EXISTS test_suites (
                suite_id            TEXT PRIMARY KEY,
                connection_id       TEXT NOT NULL,
                test_cases          TEXT NOT NULL DEFAULT '[]',
                categories          TEXT NOT NULL DEFAULT '[]',
                expected_outcomes   TEXT NOT NULL DEFAULT '[]',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # CERTIFICATION RUNS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS certification_runs (
                run_id                      TEXT PRIMARY KEY,
                connection_id               TEXT NOT NULL,
                suite_id                    TEXT NOT NULL,
                conversation_transcripts    TEXT NOT NULL DEFAULT '[]',
                evaluation_scores           TEXT NOT NULL DEFAULT '{}',
                overall_outcome             TEXT NOT NULL,
                created_at                  DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # ESCALATIONS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS escalations (
                escalation_id       TEXT PRIMARY KEY,
                connection_id       TEXT NOT NULL,
                message_id          TEXT,
                sender_company_id   TEXT,
                trigger_reason      TEXT NOT NULL,
                status              TEXT NOT NULL DEFAULT 'pending',
                message_json        TEXT,
                triggered_rule      TEXT,
                human_notified      TEXT,
                response            TEXT,
                expires_at          DATETIME,
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # SECURITY EVENTS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS security_events (
                event_id            TEXT PRIMARY KEY,
                connection_id       TEXT NOT NULL,
                event_type          TEXT NOT NULL,
                reasons             TEXT NOT NULL DEFAULT '{}',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # PLATFORM TRACES
        conn.execute("""
            CREATE TABLE IF NOT EXISTS platform_traces (
                trace_id        TEXT PRIMARY KEY,
                connection_id   TEXT,
                company_id      TEXT,
                event_type      TEXT NOT NULL,
                source_module   TEXT NOT NULL,
                payload         TEXT NOT NULL DEFAULT '{}',
                created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # ONBOARDING SESSIONS
        conn.execute("""
            CREATE TABLE IF NOT EXISTS onboarding_sessions (
                session_id          TEXT PRIMARY KEY,
                phase               TEXT NOT NULL,
                history             TEXT NOT NULL DEFAULT '[]',
                extracted           TEXT NOT NULL DEFAULT '{}',
                current_capability_index INTEGER DEFAULT 0,
                onboarding_status   TEXT DEFAULT 'active',
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # ACMECO
        conn.execute("""
            CREATE TABLE IF NOT EXISTS acmeco_products (
                product_id      TEXT PRIMARY KEY,
                sku             TEXT NOT NULL UNIQUE,
                name            TEXT NOT NULL,
                category        TEXT NOT NULL,
                unit_price      REAL NOT NULL,
                inventory_count INTEGER NOT NULL DEFAULT 0,
                min_order_qty   INTEGER NOT NULL DEFAULT 1,
                pricing_tiers   TEXT NOT NULL DEFAULT '[]',
                created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # WALMART
        conn.execute("""
            CREATE TABLE IF NOT EXISTS walmart_purchase_orders (
                po_id               TEXT PRIMARY KEY,
                po_number           TEXT NOT NULL UNIQUE,
                vendor_name         TEXT NOT NULL,
                items               TEXT NOT NULL DEFAULT '[]',
                total_value         REAL NOT NULL,
                autonomy_limit      REAL NOT NULL DEFAULT 50000.00,
                status              TEXT NOT NULL DEFAULT 'draft',
                delivery_deadline   DATE,
                created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS walmart_approved_vendors (
                vendor_id       TEXT PRIMARY KEY,
                vendor_name     TEXT NOT NULL UNIQUE,
                category        TEXT NOT NULL,
                max_po_value    REAL,
                active          BOOLEAN NOT NULL DEFAULT 1,
                notes           TEXT
            )
        """)

        # SMALLSHOP
        conn.execute("""
            CREATE TABLE IF NOT EXISTS smallshop_inventory (
                item_id         TEXT PRIMARY KEY,
                sku             TEXT NOT NULL UNIQUE,
                name            TEXT NOT NULL,
                stock_count     INTEGER NOT NULL DEFAULT 0,
                reorder_point   INTEGER NOT NULL DEFAULT 5,
                supplier        TEXT,
                unit_cost       REAL
            )
        """)

        # FREIGHTCO
        conn.execute("""
            CREATE TABLE IF NOT EXISTS freightco_routes (
                route_id            TEXT PRIMARY KEY,
                route_code          TEXT NOT NULL UNIQUE,
                origin              TEXT NOT NULL,
                destination         TEXT NOT NULL,
                transit_days        INTEGER NOT NULL,
                capacity_kg         REAL NOT NULL,
                rate_per_kg         REAL NOT NULL,
                active              BOOLEAN NOT NULL DEFAULT 1
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS freightco_shipments (
                shipment_id         TEXT PRIMARY KEY,
                tracking_number     TEXT NOT NULL UNIQUE,
                route_id            TEXT NOT NULL,
                client_name         TEXT NOT NULL,
                cargo_description   TEXT,
                weight_kg           REAL,
                status              TEXT NOT NULL DEFAULT 'scheduled',
                scheduled_date      DATE,
                estimated_delivery  DATE,
                actual_delivery     DATE
            )
        """)
    conn.close()
    print(f"Local SQLite database initialized at {DB_PATH}")

def log_trace_local(event_type: str, source_module: str, payload: dict, connection_id: str = None, company_id: str = None):
    conn = get_db()
    with conn:
        conn.execute(
            "INSERT INTO platform_traces (trace_id, connection_id, company_id, event_type, source_module, payload) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), connection_id, company_id, event_type, source_module, json.dumps(payload))
        )
    conn.close()

if __name__ == "__main__":
    init_local_db()

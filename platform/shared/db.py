import json
import os
import psycopg2
import uuid

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

from platform.shared.db_local import log_trace_local

MOCK_DB = os.environ.get("MOCK_DB", "true").lower() == "true"

def log_trace(event_type: str, source_module: str, payload: dict, connection_id: str = None, company_id: str = None):
    """Logs a high-fidelity event for platform observability."""
    # Always log to local SQLite
    try:
        log_trace_local(event_type, source_module, payload, connection_id, company_id)
    except Exception as e:
        print(f"Local SQLite trace logging failed: {e}")

    if MOCK_DB:
        return

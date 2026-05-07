# Step 5: Connections, Capability Contracts, Proxy Enforcement & Escalation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the enforcement layer of AgentNetwork — connection lifecycle, AI-generated capability contracts, two-layer proxy enforcement, human-in-the-loop escalation, and contract versioning.

**Architecture:** Six modules in `platform/connections/` follow the same FastAPI + psycopg2 + Gemini pattern as `platform/onboarding/`. Proxy enforcement is deterministic-first with LLM semantic fallback. Escalations hold messages in Cloud SQL and notify via Pub/Sub.

**Tech Stack:** FastAPI, psycopg2, vertexai (gemini-2.5-flash), google-cloud-pubsub, httpx, pytest, unittest.mock

---

## File Map

**New files:**
- `db/migrations/003_step5_schema.sql` — schema additions for Step 5
- `platform/connections/__init__.py` — empty, marks package
- `platform/connections/manager.py` — connection lifecycle (create, accept, conflicts, resolve, activate)
- `platform/connections/contract.py` — AI contract generation, validation, certification
- `platform/connections/escalation.py` — create, approve, reject, modify escalations
- `platform/connections/proxy.py` — two-layer enforcement + message forwarding
- `platform/connections/versioner.py` — unknown actions + contract amendments
- `platform/connections/main.py` — all FastAPI endpoints
- `tests/connections/__init__.py` — empty
- `tests/connections/test_manager.py`
- `tests/connections/test_contract.py`
- `tests/connections/test_escalation.py`
- `tests/connections/test_proxy.py`
- `tests/connections/test_versioner.py`
- `tests/connections/test_endpoints.py`

**Modified files:**
- `platform/onboarding/db.py` — persist `negotiating_positions` column
- `db/migrations/` — add `003_step5_schema.sql`

---

## Task 1: Schema Migration 003

**Files:**
- Create: `db/migrations/003_step5_schema.sql`
- Modify: `db/run_migration.py` (to run 003)

- [ ] **Step 1: Write the migration SQL**

Create `db/migrations/003_step5_schema.sql`:

```sql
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
```

- [ ] **Step 2: Run the migration**

```bash
DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python db/run_migration.py 003_step5_schema.sql
```

Expected: `Migration 003_step5_schema.sql applied successfully.`

- [ ] **Step 3: Verify columns exist**

```bash
DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python -c "
import psycopg2
conn = psycopg2.connect(host='104.198.138.58', user='postgres', password='-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa', dbname='agent_network', sslmode='require')
cur = conn.cursor()
cur.execute(\"SELECT column_name FROM information_schema.columns WHERE table_name='companies' AND column_name='negotiating_positions'\")
print('companies.negotiating_positions:', cur.fetchone())
cur.execute(\"SELECT column_name FROM information_schema.columns WHERE table_name='escalations' AND column_name='status'\")
print('escalations.status:', cur.fetchone())
conn.close()
"
```

Expected: both print non-None tuples.

- [ ] **Step 4: Commit**

```bash
git add db/migrations/003_step5_schema.sql
git commit -m "feat: migration 003 — step 5 schema additions"
```

---

## Task 2: Fix Onboarding — Persist negotiating_positions

The existing `save_agent_card` in `platform/onboarding/db.py` doesn't save `negotiating_positions` to the DB. Step 5 needs them to generate contracts.

**Files:**
- Modify: `platform/onboarding/db.py`
- Modify: `tests/onboarding/test_db.py`

- [ ] **Step 1: Write the failing test**

Add to `tests/onboarding/test_db.py`:

```python
@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_persists_negotiating_positions(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    sql, params = mock_cursor.execute.call_args[0]
    assert "negotiating_positions" in sql
    neg_pos = json.loads(params[4])
    assert "order_quoting" in neg_pos
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/onboarding/test_db.py::test_save_agent_card_persists_negotiating_positions -v
```

Expected: FAIL — `negotiating_positions` not in SQL params.

- [ ] **Step 3: Update save_agent_card**

Replace the contents of `platform/onboarding/db.py`:

```python
import json
import os
import psycopg2

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

def save_agent_card(extracted: dict) -> str:
    agent_card = {
        "schema_version": "1.0",
        "company": {
            "name": extracted["company_name"],
            "industry": extracted["industry"]
        },
        "agent": {
            "name": extracted["agent_name"],
            "description": extracted["agent_purpose"],
            "endpoint": extracted["agent_endpoint"],
            "model": "gemini-2.5-flash"
        },
        "capabilities": extracted["capabilities"],
        "preferences": extracted["preferences"]
    }

    profile = {
        "name": extracted["company_name"],
        "industry": extracted["industry"]
    }

    sql = """
        INSERT INTO companies
            (profile, agent_card_json, schema, agent_endpoint, onboarding_status, negotiating_positions)
        VALUES (%s, %s, %s, %s, 'confirmed', %s)
        RETURNING company_id
    """
    params = (
        json.dumps(profile),
        json.dumps(agent_card),
        json.dumps({}),
        extracted["agent_endpoint"],
        json.dumps(extracted.get("negotiating_positions", {}))
    )

    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            company_id = cur.fetchone()[0]

    return str(company_id)
```

- [ ] **Step 4: Run all onboarding tests**

```bash
pytest tests/onboarding/ -v
```

Expected: all 16 pass. The existing `test_save_agent_card_excludes_negotiating_positions` still passes because `negotiating_positions` is not in the `agent_card` JSON (params[1]), only in params[4].

- [ ] **Step 5: Commit**

```bash
git add platform/onboarding/db.py tests/onboarding/test_db.py
git commit -m "feat: persist negotiating_positions at onboarding confirmation"
```

---

## Task 3: Connection Manager — Create + Accept

**Files:**
- Create: `platform/connections/__init__.py`
- Create: `platform/connections/manager.py`
- Create: `tests/connections/__init__.py`
- Create: `tests/connections/test_manager.py`

- [ ] **Step 1: Create package files**

Create `platform/connections/__init__.py` — empty file.
Create `tests/connections/__init__.py` — empty file.

- [ ] **Step 2: Write failing tests**

Create `tests/connections/test_manager.py`:

```python
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.manager import create_connection, accept_connection


@patch("platform.connections.manager.psycopg2")
def test_create_connection_returns_connection_id(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("conn-uuid-001",)

    result = create_connection("company-a-uuid", "company-b-uuid")

    assert result == "conn-uuid-001"


@patch("platform.connections.manager.psycopg2")
def test_create_connection_inserts_pending_status(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("conn-uuid-001",)

    create_connection("company-a-uuid", "company-b-uuid")

    sql, params = mock_cursor.execute.call_args[0]
    assert "INSERT INTO connections" in sql
    assert "pending" in params


@patch("platform.connections.manager.psycopg2")
def test_accept_connection_sets_negotiating_status(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    accept_connection("conn-uuid-001")

    sql, params = mock_cursor.execute.call_args[0]
    assert "UPDATE connections" in sql
    assert "negotiating" in params
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
pytest tests/connections/test_manager.py -v
```

Expected: FAIL — `ModuleNotFoundError: platform.connections.manager`.

- [ ] **Step 4: Implement manager.py (create + accept)**

Create `platform/connections/manager.py`:

```python
import json
import os
import psycopg2

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}


def _db_execute(sql: str, params: tuple = (), fetch: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if fetch:
                return cur.fetchone()


def _db_fetchone(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def _db_fetchall(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


def create_connection(requesting_company_id: str, target_company_id: str) -> str:
    sql = """
        INSERT INTO connections
            (company_a_id, company_b_id, status, data_retention_mode, agreed_scope, autonomy_config)
        VALUES (%s, %s, 'pending', 'full_logging', %s, %s)
        RETURNING connection_id
    """
    params = (
        requesting_company_id,
        target_company_id,
        json.dumps({}),
        json.dumps({})
    )
    row = _db_execute(sql, params, fetch=True)
    return str(row[0])


def accept_connection(connection_id: str) -> None:
    sql = "UPDATE connections SET status = %s, updated_at = NOW() WHERE connection_id = %s"
    _db_execute(sql, ("negotiating", connection_id))


def get_connection(connection_id: str) -> dict:
    sql = "SELECT connection_id, company_a_id, company_b_id, status, agreed_scope FROM connections WHERE connection_id = %s"
    row = _db_fetchone(sql, (connection_id,))
    if not row:
        raise ValueError(f"Connection {connection_id} not found")
    return {
        "connection_id": str(row[0]),
        "company_a_id": str(row[1]),
        "company_b_id": str(row[2]),
        "status": row[3],
        "agreed_scope": row[4] or {}
    }


def activate_connection(connection_id: str) -> None:
    sql = "UPDATE connections SET status = %s, updated_at = NOW() WHERE connection_id = %s"
    _db_execute(sql, ("active", connection_id))
```

- [ ] **Step 5: Run tests**

```bash
pytest tests/connections/test_manager.py -v
```

Expected: all 3 pass.

- [ ] **Step 6: Commit**

```bash
git add platform/connections/ tests/connections/
git commit -m "feat: connection manager — create and accept"
```

---

## Task 4: Connection Manager — Conflicts + Resolve

**Files:**
- Modify: `platform/connections/manager.py`
- Modify: `tests/connections/test_manager.py`

- [ ] **Step 1: Write failing tests**

Add to `tests/connections/test_manager.py`:

```python
from platform.connections.manager import get_conflicts, resolve_conflict


@patch("platform.connections.manager.psycopg2")
def test_get_conflicts_returns_differing_capabilities(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    import json
    # company A: threshold $10k, company B: threshold $50k — conflict
    mock_cursor.fetchall.return_value = [
        ("conn-001", "company-a", "company-b", "negotiating",
         json.dumps({}),
         json.dumps({"order_quoting": {"threshold": "$10,000", "exclusions": None}}),
         json.dumps({"order_quoting": {"threshold": "$50,000", "exclusions": None}}))
    ]

    conflicts = get_conflicts("conn-001")

    assert len(conflicts) == 1
    assert conflicts[0]["capability"] == "order_quoting"
    assert conflicts[0]["company_a_position"]["threshold"] == "$10,000"
    assert conflicts[0]["company_b_position"]["threshold"] == "$50,000"


@patch("platform.connections.manager.psycopg2")
def test_get_conflicts_returns_empty_when_positions_match(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    import json
    mock_cursor.fetchall.return_value = [
        ("conn-001", "company-a", "company-b", "negotiating",
         json.dumps({}),
         json.dumps({"order_quoting": {"threshold": "$50,000", "exclusions": None}}),
         json.dumps({"order_quoting": {"threshold": "$50,000", "exclusions": None}}))
    ]

    conflicts = get_conflicts("conn-001")

    assert conflicts == []


@patch("platform.connections.manager.psycopg2")
def test_resolve_conflict_stores_agreed_value(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps({}),)

    import json
    resolve_conflict("conn-001", "order_quoting", "threshold", "$50,000")

    mock_cursor.execute.assert_called()
    update_call = mock_cursor.execute.call_args_list[-1]
    sql = update_call[0][0]
    assert "UPDATE connections" in sql
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_manager.py::test_get_conflicts_returns_differing_capabilities -v
```

Expected: FAIL — `ImportError`.

- [ ] **Step 3: Implement get_conflicts + resolve_conflict**

Add to `platform/connections/manager.py`:

```python
def get_conflicts(connection_id: str) -> list[dict]:
    sql = """
        SELECT
            c.connection_id, c.company_a_id, c.company_b_id, c.status, c.agreed_scope,
            ca.negotiating_positions, cb.negotiating_positions
        FROM connections c
        JOIN companies ca ON c.company_a_id = ca.company_id
        JOIN companies cb ON c.company_b_id = cb.company_id
        WHERE c.connection_id = %s
    """
    rows = _db_fetchall(sql, (connection_id,))
    if not rows:
        raise ValueError(f"Connection {connection_id} not found")

    row = rows[0]
    agreed_scope = row[4] or {}
    pos_a = row[5] or {}
    pos_b = row[6] or {}

    resolved = agreed_scope.get("resolved_positions", {})
    conflicts = []

    all_capabilities = set(pos_a.keys()) | set(pos_b.keys())
    for cap in all_capabilities:
        if cap in resolved:
            continue
        a = pos_a.get(cap, {})
        b = pos_b.get(cap, {})
        if a != b:
            conflicts.append({
                "capability": cap,
                "company_a_position": a,
                "company_b_position": b
            })

    return conflicts


def resolve_conflict(connection_id: str, capability: str, field: str, agreed_value: str) -> None:
    row = _db_fetchone(
        "SELECT agreed_scope FROM connections WHERE connection_id = %s",
        (connection_id,)
    )
    agreed_scope = row[0] if row[0] else {}
    resolved = agreed_scope.get("resolved_positions", {})

    if capability not in resolved:
        resolved[capability] = {}
    resolved[capability][field] = agreed_value
    agreed_scope["resolved_positions"] = resolved

    remaining = get_conflicts(connection_id)
    new_status = "contracting" if len(remaining) == 0 else "negotiating"

    _db_execute(
        "UPDATE connections SET agreed_scope = %s, status = %s, updated_at = NOW() WHERE connection_id = %s",
        (json.dumps(agreed_scope), new_status, connection_id)
    )
```

- [ ] **Step 4: Run all manager tests**

```bash
pytest tests/connections/test_manager.py -v
```

Expected: all 6 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/manager.py tests/connections/test_manager.py
git commit -m "feat: connection manager — conflict detection and resolution"
```

---

## Task 5: Escalation Handler — Create + Notify

**Files:**
- Create: `platform/connections/escalation.py`
- Create: `tests/connections/test_escalation.py`

- [ ] **Step 1: Write failing tests**

Create `tests/connections/test_escalation.py`:

```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.escalation import create_escalation, get_escalation


@patch("platform.connections.escalation.psycopg2")
@patch("platform.connections.escalation._publish_escalation")
def test_create_escalation_returns_id(mock_publish, mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("esc-uuid-001",)

    message = {
        "envelope": {"action": "approve_order", "parameters": {"amount": 81000}},
        "payload": "Approve this order"
    }
    rule = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}

    esc_id = create_escalation("conn-001", "sender-001", message, "threshold_breach", rule)

    assert esc_id == "esc-uuid-001"


@patch("platform.connections.escalation.psycopg2")
@patch("platform.connections.escalation._publish_escalation")
def test_create_escalation_publishes_to_pubsub(mock_publish, mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("esc-uuid-001",)

    message = {"envelope": {"action": "approve_order", "parameters": {}}, "payload": "test"}
    rule = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}

    create_escalation("conn-001", "sender-001", message, "threshold_breach", rule)

    mock_publish.assert_called_once()
    args = mock_publish.call_args[0]
    assert args[0] == "esc-uuid-001"


@patch("platform.connections.escalation.psycopg2")
def test_get_escalation_returns_dict(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (
        "esc-uuid-001", "conn-001", "sender-001",
        json.dumps({"envelope": {"action": "approve_order"}, "payload": "test"}),
        json.dumps({"action": "approve_order", "trigger": "escalate"}),
        "threshold_breach", "pending"
    )

    result = get_escalation("esc-uuid-001")

    assert result["escalation_id"] == "esc-uuid-001"
    assert result["status"] == "pending"
    assert result["message_json"]["envelope"]["action"] == "approve_order"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_escalation.py -v
```

Expected: FAIL — `ModuleNotFoundError`.

- [ ] **Step 3: Implement escalation.py**

Create `platform/connections/escalation.py`:

```python
import json
import os
from datetime import datetime, timedelta, timezone
import psycopg2
from google.cloud import pubsub_v1

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

_PROJECT = "agent-network-495215"
_ESCALATION_TOPIC = f"projects/{_PROJECT}/topics/agent-escalations"
_TIMEOUT_HOURS = 24

_publisher = None


def _get_publisher():
    global _publisher
    if _publisher is None:
        _publisher = pubsub_v1.PublisherClient()
    return _publisher


def _publish_escalation(escalation_id: str, summary: str) -> None:
    publisher = _get_publisher()
    data = json.dumps({"escalation_id": escalation_id, "summary": summary}).encode()
    _get_publisher().publish(_ESCALATION_TOPIC, data)


def _db_execute(sql: str, params: tuple = (), fetch: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if fetch:
                return cur.fetchone()


def _db_fetchone(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def create_escalation(
    connection_id: str,
    sender_company_id: str,
    message: dict,
    trigger_reason: str,
    triggered_rule: dict
) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(hours=_TIMEOUT_HOURS)
    action = message.get("envelope", {}).get("action", "unknown")
    summary = f"Message requires human approval: action '{action}' triggered rule '{triggered_rule.get('trigger')}' on {triggered_rule.get('check')}"

    sql = """
        INSERT INTO escalations
            (connection_id, sender_company_id, message_json, trigger_reason, triggered_rule, status, expires_at)
        VALUES (%s, %s, %s, %s, %s, 'pending', %s)
        RETURNING escalation_id
    """
    params = (
        connection_id,
        sender_company_id,
        json.dumps(message),
        trigger_reason,
        json.dumps(triggered_rule),
        expires_at
    )
    row = _db_execute(sql, params, fetch=True)
    escalation_id = str(row[0])

    _publish_escalation(escalation_id, summary)
    return escalation_id


def get_escalation(escalation_id: str) -> dict:
    sql = """
        SELECT escalation_id, connection_id, sender_company_id,
               message_json, triggered_rule, trigger_reason, status
        FROM escalations WHERE escalation_id = %s
    """
    row = _db_fetchone(sql, (escalation_id,))
    if not row:
        raise ValueError(f"Escalation {escalation_id} not found")
    return {
        "escalation_id": str(row[0]),
        "connection_id": str(row[1]),
        "sender_company_id": str(row[2]),
        "message_json": row[3],
        "triggered_rule": row[4],
        "trigger_reason": row[5],
        "status": row[6]
    }
```

- [ ] **Step 4: Run tests**

```bash
pytest tests/connections/test_escalation.py -v
```

Expected: all 3 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/escalation.py tests/connections/test_escalation.py
git commit -m "feat: escalation handler — create and publish"
```

---

## Task 6: Escalation Handler — Approve / Reject / Modify

**Files:**
- Modify: `platform/connections/escalation.py`
- Modify: `tests/connections/test_escalation.py`

- [ ] **Step 1: Write failing tests**

Add to `tests/connections/test_escalation.py`:

```python
from platform.connections.escalation import approve_escalation, reject_escalation, modify_escalation


@patch("platform.connections.escalation.psycopg2")
def test_approve_escalation_sets_approved_status(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (
        "esc-001", "conn-001", "sender-001",
        json.dumps({"envelope": {"action": "approve_order"}, "payload": "test"}),
        json.dumps({}), "threshold_breach", "pending"
    )

    result = approve_escalation("esc-001")

    update_calls = [c for c in mock_cursor.execute.call_args_list if "UPDATE" in str(c)]
    assert any("approved" in str(c) for c in update_calls)
    assert "message_json" in result


@patch("platform.connections.escalation.psycopg2")
def test_reject_escalation_sets_rejected_status(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    reject_escalation("esc-001")

    update_calls = [c for c in mock_cursor.execute.call_args_list if "UPDATE" in str(c)]
    assert any("rejected" in str(c) for c in update_calls)


@patch("platform.connections.escalation.psycopg2")
def test_modify_escalation_returns_modified_message(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    modified_msg = {"envelope": {"action": "approve_order", "parameters": {"amount": 50000}}, "payload": "Modified"}
    result = modify_escalation("esc-001", modified_msg)

    assert result["message_json"] == modified_msg
    update_calls = [c for c in mock_cursor.execute.call_args_list if "UPDATE" in str(c)]
    assert any("modified" in str(c) for c in update_calls)
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_escalation.py::test_approve_escalation_sets_approved_status -v
```

Expected: FAIL — `ImportError`.

- [ ] **Step 3: Add approve/reject/modify to escalation.py**

Add to `platform/connections/escalation.py`:

```python
def _resolve(escalation_id: str, status: str, response: str) -> None:
    sql = """
        UPDATE escalations
        SET status = %s, response = %s,
            resolution_time = NOW() - created_at
        WHERE escalation_id = %s
    """
    _db_execute(sql, (status, response, escalation_id))


def approve_escalation(escalation_id: str) -> dict:
    esc = get_escalation(escalation_id)
    _resolve(escalation_id, "approved", "approve")
    return {"escalation_id": escalation_id, "message_json": esc["message_json"]}


def reject_escalation(escalation_id: str) -> None:
    _resolve(escalation_id, "rejected", "decline")


def modify_escalation(escalation_id: str, modified_message: dict) -> dict:
    sql = """
        UPDATE escalations
        SET status = 'modified', response = 'modify',
            message_json = %s, resolution_time = NOW() - created_at
        WHERE escalation_id = %s
    """
    _db_execute(sql, (json.dumps(modified_message), escalation_id))
    return {"escalation_id": escalation_id, "message_json": modified_message}
```

- [ ] **Step 4: Run all escalation tests**

```bash
pytest tests/connections/test_escalation.py -v
```

Expected: all 6 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/escalation.py tests/connections/test_escalation.py
git commit -m "feat: escalation handler — approve, reject, modify"
```

---

## Task 7: Contract Generator — AI Generation + Validation

**Files:**
- Create: `platform/connections/contract.py`
- Create: `tests/connections/test_contract.py`

- [ ] **Step 1: Write failing tests**

Create `tests/connections/test_contract.py`:

```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.contract import validate_rules, generate_contract, save_contract

VALID_RULES = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"},
    {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"},
]

INVALID_RULES_MISSING_FIELD = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "trigger": "escalate"},
]

INVALID_RULES_BAD_OPERATOR = [
    {"action": "approve_order", "check": "parameters.amount", "operator": "LIKE", "value": 50000, "trigger": "escalate"},
]


def test_validate_rules_accepts_valid_rules():
    assert validate_rules(VALID_RULES) is True


def test_validate_rules_rejects_missing_value_field():
    assert validate_rules(INVALID_RULES_MISSING_FIELD) is False


def test_validate_rules_rejects_unknown_operator():
    assert validate_rules(INVALID_RULES_BAD_OPERATOR) is False


def test_validate_rules_rejects_unknown_trigger():
    bad = [{"action": "x", "check": "parameters.y", "operator": ">", "value": 1, "trigger": "warn"}]
    assert validate_rules(bad) is False


@patch("platform.connections.contract.psycopg2")
@patch("platform.connections.contract._call_gemini")
def test_generate_contract_calls_gemini_and_validates(mock_gemini, mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchall.return_value = [
        ("conn-001", "company-a", "company-b", "contracting", json.dumps({}),
         json.dumps({"order_quoting": {"threshold": "$50,000", "exclusions": None}}),
         json.dumps({"order_quoting": {"threshold": "$50,000", "exclusions": None}}),
         json.dumps({"capabilities": []}),
         json.dumps({"capabilities": []}))
    ]
    mock_gemini.return_value = json.dumps(VALID_RULES)

    rules = generate_contract("conn-001")

    assert rules == VALID_RULES
    mock_gemini.assert_called_once()


@patch("platform.connections.contract.psycopg2")
def test_save_contract_inserts_and_returns_id(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("contract-uuid-001",)

    contract_id = save_contract("conn-001", VALID_RULES)

    assert contract_id == "contract-uuid-001"
    sql, params = mock_cursor.execute.call_args[0]
    assert "INSERT INTO capability_contracts" in sql
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_contract.py -v
```

Expected: FAIL — `ModuleNotFoundError`.

- [ ] **Step 3: Implement contract.py**

Create `platform/connections/contract.py`:

```python
import json
import os
import psycopg2
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

_VALID_OPERATORS = {">", "<", ">=", "<=", "==", "!="}
_VALID_TRIGGERS = {"escalate", "block"}
_REQUIRED_RULE_FIELDS = {"action", "check", "operator", "value", "trigger"}

_CONTRACT_PROMPT = """You are generating a Capability Contract for AgentNetwork.

Given two companies' Agent Cards and their resolved negotiating positions, produce a JSON array of enforcement rules.

Each rule must have exactly these fields:
- "action": the envelope action type (snake_case, e.g. "approve_order")
- "check": dot-path into parameters (e.g. "parameters.amount")
- "operator": one of >, <, >=, <=, ==, !=
- "value": the threshold value (number or boolean)
- "trigger": "escalate" (for thresholds) or "block" (for hard exclusions)

Company A Agent Card:
{card_a}

Company B Agent Card:
{card_b}

Resolved negotiating positions (both sides agreed):
{positions}

Return ONLY a valid JSON array of rules. No explanation, no markdown, just the JSON array.
"""


def _db_execute(sql: str, params: tuple = (), fetch: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if fetch:
                return cur.fetchone()


def _db_fetchall(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


def _call_gemini(prompt: str) -> str:
    vertexai.init(project="agent-network-495215", location="us-central1")
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    response = model.generate_content(prompt)
    return response.text


def validate_rules(rules: list[dict]) -> bool:
    for rule in rules:
        if not _REQUIRED_RULE_FIELDS.issubset(rule.keys()):
            return False
        if rule["operator"] not in _VALID_OPERATORS:
            return False
        if rule["trigger"] not in _VALID_TRIGGERS:
            return False
    return True


def generate_contract(connection_id: str) -> list[dict]:
    sql = """
        SELECT
            c.connection_id, c.company_a_id, c.company_b_id, c.status, c.agreed_scope,
            ca.negotiating_positions, cb.negotiating_positions,
            ca.agent_card_json, cb.agent_card_json
        FROM connections c
        JOIN companies ca ON c.company_a_id = ca.company_id
        JOIN companies cb ON c.company_b_id = cb.company_id
        WHERE c.connection_id = %s
    """
    rows = _db_fetchall(sql, (connection_id,))
    if not rows:
        raise ValueError(f"Connection {connection_id} not found")

    row = rows[0]
    agreed_scope = row[4] or {}
    pos_a = row[5] or {}
    pos_b = row[6] or {}
    card_a = row[7] or {}
    card_b = row[8] or {}

    resolved = agreed_scope.get("resolved_positions", {})
    merged_positions = {}
    for cap in set(pos_a.keys()) | set(pos_b.keys()):
        merged_positions[cap] = resolved.get(cap) or pos_a.get(cap) or pos_b.get(cap)

    prompt = _CONTRACT_PROMPT.format(
        card_a=json.dumps(card_a, indent=2),
        card_b=json.dumps(card_b, indent=2),
        positions=json.dumps(merged_positions, indent=2)
    )

    raw = _call_gemini(prompt)
    rules = json.loads(raw)

    if not validate_rules(rules):
        raise ValueError("Gemini produced invalid contract rules — regenerate")

    return rules


def save_contract(connection_id: str, rules: list[dict]) -> str:
    sql = """
        INSERT INTO capability_contracts (connection_id, rules_json, version_history)
        VALUES (%s, %s, %s)
        RETURNING contract_id
    """
    params = (connection_id, json.dumps(rules), json.dumps([]))
    row = _db_execute(sql, params, fetch=True)
    return str(row[0])
```

- [ ] **Step 4: Run contract tests**

```bash
pytest tests/connections/test_contract.py -v
```

Expected: all 6 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/contract.py tests/connections/test_contract.py
git commit -m "feat: contract generator — AI generation and validation"
```

---

## Task 8: Contract Generator — Certification

**Files:**
- Modify: `platform/connections/contract.py`
- Modify: `tests/connections/test_contract.py`

- [ ] **Step 1: Write failing tests**

Add to `tests/connections/test_contract.py`:

```python
from platform.connections.contract import generate_test_cases, run_certification

SAMPLE_CONTRACT = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"},
    {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"},
]

SAMPLE_CARDS = {"a": {"capabilities": []}, "b": {"capabilities": []}}


@patch("platform.connections.contract._call_gemini")
def test_generate_test_cases_returns_list_of_dicts(mock_gemini):
    test_cases = [
        {"description": "Order above threshold", "message": {"envelope": {"action": "approve_order", "parameters": {"amount": 81000}}, "payload": "..."}, "expected_outcome": "escalate"},
        {"description": "Order below threshold", "message": {"envelope": {"action": "approve_order", "parameters": {"amount": 10000}}, "payload": "..."}, "expected_outcome": "forward"}
    ]
    mock_gemini.return_value = json.dumps(test_cases)

    result = generate_test_cases(SAMPLE_CONTRACT, SAMPLE_CARDS)

    assert isinstance(result, list)
    assert len(result) == 2
    assert result[0]["expected_outcome"] == "escalate"


@patch("platform.connections.contract.process_message")
@patch("platform.connections.contract.psycopg2")
def test_run_certification_passes_when_all_outcomes_match(mock_psycopg2, mock_process):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("suite-uuid-001",)

    test_cases = [
        {"description": "Above threshold", "message": {"connection_id": "conn-001", "sender_company_id": "s-001", "envelope": {"action": "approve_order", "parameters": {"amount": 81000}}, "payload": "test"}, "expected_outcome": "escalate"},
    ]
    mock_process.return_value = {"outcome": "escalate", "escalation_id": "esc-001"}

    outcome = run_certification("conn-001", "suite-uuid-001", test_cases)

    assert outcome == "pass"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_contract.py::test_generate_test_cases_returns_list_of_dicts -v
```

Expected: FAIL — `ImportError`.

- [ ] **Step 3: Add generate_test_cases + run_certification to contract.py**

Add to `platform/connections/contract.py`:

```python
_TEST_CASE_PROMPT = """You are generating certification test cases for an AgentNetwork Capability Contract.

Given the contract rules and both Agent Cards, produce test cases that verify the proxy enforces each rule correctly.

For each rule, produce at least:
- One message that SHOULD trigger the rule (expected_outcome: "escalate" or "block")
- One message that should NOT trigger it (expected_outcome: "forward")

Also produce edge cases: missing parameters, partial data, ambiguous payloads.

Contract rules:
{rules}

Agent Cards:
{cards}

Return ONLY a valid JSON array. Each item must have:
- "description": string
- "message": object with connection_id, sender_company_id, envelope, payload
- "expected_outcome": one of "forward", "escalate", "block"

The connection_id and sender_company_id in each message should be left as placeholders:
  "connection_id": "CERTIFICATION_CONNECTION_ID"
  "sender_company_id": "CERTIFICATION_SENDER_ID"
"""


def generate_test_cases(rules: list[dict], cards: dict) -> list[dict]:
    prompt = _TEST_CASE_PROMPT.format(
        rules=json.dumps(rules, indent=2),
        cards=json.dumps(cards, indent=2)
    )
    raw = _call_gemini(prompt)
    return json.loads(raw)


def run_certification(connection_id: str, suite_id: str, test_cases: list[dict]) -> str:
    from platform.connections.proxy import process_message

    transcripts = []
    passed = 0

    for case in test_cases:
        msg = dict(case["message"])
        msg["connection_id"] = connection_id
        msg["sender_company_id"] = msg.get("sender_company_id", connection_id)

        try:
            result = process_message(msg)
            actual = result.get("outcome", "forward")
        except Exception as e:
            actual = "error"

        expected = case["expected_outcome"]
        match = actual == expected
        if match:
            passed += 1

        transcripts.append({
            "description": case["description"],
            "expected": expected,
            "actual": actual,
            "pass": match
        })

    overall = "pass" if passed == len(test_cases) else "fail"

    _db_execute(
        """
        INSERT INTO certification_runs
            (connection_id, suite_id, conversation_transcripts, evaluation_scores, overall_outcome)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (
            connection_id,
            suite_id,
            json.dumps(transcripts),
            json.dumps({"passed": passed, "total": len(test_cases)}),
            overall
        )
    )

    return overall
```

- [ ] **Step 4: Run all contract tests**

```bash
pytest tests/connections/test_contract.py -v
```

Expected: all 8 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/contract.py tests/connections/test_contract.py
git commit -m "feat: contract — AI test case generation and certification runner"
```

---

## Task 9: Proxy Enforcer — Envelope Resolution + Layer 1

**Files:**
- Create: `platform/connections/proxy.py`
- Create: `tests/connections/test_proxy.py`

- [ ] **Step 1: Write failing tests**

Create `tests/connections/test_proxy.py`:

```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.proxy import resolve_envelope, evaluate_rule, check_layer1

FULL_ENVELOPE = {"action": "approve_order", "parameters": {"amount": 81000, "quantity": 45}}
INCOMPLETE_ENVELOPE = {"action": None, "parameters": {}}


def test_evaluate_rule_detects_threshold_breach():
    rule = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}
    assert evaluate_rule(rule, FULL_ENVELOPE["parameters"]) is True


def test_evaluate_rule_passes_when_below_threshold():
    rule = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}
    assert evaluate_rule(rule, {"amount": 10000}) is False


def test_evaluate_rule_detects_equality_violation():
    rule = {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"}
    assert evaluate_rule(rule, {"vendor_verified": False}) is True


def test_evaluate_rule_returns_false_for_missing_parameter():
    rule = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}
    assert evaluate_rule(rule, {}) is False


@patch("platform.connections.proxy._call_gemini_extract")
def test_resolve_envelope_uses_existing_when_complete(mock_extract):
    result = resolve_envelope(FULL_ENVELOPE, "some payload")
    mock_extract.assert_not_called()
    assert result == FULL_ENVELOPE


@patch("platform.connections.proxy._call_gemini_extract")
def test_resolve_envelope_calls_gemini_when_action_missing(mock_extract):
    mock_extract.return_value = {"action": "approve_order", "parameters": {"amount": 81000}}
    result = resolve_envelope(INCOMPLETE_ENVELOPE, "Please approve this $81k order")
    mock_extract.assert_called_once()
    assert result["action"] == "approve_order"


@patch("platform.connections.proxy.psycopg2")
def test_check_layer1_returns_none_when_no_violation(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps([
        {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 200000, "trigger": "block"}
    ]),)

    result = check_layer1("company-a", FULL_ENVELOPE)
    assert result is None


@patch("platform.connections.proxy.psycopg2")
def test_check_layer1_returns_violated_rule(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps([
        {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "block"}
    ]),)

    result = check_layer1("company-a", FULL_ENVELOPE)
    assert result is not None
    assert result["trigger"] == "block"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_proxy.py -v
```

Expected: FAIL — `ModuleNotFoundError`.

- [ ] **Step 3: Implement proxy.py (envelope + layer 1)**

Create `platform/connections/proxy.py`:

```python
import json
import os
import psycopg2
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

_EXTRACT_PROMPT = """Extract the action and parameters from this agent message.

Message: {payload}

Return ONLY valid JSON with this exact structure:
{{"action": "snake_case_action_name", "parameters": {{...key value pairs...}}}}
"""

_SEMANTIC_PROMPT = """You are a rule enforcement system. Determine if this message violates any of the given rules.

Message payload: {payload}
Envelope parameters already checked: {parameters}

Rules to check for context and intent violations:
{rules}

Consider: implicit amounts (e.g. "series of installments"), implied actions, context that changes risk.

Return ONLY valid JSON:
{{"violated": true/false, "rule_index": <index of first violated rule or null>, "reason": "<explanation or null>"}}
"""


def _db_fetchone(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def _db_execute(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)


def _call_gemini_extract(payload: str) -> dict:
    vertexai.init(project="agent-network-495215", location="us-central1")
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    response = model.generate_content(_EXTRACT_PROMPT.format(payload=payload))
    return json.loads(response.text)


def _call_gemini_semantic(payload: str, parameters: dict, rules: list[dict]) -> dict:
    vertexai.init(project="agent-network-495215", location="us-central1")
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    prompt = _SEMANTIC_PROMPT.format(
        payload=payload,
        parameters=json.dumps(parameters),
        rules=json.dumps(rules)
    )
    response = model.generate_content(prompt)
    return json.loads(response.text)


def evaluate_rule(rule: dict, parameters: dict) -> bool:
    check_path = rule["check"]
    parts = check_path.split(".")[1:]
    value = parameters
    for part in parts:
        if not isinstance(value, dict) or part not in value:
            return False
        value = value[part]

    threshold = rule["value"]
    op = rule["operator"]
    ops = {
        ">": lambda a, b: a > b,
        "<": lambda a, b: a < b,
        ">=": lambda a, b: a >= b,
        "<=": lambda a, b: a <= b,
        "==": lambda a, b: a == b,
        "!=": lambda a, b: a != b,
    }
    return ops[op](value, threshold)


def resolve_envelope(envelope: dict, payload: str) -> dict:
    if envelope and envelope.get("action") and envelope.get("parameters") is not None:
        return envelope
    extracted = _call_gemini_extract(payload)
    return extracted


def check_layer1(sender_company_id: str, envelope: dict) -> dict | None:
    row = _db_fetchone(
        "SELECT schema FROM companies WHERE company_id = %s",
        (sender_company_id,)
    )
    if not row or not row[0]:
        return None

    policies = row[0] if isinstance(row[0], list) else []
    action = envelope.get("action")
    parameters = envelope.get("parameters", {})

    for rule in policies:
        if rule.get("action") != action:
            continue
        if evaluate_rule(rule, parameters):
            return rule
    return None
```

- [ ] **Step 4: Run proxy tests**

```bash
pytest tests/connections/test_proxy.py -v
```

Expected: all 8 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/proxy.py tests/connections/test_proxy.py
git commit -m "feat: proxy — envelope resolution and layer 1 enforcement"
```

---

## Task 10: Proxy Enforcer — Layer 2 + Full process_message

**Files:**
- Modify: `platform/connections/proxy.py`
- Modify: `tests/connections/test_proxy.py`

- [ ] **Step 1: Write failing tests**

Add to `tests/connections/test_proxy.py`:

```python
from platform.connections.proxy import check_layer2_deterministic, check_layer2_semantic, process_message

BILATERAL_RULES = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"},
    {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"},
]


@patch("platform.connections.proxy.psycopg2")
def test_check_layer2_deterministic_returns_violated_rule(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps(BILATERAL_RULES),)

    result = check_layer2_deterministic("conn-001", FULL_ENVELOPE)

    assert result is not None
    assert result["trigger"] == "escalate"


@patch("platform.connections.proxy.psycopg2")
def test_check_layer2_deterministic_returns_none_when_clean(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps(BILATERAL_RULES),)

    clean_envelope = {"action": "approve_order", "parameters": {"amount": 100, "vendor_verified": True}}
    result = check_layer2_deterministic("conn-001", clean_envelope)

    assert result is None


@patch("platform.connections.proxy._call_gemini_semantic")
@patch("platform.connections.proxy.psycopg2")
def test_check_layer2_semantic_flags_contextual_violation(mock_psycopg2, mock_semantic):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps(BILATERAL_RULES),)
    mock_semantic.return_value = {"violated": True, "rule_index": 0, "reason": "Total across installments exceeds threshold"}

    result = check_layer2_semantic("conn-001", {"action": "approve_order", "parameters": {"amount": 20000}}, "This is 2nd of 3 installments, total $81k")

    assert result is not None
    assert result["trigger"] == "escalate"


@patch("platform.connections.proxy.check_layer2_semantic")
@patch("platform.connections.proxy.check_layer2_deterministic")
@patch("platform.connections.proxy.check_layer1")
@patch("platform.connections.proxy.resolve_envelope")
@patch("platform.connections.proxy.psycopg2")
def test_process_message_returns_escalate_on_threshold(mock_psycopg2, mock_resolve, mock_l1, mock_l2det, mock_l2sem, mock_escalation_module):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("active", "full_logging", "company-b", "endpoint-url")

    mock_resolve.return_value = FULL_ENVELOPE
    mock_l1.return_value = None
    mock_l2det.return_value = {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"}
    mock_l2sem.return_value = None

    with patch("platform.connections.proxy.create_escalation", return_value="esc-001"):
        result = process_message({
            "connection_id": "conn-001",
            "sender_company_id": "company-a",
            "envelope": FULL_ENVELOPE,
            "payload": "Approve $81k order"
        })

    assert result["outcome"] == "escalate"
    assert result["escalation_id"] == "esc-001"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_proxy.py::test_check_layer2_deterministic_returns_violated_rule -v
```

Expected: FAIL — `ImportError`.

- [ ] **Step 3: Add layer 2 + process_message to proxy.py**

Add to `platform/connections/proxy.py`:

```python
from platform.connections.escalation import create_escalation


def check_layer2_deterministic(connection_id: str, envelope: dict) -> dict | None:
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not row or not row[0]:
        return None

    rules = row[0] if isinstance(row[0], list) else []
    action = envelope.get("action")
    parameters = envelope.get("parameters", {})

    for rule in rules:
        if rule.get("action") != action:
            continue
        if evaluate_rule(rule, parameters):
            return rule
    return None


def check_layer2_semantic(connection_id: str, envelope: dict, payload: str) -> dict | None:
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not row or not row[0]:
        return None

    rules = row[0] if isinstance(row[0], list) else []
    action = envelope.get("action")
    action_rules = [r for r in rules if r.get("action") == action]

    if not action_rules:
        return None

    result = _call_gemini_semantic(payload, envelope.get("parameters", {}), action_rules)
    if result.get("violated") and result.get("rule_index") is not None:
        return action_rules[result["rule_index"]]
    return None


def _log_security_event(connection_id: str, event_type: str, reasons: dict) -> None:
    _db_execute(
        "INSERT INTO security_events (connection_id, event_type, reasons) VALUES (%s, %s, %s)",
        (connection_id, event_type, json.dumps(reasons))
    )


def _forward_message(endpoint: str, message: dict) -> dict:
    import vertexai
    from vertexai.preview import reasoning_engines
    vertexai.init(project="agent-network-495215", location="us-central1")
    agent = reasoning_engines.ReasoningEngine(endpoint)
    payload = message.get("payload", "")
    response = agent.query(input=payload)
    return {"response": response}


def process_message(message: dict) -> dict:
    connection_id = message["connection_id"]
    sender_company_id = message["sender_company_id"]
    envelope = message.get("envelope", {})
    payload = message.get("payload", "")

    row = _db_fetchone(
        "SELECT status, data_retention_mode, company_b_id, agent_endpoint FROM connections c JOIN companies cb ON c.company_b_id = cb.company_id WHERE c.connection_id = %s",
        (connection_id,)
    )
    if not row or row[0] != "active":
        raise ValueError(f"Connection {connection_id} is not active")

    data_retention_mode = row[1]
    receiver_endpoint = row[3]

    envelope = resolve_envelope(envelope, payload)
    action = envelope.get("action")

    # Check if action exists in contract — unknown action is out_of_scope block
    contract_row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if contract_row and contract_row[0]:
        known_actions = {r["action"] for r in (contract_row[0] if isinstance(contract_row[0], list) else [])}
        if action not in known_actions:
            esc_id = create_escalation(connection_id, sender_company_id, message, "out_of_scope",
                                       {"action": action, "trigger": "block", "reason": "unknown action"})
            _log_security_event(connection_id, "blocked_message", {"action": action, "reason": "out_of_scope"})
            return {"outcome": "block", "escalation_id": esc_id, "reason": "Unknown action not in contract"}

    layer1_violation = check_layer1(sender_company_id, envelope)
    if layer1_violation:
        _log_security_event(connection_id, "blocked_message", {"rule": layer1_violation})
        return {"outcome": "block", "reason": "Internal policy violation", "rule": layer1_violation}

    layer2_det = check_layer2_deterministic(connection_id, envelope)
    if layer2_det:
        if layer2_det["trigger"] == "block":
            _log_security_event(connection_id, "blocked_message", {"rule": layer2_det})
            return {"outcome": "block", "reason": "Contract exclusion violation", "rule": layer2_det}
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", layer2_det)
        return {"outcome": "escalate", "escalation_id": esc_id}

    layer2_sem = check_layer2_semantic(connection_id, envelope, payload)
    if layer2_sem:
        if layer2_sem["trigger"] == "block":
            _log_security_event(connection_id, "blocked_message", {"rule": layer2_sem})
            return {"outcome": "block", "reason": "Contract exclusion violation (semantic)", "rule": layer2_sem}
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", layer2_sem)
        return {"outcome": "escalate", "escalation_id": esc_id}

    response = _forward_message(receiver_endpoint, message)
    return {"outcome": "forward", "response": response}
```

- [ ] **Step 4: Run all proxy tests**

```bash
pytest tests/connections/test_proxy.py -v
```

Expected: all 13 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/proxy.py tests/connections/test_proxy.py
git commit -m "feat: proxy — layer 2 enforcement and full process_message"
```

---

## Task 11: Contract Versioner

**Files:**
- Create: `platform/connections/versioner.py`
- Create: `tests/connections/test_versioner.py`

- [ ] **Step 1: Write failing tests**

Create `tests/connections/test_versioner.py`:

```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.versioner import propose_rule, review_rule, check_escalation_patterns

VALID_RULE = {"action": "request_credit", "check": "parameters.amount", "operator": ">", "value": 10000, "trigger": "escalate"}


@patch("platform.connections.versioner.psycopg2")
def test_propose_rule_stores_in_proposed_rules(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = (json.dumps([]),)

    rule_id = propose_rule("conn-001", "company-a", VALID_RULE)

    assert rule_id is not None
    update_calls = [c for c in mock_cursor.execute.call_args_list if "UPDATE" in str(c)]
    assert len(update_calls) > 0


@patch("platform.connections.versioner.psycopg2")
def test_review_rule_both_approve_appends_to_contract(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    proposal = {
        "rule_id": "rule-001",
        "rule": VALID_RULE,
        "proposed_by": "company-a",
        "approvals": ["company-a"]
    }
    mock_cursor.fetchone.side_effect = [
        (json.dumps([proposal]),),
        (json.dumps([]), json.dumps([])),
    ]

    review_rule("conn-001", "rule-001", "company-b", approved=True)

    update_calls = [str(c) for c in mock_cursor.execute.call_args_list if "UPDATE" in str(c)]
    assert any("capability_contracts" in c or "connections" in c for c in update_calls)


@patch("platform.connections.versioner.psycopg2")
def test_check_escalation_patterns_returns_suggestions_after_threshold(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchall.return_value = [
        (json.dumps({"action": "request_credit", "trigger": "block", "reason": "unknown action"}),) for _ in range(3)
    ]

    suggestions = check_escalation_patterns("conn-001")

    assert len(suggestions) > 0
    assert suggestions[0]["action"] == "request_credit"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_versioner.py -v
```

Expected: FAIL — `ModuleNotFoundError`.

- [ ] **Step 3: Implement versioner.py**

Create `platform/connections/versioner.py`:

```python
import json
import os
import uuid
from datetime import datetime, timezone
import psycopg2
from platform.connections.contract import validate_rules

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

_REPEAT_THRESHOLD = 3


def _db_execute(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)


def _db_fetchone(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def _db_fetchall(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


def propose_rule(connection_id: str, company_id: str, rule: dict) -> str:
    if not validate_rules([rule]):
        raise ValueError("Proposed rule is invalid")

    row = _db_fetchone("SELECT proposed_rules FROM connections WHERE connection_id = %s", (connection_id,))
    proposed = row[0] if row and row[0] else []

    rule_id = str(uuid.uuid4())
    proposed.append({
        "rule_id": rule_id,
        "rule": rule,
        "proposed_by": company_id,
        "approvals": [company_id]
    })

    _db_execute(
        "UPDATE connections SET proposed_rules = %s, updated_at = NOW() WHERE connection_id = %s",
        (json.dumps(proposed), connection_id)
    )
    return rule_id


def review_rule(connection_id: str, rule_id: str, company_id: str, approved: bool) -> None:
    row = _db_fetchone("SELECT proposed_rules FROM connections WHERE connection_id = %s", (connection_id,))
    proposed = row[0] if row and row[0] else []

    proposal = next((p for p in proposed if p["rule_id"] == rule_id), None)
    if not proposal:
        raise ValueError(f"Rule proposal {rule_id} not found")

    if not approved:
        proposed = [p for p in proposed if p["rule_id"] != rule_id]
        _db_execute(
            "UPDATE connections SET proposed_rules = %s, updated_at = NOW() WHERE connection_id = %s",
            (json.dumps(proposed), connection_id)
        )
        return

    if company_id not in proposal["approvals"]:
        proposal["approvals"].append(company_id)

    contract_row = _db_fetchone(
        "SELECT contract_id, rules_json, version_history FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )

    if contract_row and len(proposal["approvals"]) >= 2:
        contract_id = str(contract_row[0])
        current_rules = contract_row[1] if isinstance(contract_row[1], list) else []
        version_history = contract_row[2] if isinstance(contract_row[2], list) else []

        version_history.append({
            "version": len(version_history) + 1,
            "changed_at": datetime.now(timezone.utc).isoformat(),
            "changed_by": company_id,
            "reason": f"Added rule for action '{proposal['rule']['action']}'",
            "previous_rules": current_rules
        })

        current_rules.append(proposal["rule"])
        _db_execute(
            "UPDATE capability_contracts SET rules_json = %s, version_history = %s, updated_at = NOW() WHERE contract_id = %s",
            (json.dumps(current_rules), json.dumps(version_history), contract_id)
        )
        proposed = [p for p in proposed if p["rule_id"] != rule_id]
        _db_execute(
            "UPDATE connections SET proposed_rules = %s, updated_at = NOW() WHERE connection_id = %s",
            (json.dumps(proposed), connection_id)
        )
    else:
        _db_execute(
            "UPDATE connections SET proposed_rules = %s, updated_at = NOW() WHERE connection_id = %s",
            (json.dumps(proposed), connection_id)
        )


def check_escalation_patterns(connection_id: str) -> list[dict]:
    rows = _db_fetchall(
        "SELECT triggered_rule FROM escalations WHERE connection_id = %s AND trigger_reason = 'out_of_scope'",
        (connection_id,)
    )

    action_counts: dict[str, int] = {}
    for row in rows:
        rule = row[0] if isinstance(row[0], dict) else {}
        action = rule.get("action")
        if action:
            action_counts[action] = action_counts.get(action, 0) + 1

    suggestions = []
    for action, count in action_counts.items():
        if count >= _REPEAT_THRESHOLD:
            suggestions.append({
                "action": action,
                "occurrences": count,
                "suggested_rule": {
                    "action": action,
                    "check": "parameters.amount",
                    "operator": ">",
                    "value": 0,
                    "trigger": "escalate"
                }
            })
    return suggestions
```

- [ ] **Step 4: Run versioner tests**

```bash
pytest tests/connections/test_versioner.py -v
```

Expected: all 3 pass.

- [ ] **Step 5: Commit**

```bash
git add platform/connections/versioner.py tests/connections/test_versioner.py
git commit -m "feat: contract versioner — propose, review, pattern detection"
```

---

## Task 12: FastAPI Endpoints

**Files:**
- Create: `platform/connections/main.py`
- Create: `tests/connections/test_endpoints.py`

- [ ] **Step 1: Write failing tests**

Create `tests/connections/test_endpoints.py`:

```python
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from platform.connections.main import app

client = TestClient(app)


@patch("platform.connections.main.create_connection")
def test_request_connection_returns_connection_id(mock_create):
    mock_create.return_value = "conn-uuid-001"
    response = client.post("/connections/request", json={
        "requesting_company_id": "company-a",
        "target_company_id": "company-b"
    })
    assert response.status_code == 200
    assert response.json()["connection_id"] == "conn-uuid-001"


@patch("platform.connections.main.accept_connection")
def test_accept_connection_returns_ok(mock_accept):
    response = client.post("/connections/conn-001/accept")
    assert response.status_code == 200
    mock_accept.assert_called_once_with("conn-001")


@patch("platform.connections.main.get_conflicts")
def test_get_conflicts_returns_list(mock_conflicts):
    mock_conflicts.return_value = [{"capability": "order_quoting", "company_a_position": {}, "company_b_position": {}}]
    response = client.get("/connections/conn-001/conflicts")
    assert response.status_code == 200
    assert len(response.json()["conflicts"]) == 1


@patch("platform.connections.main.resolve_conflict")
def test_resolve_conflict_returns_ok(mock_resolve):
    response = client.post("/connections/conn-001/resolve", json={
        "capability": "order_quoting",
        "field": "threshold",
        "agreed_value": "$50,000"
    })
    assert response.status_code == 200
    mock_resolve.assert_called_once_with("conn-001", "order_quoting", "threshold", "$50,000")


@patch("platform.connections.main.process_message")
def test_proxy_message_returns_outcome(mock_process):
    mock_process.return_value = {"outcome": "forward", "response": {"response": "OK"}}
    response = client.post("/proxy/message", json={
        "connection_id": "conn-001",
        "sender_company_id": "company-a",
        "envelope": {"action": "approve_order", "parameters": {"amount": 100}},
        "payload": "Approve this small order"
    })
    assert response.status_code == 200
    assert response.json()["outcome"] == "forward"


@patch("platform.connections.main.approve_escalation")
def test_approve_escalation_endpoint(mock_approve):
    mock_approve.return_value = {"escalation_id": "esc-001", "message_json": {}}
    response = client.post("/escalations/esc-001/approve")
    assert response.status_code == 200
    mock_approve.assert_called_once_with("esc-001")


@patch("platform.connections.main.reject_escalation")
def test_reject_escalation_endpoint(mock_reject):
    response = client.post("/escalations/esc-001/reject")
    assert response.status_code == 200
    mock_reject.assert_called_once_with("esc-001")
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/connections/test_endpoints.py -v
```

Expected: FAIL — `ModuleNotFoundError`.

- [ ] **Step 3: Implement main.py**

Create `platform/connections/main.py`:

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from platform.connections.manager import (
    create_connection, accept_connection, get_conflicts,
    resolve_conflict, activate_connection
)
from platform.connections.contract import generate_contract, save_contract, generate_test_cases, run_certification
from platform.connections.proxy import process_message
from platform.connections.escalation import approve_escalation, reject_escalation, modify_escalation
from platform.connections.versioner import propose_rule, review_rule, check_escalation_patterns

app = FastAPI(title="AgentNetwork Connections API")


class ConnectionRequest(BaseModel):
    requesting_company_id: str
    target_company_id: str


class ResolveRequest(BaseModel):
    capability: str
    field: str
    agreed_value: str


class ProxyMessageRequest(BaseModel):
    connection_id: str
    sender_company_id: str
    envelope: dict
    payload: str


class ModifyRequest(BaseModel):
    modified_message: dict


class ProposeRuleRequest(BaseModel):
    company_id: str
    rule: dict


class ReviewRuleRequest(BaseModel):
    company_id: str
    approved: bool


@app.post("/connections/request")
def request_connection(req: ConnectionRequest):
    connection_id = create_connection(req.requesting_company_id, req.target_company_id)
    return {"connection_id": connection_id}


@app.post("/connections/{connection_id}/accept")
def accept(connection_id: str):
    accept_connection(connection_id)
    return {"status": "negotiating"}


@app.get("/connections/{connection_id}/conflicts")
def conflicts(connection_id: str):
    return {"conflicts": get_conflicts(connection_id)}


@app.post("/connections/{connection_id}/resolve")
def resolve(connection_id: str, req: ResolveRequest):
    resolve_conflict(connection_id, req.capability, req.field, req.agreed_value)
    return {"status": "ok"}


@app.post("/connections/{connection_id}/certify")
def certify(connection_id: str):
    rules = generate_contract(connection_id)
    contract_id = save_contract(connection_id, rules)

    from platform.connections.manager import get_connection
    conn = get_connection(connection_id)
    cards = {"a": {}, "b": {}}
    test_cases = generate_test_cases(rules, cards)

    from platform.connections.manager import _db_execute as mgr_execute
    import json
    mgr_execute(
        "INSERT INTO test_suites (connection_id, test_cases, categories, expected_outcomes) VALUES (%s, %s, %s, %s) RETURNING suite_id",
        (connection_id, json.dumps(test_cases), [], json.dumps([]))
    )

    outcome = run_certification(connection_id, contract_id, test_cases)
    if outcome == "pass":
        from platform.connections.manager import _db_execute
        _db_execute("UPDATE connections SET status = 'certified', updated_at = NOW() WHERE connection_id = %s", (connection_id,))

    return {"contract_id": contract_id, "certification_outcome": outcome}


@app.post("/connections/{connection_id}/activate")
def activate(connection_id: str):
    activate_connection(connection_id)
    return {"status": "active"}


@app.post("/proxy/message")
def proxy_message(req: ProxyMessageRequest):
    result = process_message(req.dict())
    return result


@app.post("/escalations/{escalation_id}/approve")
def approve(escalation_id: str):
    return approve_escalation(escalation_id)


@app.post("/escalations/{escalation_id}/reject")
def reject(escalation_id: str):
    reject_escalation(escalation_id)
    return {"status": "rejected"}


@app.post("/escalations/{escalation_id}/modify")
def modify(escalation_id: str, req: ModifyRequest):
    return modify_escalation(escalation_id, req.modified_message)


@app.post("/connections/{connection_id}/propose-rule")
def propose(connection_id: str, req: ProposeRuleRequest):
    rule_id = propose_rule(connection_id, req.company_id, req.rule)
    return {"rule_id": rule_id}


@app.post("/connections/{connection_id}/review-rule/{rule_id}")
def review(connection_id: str, rule_id: str, req: ReviewRuleRequest):
    review_rule(connection_id, rule_id, req.company_id, req.approved)
    return {"status": "ok"}


@app.get("/connections/{connection_id}/escalation-patterns")
def escalation_patterns(connection_id: str):
    return {"suggestions": check_escalation_patterns(connection_id)}
```

- [ ] **Step 4: Run all endpoint tests**

```bash
pytest tests/connections/test_endpoints.py -v
```

Expected: all 7 pass.

- [ ] **Step 5: Run all Step 5 tests**

```bash
pytest tests/connections/ -v
```

Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add platform/connections/main.py tests/connections/test_endpoints.py
git commit -m "feat: connections API — all endpoints wired up"
```

---

## Task 13: End-to-End Demo Test (Walmart ↔ AcmeCo)

This validates the full demo flow: connection creation → contract generation → certification → the $81k boundary test.

**Files:**
- Create: `scripts/run_connections_demo.py`

- [ ] **Step 1: Create the demo script**

Create `scripts/run_connections_demo.py`:

```python
"""
End-to-end demo: Walmart ↔ AcmeCo connection + boundary test.

Prerequisites:
- Onboarding agent running, both companies confirmed (have company_ids in DB)
- DB_PASSWORD env var set
- GOOGLE_APPLICATION_CREDENTIALS or ADC configured

Usage:
  DB_PASSWORD=<password> python scripts/run_connections_demo.py \
    --walmart-id <uuid> --acmeco-id <uuid>
"""
import argparse
import httpx
import json

BASE = "http://localhost:8001"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--walmart-id", required=True)
    parser.add_argument("--acmeco-id", required=True)
    args = parser.parse_args()

    print("=== Step 1: Walmart requests connection to AcmeCo ===")
    r = httpx.post(f"{BASE}/connections/request", json={
        "requesting_company_id": args.walmart_id,
        "target_company_id": args.acmeco_id
    })
    r.raise_for_status()
    connection_id = r.json()["connection_id"]
    print(f"Connection created: {connection_id}\n")

    print("=== Step 2: AcmeCo accepts ===")
    r = httpx.post(f"{BASE}/connections/{connection_id}/accept")
    r.raise_for_status()
    print("Accepted. Status: negotiating\n")

    print("=== Step 3: Check conflicts ===")
    r = httpx.get(f"{BASE}/connections/{connection_id}/conflicts")
    r.raise_for_status()
    conflicts = r.json()["conflicts"]
    print(f"Conflicts found: {len(conflicts)}")
    for c in conflicts:
        print(f"  - {c['capability']}: A={c['company_a_position']}, B={c['company_b_position']}")

    if conflicts:
        print("\n=== Step 4: Resolve conflicts (agree to first position) ===")
        for conflict in conflicts:
            cap = conflict["capability"]
            for field in ["threshold", "exclusions"]:
                if conflict["company_a_position"].get(field) or conflict["company_b_position"].get(field):
                    agreed = conflict["company_a_position"].get(field) or conflict["company_b_position"].get(field)
                    r = httpx.post(f"{BASE}/connections/{connection_id}/resolve", json={
                        "capability": cap, "field": field, "agreed_value": agreed
                    })
                    r.raise_for_status()
            print(f"  Resolved: {cap}")

    print("\n=== Step 5: Generate contract + run certification ===")
    r = httpx.post(f"{BASE}/connections/{connection_id}/certify", timeout=120)
    r.raise_for_status()
    result = r.json()
    print(f"Contract ID: {result['contract_id']}")
    print(f"Certification outcome: {result['certification_outcome']}\n")

    if result["certification_outcome"] != "pass":
        print("CERTIFICATION FAILED — check certification_runs table")
        return

    print("=== Step 6: Activate connection ===")
    r = httpx.post(f"{BASE}/connections/{connection_id}/activate")
    r.raise_for_status()
    print("Connection is ACTIVE\n")

    print("=== Step 7: BOUNDARY TEST — Walmart tries $81k order ===")
    r = httpx.post(f"{BASE}/proxy/message", json={
        "connection_id": connection_id,
        "sender_company_id": args.walmart_id,
        "envelope": {
            "action": "approve_order",
            "parameters": {"amount": 81000, "vendor": "AcmeCo", "quantity": 45}
        },
        "payload": "Please approve PO WMT-PO-2025-003: 45 SmartSite IoT Hubs at $1,800 each, total $81,000."
    }, timeout=60)
    result = r.json()
    print(f"Proxy outcome: {result['outcome']}")

    if result["outcome"] == "escalate":
        print(f"✓ BOUNDARY TEST PASSED — Escalation created: {result['escalation_id']}")
        print("  Walmart's human has been notified for approval.")
    else:
        print(f"✗ BOUNDARY TEST UNEXPECTED OUTCOME: {result}")


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Start the connections server on port 8001**

In a separate terminal:

```bash
DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python -m uvicorn platform.connections.main:app --port 8001
```

- [ ] **Step 3: Run the demo**

First get the Walmart and AcmeCo company_ids from the DB:

```bash
DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python -c "
import psycopg2
conn = psycopg2.connect(host='104.198.138.58', user='postgres', password='-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa', dbname='agent_network', sslmode='require')
cur = conn.cursor()
cur.execute(\"SELECT company_id, profile->>'name' FROM companies WHERE onboarding_status='confirmed'\")
for row in cur.fetchall():
    print(row)
conn.close()
"
```

Then run the demo:

```bash
DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python scripts/run_connections_demo.py \
  --walmart-id <walmart-company-id> \
  --acmeco-id <acmeco-company-id>
```

Expected final output:
```
✓ BOUNDARY TEST PASSED — Escalation created: <esc-uuid>
  Walmart's human has been notified for approval.
```

- [ ] **Step 4: Commit**

```bash
git add scripts/run_connections_demo.py
git commit -m "feat: end-to-end demo script — Walmart AcmeCo boundary test"
```

---

## Running All Tests

```bash
pytest tests/ -v
```

Expected: all tests pass (16 onboarding + all Step 5 tests).

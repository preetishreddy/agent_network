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


def _parse(value):
    if isinstance(value, str):
        return json.loads(value)
    return value or []


def propose_rule(connection_id: str, company_id: str, rule: dict) -> str:
    if not validate_rules([rule]):
        raise ValueError("Proposed rule is invalid")

    row = _db_fetchone("SELECT proposed_rules FROM connections WHERE connection_id = %s", (connection_id,))
    proposed = _parse(row[0]) if row and row[0] is not None else []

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
    proposed = _parse(row[0]) if row and row[0] is not None else []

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
        current_rules = _parse(contract_row[1]) if len(contract_row) > 1 and contract_row[1] is not None else []
        version_history = _parse(contract_row[2]) if len(contract_row) > 2 and contract_row[2] is not None else []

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
        rule = _parse(row[0]) if row[0] is not None else {}
        if not isinstance(rule, dict):
            rule = {}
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

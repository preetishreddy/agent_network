from platform.shared.db_local import get_db
import json
import os
import uuid
from datetime import datetime, timedelta, timezone

_TIMEOUT_HOURS = 24

def _db_execute(sql: str, params: tuple = (), fetch: bool = False, check_rowcount: bool = False):
    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute(sql.replace("%s", "?").replace("NOW()", "CURRENT_TIMESTAMP"), params)
        if check_rowcount and cur.rowcount == 0:
            raise ValueError("No rows affected")
        if fetch:
            return cur.fetchone()
    conn.close()


def _db_fetchone(sql: str, params: tuple = ()):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(sql.replace("%s", "?").replace("NOW()", "CURRENT_TIMESTAMP"), params)
    row = cur.fetchone()
    conn.close()
    return row


def create_escalation(
    connection_id: str,
    sender_company_id: str,
    message: dict,
    trigger_reason: str,
    triggered_rule: dict
) -> str:
    escalation_id = str(uuid.uuid4())
    expires_at = (datetime.now(timezone.utc) + timedelta(hours=_TIMEOUT_HOURS)).isoformat()
    action = message.get("envelope", {}).get("action", "unknown")
    summary = f"Message requires human approval: action '{action}' triggered rule '{triggered_rule.get('trigger')}' on {triggered_rule.get('check')}"

    sql = """
        INSERT INTO escalations
            (escalation_id, connection_id, sender_company_id, message_json, trigger_reason, triggered_rule, status, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
    """
    params = (
        escalation_id,
        connection_id,
        sender_company_id,
        json.dumps(message),
        trigger_reason,
        json.dumps(triggered_rule),
        expires_at
    )
    _db_execute(sql, params)

    print(f"ESCALATION CREATED: {escalation_id} - {summary}")
    return escalation_id


def get_escalation(escalation_id: str) -> dict:
    sql = """
        SELECT escalation_id, connection_id, sender_company_id,
               message_json, triggered_rule, trigger_reason, status
        FROM escalations WHERE escalation_id = ?
    """
    row = _db_fetchone(sql, (escalation_id,))
    if not row:
        raise ValueError(f"Escalation {escalation_id} not found")
    return {
        "escalation_id": str(row[0]),
        "connection_id": str(row[1]),
        "sender_company_id": str(row[2]),
        "message_json": row[3] if isinstance(row[3], dict) else json.loads(row[3]),
        "triggered_rule": row[4] if isinstance(row[4], dict) else json.loads(row[4]),
        "trigger_reason": row[5],
        "status": row[6]
    }


def _resolve(escalation_id: str, status: str, response: str, message_json: dict = None) -> None:
    if message_json is not None:
        sql = """
            UPDATE escalations
            SET status = ?, response = ?,
                message_json = ?, created_at = CURRENT_TIMESTAMP
            WHERE escalation_id = ? AND status = 'pending'
        """
        _db_execute(sql, (status, response, json.dumps(message_json), escalation_id), check_rowcount=True)
    else:
        sql = """
            UPDATE escalations
            SET status = ?, response = ?,
                created_at = CURRENT_TIMESTAMP
            WHERE escalation_id = ? AND status = 'pending'
        """
        _db_execute(sql, (status, response, escalation_id), check_rowcount=True)


def approve_escalation(escalation_id: str) -> dict:
    esc = get_escalation(escalation_id)
    if esc["status"] != "pending":
        raise ValueError(f"Escalation {escalation_id} is already {esc['status']}")
    _resolve(escalation_id, "approved", "approve")
    return {"escalation_id": escalation_id, "message_json": esc["message_json"]}


def reject_escalation(escalation_id: str) -> None:
    _resolve(escalation_id, "rejected", "decline")


def modify_escalation(escalation_id: str, modified_message: dict) -> dict:
    _resolve(escalation_id, "modified", "modify", message_json=modified_message)
    return {"escalation_id": escalation_id, "message_json": modified_message}

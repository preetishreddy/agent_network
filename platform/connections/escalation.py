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
    publisher.publish(_ESCALATION_TOPIC, data)


def _db_execute(sql: str, params: tuple = (), fetch: bool = False, check_rowcount: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if check_rowcount and cur.rowcount == 0:
                raise ValueError("No rows affected")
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
        "message_json": row[3] if isinstance(row[3], dict) else json.loads(row[3]),
        "triggered_rule": row[4] if isinstance(row[4], dict) else json.loads(row[4]),
        "trigger_reason": row[5],
        "status": row[6]
    }


def _resolve(escalation_id: str, status: str, response: str, message_json: dict = None) -> None:
    if message_json is not None:
        sql = """
            UPDATE escalations
            SET status = %s, response = %s,
                message_json = %s, resolution_time = NOW() - created_at
            WHERE escalation_id = %s AND status = 'pending'
        """
        _db_execute(sql, (status, response, json.dumps(message_json), escalation_id), check_rowcount=True)
    else:
        sql = """
            UPDATE escalations
            SET status = %s, response = %s,
                resolution_time = NOW() - created_at
            WHERE escalation_id = %s AND status = 'pending'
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

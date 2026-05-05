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

import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.proxy import resolve_envelope, evaluate_rule, check_layer1, check_layer2_deterministic, check_layer2_semantic, process_message

FULL_ENVELOPE = {"action": "approve_order", "parameters": {"amount": 81000, "quantity": 45}}
INCOMPLETE_ENVELOPE = {"action": None, "parameters": {}}

BILATERAL_RULES = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"},
    {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"},
]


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
def test_process_message_returns_escalate_on_threshold(mock_psycopg2, mock_resolve, mock_l1, mock_l2det, mock_l2sem):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    # First call: connection status query, Second call: capability_contracts query
    mock_cursor.fetchone.side_effect = [
        ("active", "full_logging", "company-b", "endpoint-url"),
        (json.dumps(BILATERAL_RULES),)
    ]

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

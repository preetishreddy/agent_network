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

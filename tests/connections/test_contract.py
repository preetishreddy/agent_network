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


def test_validate_rules_rejects_empty_list():
    assert validate_rules([]) is False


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
        ("conn-001", "company-a", "company-b", "contracting", {},
         {"order_quoting": {"threshold": "$50,000", "exclusions": None}},
         {"order_quoting": {"threshold": "$50,000", "exclusions": None}},
         {"capabilities": []},
         {"capabilities": []})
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

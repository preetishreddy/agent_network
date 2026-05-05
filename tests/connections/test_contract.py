import json
import pytest
from unittest.mock import MagicMock, patch

from platform.connections.contract import validate_rules, generate_contract, save_contract, generate_test_cases, run_certification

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

SAMPLE_CONTRACT = [
    {"action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate"},
    {"action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": False, "trigger": "block"},
]

SAMPLE_CARDS = {"a": {"capabilities": []}, "b": {"capabilities": []}}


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


@patch("platform.connections.contract.process_message")
@patch("platform.connections.contract.psycopg2")
def test_run_certification_fails_when_outcome_mismatches(mock_psycopg2, mock_process):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

    test_cases = [
        {"description": "Should escalate", "message": {"connection_id": "conn-001", "sender_company_id": "s-001", "envelope": {"action": "approve_order", "parameters": {"amount": 81000}}, "payload": "test"}, "expected_outcome": "escalate"},
    ]
    mock_process.return_value = {"outcome": "forward"}

    outcome = run_certification("conn-001", "suite-uuid-001", test_cases)

    assert outcome == "fail"


@patch("platform.connections.contract._call_gemini")
def test_generate_test_cases_raises_on_invalid_json(mock_gemini):
    mock_gemini.return_value = "{ invalid json"

    with pytest.raises(ValueError, match="Gemini returned invalid JSON for test cases"):
        generate_test_cases(SAMPLE_CONTRACT, SAMPLE_CARDS)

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

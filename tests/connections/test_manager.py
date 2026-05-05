import pytest
import json
from unittest.mock import MagicMock, patch

from platform.connections.manager import create_connection, accept_connection, get_conflicts, resolve_conflict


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


@patch("platform.connections.manager.psycopg2")
def test_get_conflicts_returns_differing_capabilities(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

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

    resolve_conflict("conn-001", "order_quoting", "threshold", "$50,000")

    mock_cursor.execute.assert_called()
    update_call = mock_cursor.execute.call_args_list[-1]
    sql = update_call[0][0]
    assert "UPDATE connections" in sql

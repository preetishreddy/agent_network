import pytest
from unittest.mock import MagicMock, patch

from platform.connections.manager import create_connection, accept_connection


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

import json
import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.db import save_agent_card

SAMPLE_EXTRACTED = {
    "company_name": "AcmeCo",
    "industry": "IoT Manufacturing",
    "agent_name": "AcmeCo Sales Agent",
    "agent_purpose": "Handles product queries and order quotes",
    "agent_endpoint": "projects/1060840416124/locations/us-central1/reasoningEngines/8242595020494864384",
    "capabilities": [
        {"name": "product_catalog", "description": "Share product specs", "data_sensitivity": "low"},
        {"name": "order_quoting", "description": "Generate quotes", "data_sensitivity": "medium"}
    ],
    "preferences": {
        "data_retention_mode": "full_logging",
        "escalation_contact": "ops@acmeco.demo"
    },
    "negotiating_positions": {
        "order_quoting": {"exclusions": "orders over $50k", "threshold": "$50,000"}
    }
}

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_returns_company_id(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    company_id = save_agent_card(SAMPLE_EXTRACTED)

    assert company_id == "generated-uuid-123"

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_executes_insert_with_returning(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    mock_cursor.execute.assert_called_once()
    sql, params = mock_cursor.execute.call_args[0]
    assert "INSERT INTO companies" in sql
    assert "RETURNING company_id" in sql

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_excludes_negotiating_positions(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    sql, params = mock_cursor.execute.call_args[0]
    agent_card = json.loads(params[1])
    assert "negotiating_positions" not in agent_card
    assert agent_card["company"]["name"] == "AcmeCo"
    assert len(agent_card["capabilities"]) == 2

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_persists_negotiating_positions(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    sql, params = mock_cursor.execute.call_args[0]
    assert "negotiating_positions" in sql
    neg_pos = json.loads(params[4])
    assert "order_quoting" in neg_pos

import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from platform.onboarding.main import app

client = TestClient(app)

@patch("platform.onboarding.main.create_session")
def test_start_returns_session_id(mock_create):
    mock_create.return_value = "test-session-id"

    response = client.post("/onboarding/start")

    assert response.status_code == 200
    assert response.json() == {"session_id": "test-session-id"}

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.send_message")
@patch("platform.onboarding.main.update_session")
def test_message_returns_reply_and_phase(mock_update, mock_send, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }
    mock_send.return_value = {
        "reply": "Tell me about your company.",
        "phase": "INTRO",
        "current_capability_index": 0,
        "extracted": {"company_name": None}
    }

    response = client.post("/onboarding/message", json={
        "session_id": "sess-001",
        "message": "Hello"
    })

    assert response.status_code == 200
    assert response.json()["reply"] == "Tell me about your company."
    assert response.json()["phase"] == "INTRO"

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.send_message")
@patch("platform.onboarding.main.update_session")
def test_message_appends_both_turns_to_history(mock_update, mock_send, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }
    mock_send.return_value = {
        "reply": "Got it!",
        "phase": "INTRO",
        "current_capability_index": 0,
        "extracted": {"company_name": "AcmeCo"}
    }

    client.post("/onboarding/message", json={"session_id": "sess-001", "message": "We're AcmeCo"})

    call_kwargs = mock_update.call_args[1]
    assert len(call_kwargs["history"]) == 2
    assert call_kwargs["history"][0] == {"role": "user", "text": "We're AcmeCo"}
    assert call_kwargs["history"][1] == {"role": "agent", "text": "Got it!"}

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.save_agent_card")
@patch("platform.onboarding.main.update_session")
def test_confirm_saves_card_and_returns_company_id(mock_update, mock_save, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "CONFIRMATION",
        "history": [],
        "extracted": {
            "company_name": "AcmeCo",
            "industry": "IoT",
            "agent_name": "AcmeCo Sales Agent",
            "agent_purpose": "Handles queries",
            "agent_endpoint": "projects/123/reasoningEngines/456",
            "capabilities": [],
            "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
            "negotiating_positions": {}
        }
    }
    mock_save.return_value = "company-uuid-789"

    response = client.post("/onboarding/confirm", json={"session_id": "sess-001"})

    assert response.status_code == 200
    assert response.json()["company_id"] == "company-uuid-789"
    mock_update.assert_called_once_with("sess-001", onboarding_status="confirmed")

@patch("platform.onboarding.main.get_session")
def test_confirm_rejects_wrong_phase(mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }

    response = client.post("/onboarding/confirm", json={"session_id": "sess-001"})

    assert response.status_code == 400
    assert "not ready" in response.json()["detail"]

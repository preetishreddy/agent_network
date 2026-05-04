import json
import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.agent import send_message

SAMPLE_SESSION = {
    "session_id": "sess-001",
    "phase": "INTRO",
    "history": [],
    "extracted": {
        "company_name": None,
        "industry": None,
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

GEMINI_RESPONSE_INTRO = {
    "reply": "Welcome! Can you tell me your company name and what industry you're in?",
    "phase": "INTRO",
    "current_capability_index": 0,
    "extracted": {
        "company_name": None,
        "industry": None,
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

GEMINI_RESPONSE_EXTRACTED = {
    "reply": "Got it — AcmeCo in IoT Manufacturing. What does your agent do?",
    "phase": "INTRO",
    "current_capability_index": 0,
    "extracted": {
        "company_name": "AcmeCo",
        "industry": "IoT Manufacturing",
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_returns_reply(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_INTRO)

    result = send_message(SAMPLE_SESSION, "Hello")

    assert result["reply"] == GEMINI_RESPONSE_INTRO["reply"]
    assert result["phase"] == "INTRO"

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_returns_extracted_data(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_EXTRACTED)

    result = send_message(SAMPLE_SESSION, "We're AcmeCo, an IoT manufacturer")

    assert result["extracted"]["company_name"] == "AcmeCo"
    assert result["extracted"]["industry"] == "IoT Manufacturing"

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_includes_history_in_prompt(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_INTRO)

    session_with_history = {
        **SAMPLE_SESSION,
        "history": [{"role": "agent", "text": "Welcome to AgentNetwork!"}]
    }
    send_message(session_with_history, "Hello")

    call_text = mock_chat.send_message.call_args[0][0]
    assert "Welcome to AgentNetwork!" in call_text
    assert "Hello" in call_text

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_raises_on_invalid_json(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = "Sorry, I cannot help with that."

    with pytest.raises(ValueError, match="Gemini returned non-JSON"):
        send_message(SAMPLE_SESSION, "Hello")

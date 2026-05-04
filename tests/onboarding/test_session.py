import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.session import create_session, get_session, update_session

INITIAL_EXTRACTED = {
    "company_name": None,
    "industry": None,
    "agent_name": None,
    "agent_purpose": None,
    "agent_endpoint": None,
    "capabilities": [],
    "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
    "negotiating_positions": {}
}

@patch("platform.onboarding.session.firestore")
def test_create_session_returns_session_id(mock_firestore):
    mock_client = MagicMock()
    mock_doc_ref = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value = mock_doc_ref

    session_id = create_session()

    assert isinstance(session_id, str)
    assert len(session_id) > 0
    mock_doc_ref.set.assert_called_once()
    saved = mock_doc_ref.set.call_args[0][0]
    assert saved["phase"] == "INTRO"
    assert saved["history"] == []
    assert saved["extracted"] == INITIAL_EXTRACTED

@patch("platform.onboarding.session.firestore")
def test_get_session_returns_document(mock_firestore):
    mock_client = MagicMock()
    mock_doc = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value.get.return_value = mock_doc
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {
        "session_id": "abc123",
        "phase": "INTRO",
        "history": [],
        "extracted": INITIAL_EXTRACTED
    }

    result = get_session("abc123")

    assert result["session_id"] == "abc123"
    assert result["phase"] == "INTRO"

@patch("platform.onboarding.session.firestore")
def test_get_session_raises_if_not_found(mock_firestore):
    mock_client = MagicMock()
    mock_doc = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value.get.return_value = mock_doc
    mock_doc.exists = False

    with pytest.raises(ValueError, match="Session not found"):
        get_session("nonexistent")

@patch("platform.onboarding.session.firestore")
def test_update_session_writes_fields(mock_firestore):
    mock_client = MagicMock()
    mock_doc_ref = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value = mock_doc_ref

    update_session("abc123", phase="CAPABILITY_DISCOVERY", history=[{"role": "user", "text": "hi"}])

    mock_doc_ref.update.assert_called_once_with({
        "phase": "CAPABILITY_DISCOVERY",
        "history": [{"role": "user", "text": "hi"}]
    })

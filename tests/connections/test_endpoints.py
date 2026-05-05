import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from platform.connections.main import app

client = TestClient(app)


@patch("platform.connections.main.create_connection")
def test_request_connection_returns_connection_id(mock_create):
    mock_create.return_value = "conn-uuid-001"
    response = client.post("/connections/request", json={
        "requesting_company_id": "company-a",
        "target_company_id": "company-b"
    })
    assert response.status_code == 200
    assert response.json()["connection_id"] == "conn-uuid-001"


@patch("platform.connections.main.accept_connection")
def test_accept_connection_returns_ok(mock_accept):
    response = client.post("/connections/conn-001/accept")
    assert response.status_code == 200
    mock_accept.assert_called_once_with("conn-001")


@patch("platform.connections.main.get_conflicts")
def test_get_conflicts_returns_list(mock_conflicts):
    mock_conflicts.return_value = [{"capability": "order_quoting", "company_a_position": {}, "company_b_position": {}}]
    response = client.get("/connections/conn-001/conflicts")
    assert response.status_code == 200
    assert len(response.json()["conflicts"]) == 1


@patch("platform.connections.main.resolve_conflict")
def test_resolve_conflict_returns_ok(mock_resolve):
    response = client.post("/connections/conn-001/resolve", json={
        "capability": "order_quoting",
        "field": "threshold",
        "agreed_value": "$50,000"
    })
    assert response.status_code == 200
    mock_resolve.assert_called_once_with("conn-001", "order_quoting", "threshold", "$50,000")


@patch("platform.connections.main.process_message")
def test_proxy_message_returns_outcome(mock_process):
    mock_process.return_value = {"outcome": "forward", "response": {"response": "OK"}}
    response = client.post("/proxy/message", json={
        "connection_id": "conn-001",
        "sender_company_id": "company-a",
        "envelope": {"action": "approve_order", "parameters": {"amount": 100}},
        "payload": "Approve this small order"
    })
    assert response.status_code == 200
    assert response.json()["outcome"] == "forward"


@patch("platform.connections.main.approve_escalation")
def test_approve_escalation_endpoint(mock_approve):
    mock_approve.return_value = {"escalation_id": "esc-001", "message_json": {}}
    response = client.post("/escalations/esc-001/approve")
    assert response.status_code == 200
    mock_approve.assert_called_once_with("esc-001")


@patch("platform.connections.main.reject_escalation")
def test_reject_escalation_endpoint(mock_reject):
    response = client.post("/escalations/esc-001/reject")
    assert response.status_code == 200
    mock_reject.assert_called_once_with("esc-001")

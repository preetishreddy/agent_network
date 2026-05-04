import uuid
from google.cloud import firestore

COLLECTION = "onboarding_sessions"

def _client():
    return firestore.Client(project="agent-network-495215")

def create_session() -> str:
    session_id = str(uuid.uuid4())
    doc = {
        "session_id": session_id,
        "phase": "INTRO",
        "history": [],
        "extracted": {
            "company_name": None,
            "industry": None,
            "agent_name": None,
            "agent_purpose": None,
            "agent_endpoint": None,
            "capabilities": [],
            "preferences": {
                "data_retention_mode": "full_logging",
                "escalation_contact": None
            },
            "negotiating_positions": {}
        }
    }
    _client().collection(COLLECTION).document(session_id).set(doc)
    return session_id

def get_session(session_id: str) -> dict:
    doc = _client().collection(COLLECTION).document(session_id).get()
    if not doc.exists:
        raise ValueError(f"Session not found: {session_id}")
    return doc.to_dict()

def update_session(session_id: str, **fields) -> None:
    _client().collection(COLLECTION).document(session_id).update(fields)

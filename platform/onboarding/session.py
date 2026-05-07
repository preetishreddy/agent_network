import uuid
import json
from platform.shared.db_local import get_db

def create_session() -> str:
    session_id = str(uuid.uuid4())
    extracted = {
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
    
    conn = get_db()
    with conn:
        conn.execute(
            "INSERT INTO onboarding_sessions (session_id, phase, history, extracted, current_capability_index) VALUES (?, ?, ?, ?, ?)",
            (session_id, "INTRO", json.dumps([]), json.dumps(extracted), 0)
        )
    conn.close()
    return session_id

def get_session(session_id: str) -> dict:
    conn = get_db()
    row = conn.execute("SELECT * FROM onboarding_sessions WHERE session_id = ?", (session_id,)).fetchone()
    conn.close()
    
    if not row:
        raise ValueError(f"Session not found: {session_id}")
    
    return {
        "session_id": row["session_id"],
        "phase": row["phase"],
        "history": json.loads(row["history"]),
        "extracted": json.loads(row["extracted"]),
        "current_capability_index": row["current_capability_index"]
    }

def update_session(session_id: str, **fields) -> None:
    conn = get_db()
    
    # Prepare update query
    updates = []
    params = []
    for k, v in fields.items():
        updates.append(f"{k} = ?")
        if isinstance(v, (dict, list)):
            params.append(json.dumps(v))
        else:
            params.append(v)
    
    params.append(session_id)
    sql = f"UPDATE onboarding_sessions SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?"
    
    with conn:
        conn.execute(sql, tuple(params))
    conn.close()

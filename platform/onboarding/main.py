from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from platform.onboarding.session import create_session, get_session, update_session
from platform.onboarding.agent import send_message
from platform.onboarding.db import save_agent_card

app = FastAPI(title="AgentNetwork Onboarding API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MessageRequest(BaseModel):
    session_id: str
    message: str

class ConfirmRequest(BaseModel):
    session_id: str

import json
from platform.shared.db_local import get_db

@app.get("/companies")
def list_companies():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT company_id, profile, onboarding_status, agent_card_json, negotiating_positions FROM companies ORDER BY created_at ASC")
    rows = cur.fetchall()
    conn.close()
    return [
        {
            "company_id": r[0],
            "profile": json.loads(r[1]),
            "status": r[2],
            "agent_card_json": r[3],
            "negotiating_positions": json.loads(r[4]) if r[4] else {}
        } for r in rows
    ]


@app.post("/onboarding/start")
def start():
    session_id = create_session()
    return {"session_id": session_id}

def _merge_extracted(old: dict, new: dict) -> dict:
    result = old.copy()
    for k, v in new.items():
        if v is not None:
            if k == "capabilities" and isinstance(v, list) and len(v) > 0:
                result[k] = v
            elif k == "negotiating_positions" and isinstance(v, dict):
                result[k].update(v)
            elif k == "preferences" and isinstance(v, dict):
                result[k].update(v)
            else:
                result[k] = v
    return result

@app.post("/onboarding/message")
def message(req: MessageRequest):
    session = get_session(req.session_id)
    result = send_message(session, req.message)

    new_history = session["history"] + [
        {"role": "user", "text": req.message},
        {"role": "agent", "text": result["reply"]}
    ]

    merged_extracted = _merge_extracted(session["extracted"], result["extracted"])

    update_session(
        req.session_id,
        phase=result["phase"],
        history=new_history,
        extracted=merged_extracted,
        current_capability_index=result["current_capability_index"]
    )

    return {
        "reply": result["reply"],
        "phase": result["phase"],
        "suggested_chips": result["suggested_chips"],
        "suggested_capabilities": result["suggested_capabilities"],
        "suggested_responses": result["suggested_responses"],
        "extracted": merged_extracted
    }

@app.post("/onboarding/confirm")
def confirm(req: ConfirmRequest):
    session = get_session(req.session_id)

    if session["phase"] not in ("CONFIRMATION", "COMPLETE"):
        raise HTTPException(status_code=400, detail="Session not ready for confirmation")

    company_id = save_agent_card(session["extracted"])
    update_session(req.session_id, onboarding_status="confirmed")

    return {"company_id": company_id, "message": "Agent Card saved successfully"}

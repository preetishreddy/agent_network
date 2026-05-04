from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from platform.onboarding.session import create_session, get_session, update_session
from platform.onboarding.agent import send_message
from platform.onboarding.db import save_agent_card

app = FastAPI(title="AgentNetwork Onboarding API")

class MessageRequest(BaseModel):
    session_id: str
    message: str

class ConfirmRequest(BaseModel):
    session_id: str

@app.post("/onboarding/start")
def start():
    session_id = create_session()
    return {"session_id": session_id}

@app.post("/onboarding/message")
def message(req: MessageRequest):
    session = get_session(req.session_id)
    result = send_message(session, req.message)

    new_history = session["history"] + [
        {"role": "user", "text": req.message},
        {"role": "agent", "text": result["reply"]}
    ]

    update_session(
        req.session_id,
        phase=result["phase"],
        history=new_history,
        extracted=result["extracted"],
        current_capability_index=result["current_capability_index"]
    )

    return {"reply": result["reply"], "phase": result["phase"]}

@app.post("/onboarding/confirm")
def confirm(req: ConfirmRequest):
    session = get_session(req.session_id)

    if session["phase"] not in ("CONFIRMATION", "COMPLETE"):
        raise HTTPException(status_code=400, detail="Session not ready for confirmation")

    company_id = save_agent_card(session["extracted"])
    update_session(req.session_id, onboarding_status="confirmed")

    return {"company_id": company_id, "message": "Agent Card saved successfully"}

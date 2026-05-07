from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid
import json
from platform.connections.manager import (
    create_connection, accept_connection, get_conflicts,
    resolve_conflict, activate_connection, _db_fetchall
)
from platform.shared.db_local import get_db
from platform.connections.contract import generate_contract, save_contract, generate_test_cases, run_certification
from platform.connections.proxy import process_message
from platform.connections.escalation import approve_escalation, reject_escalation, modify_escalation
from platform.connections.versioner import propose_rule, review_rule, check_escalation_patterns

app = FastAPI(title="AgentNetwork Connections API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionRequest(BaseModel):
    requesting_company_id: str
    target_company_id: str


class ResolveRequest(BaseModel):
    capability: str
    field: str
    agreed_value: str


class ProxyMessageRequest(BaseModel):
    connection_id: str
    sender_company_id: str
    envelope: dict
    payload: str


class ModifyRequest(BaseModel):
    modified_message: dict


class ProposeRuleRequest(BaseModel):
    company_id: str
    rule: dict


class ReviewRuleRequest(BaseModel):
    company_id: str
    approved: bool


class NegotiationRequest(BaseModel):
    connection_id: str
    user_company_id: str
    partner_company_id: str
    message: str
    history: list[dict]

from platform.connections.agent import negotiate_message
from platform.connections.manager import _db_fetchone

from platform.shared.db import log_trace

@app.post("/connections/negotiate")
def negotiate(req: NegotiationRequest):
    # Fetch cards and positions
    user_row = _db_fetchone("SELECT agent_card_json, negotiating_positions FROM companies WHERE company_id = ?", (req.user_company_id,))
    partner_row = _db_fetchone("SELECT agent_card_json, negotiating_positions FROM companies WHERE company_id = ?", (req.partner_company_id,))
    
    if not user_row or not partner_row:
        raise HTTPException(status_code=404, detail="Company not found")

    user_card = json.loads(user_row[0]) if user_row[0] else {}
    user_pos = json.loads(user_row[1]) if user_row[1] else {}
    partner_card = json.loads(partner_row[0]) if partner_row[0] else {}
    partner_pos = json.loads(partner_row[1]) if partner_row[1] else {}

    result = negotiate_message(req.history, req.message, user_card, partner_card, user_pos, partner_pos)

    log_trace(
        event_type="negotiation_turn",
        source_module="connections",
        company_id=req.user_company_id,
        connection_id=req.connection_id,
        payload={
            "user_message": req.message,
            "ai_response": result,
            "history_length": len(req.history)
        }
    )

    return result


@app.get("/stats")
def get_stats():
    # Count messages and blocks from platform_traces
    sql_msgs = "SELECT COUNT(*) FROM platform_traces WHERE event_type = 'proxy_forward'"
    sql_blocks = "SELECT COUNT(*) FROM platform_traces WHERE event_type = 'proxy_block'"
    
    conn = get_db()
    cur = conn.cursor()
    msgs = cur.execute(sql_msgs).fetchone()[0]
    blocks = cur.execute(sql_blocks).fetchone()[0]
    conn.close()
    
    return {"msgs": msgs, "blocks": blocks}


@app.get("/connections")
def list_connections(company_id: str = None):
    sql = """
        SELECT 
            c.connection_id, c.status,
            ca.company_id as company_a_id, ca.profile as profile_a,
            cb.company_id as company_b_id, cb.profile as profile_b,
            c.agreed_scope
        FROM connections c
        JOIN companies ca ON c.company_a_id = ca.company_id
        JOIN companies cb ON c.company_b_id = cb.company_id
    """
    params = ()
    if company_id:
        sql += " WHERE c.company_a_id = ? OR c.company_b_id = ?"
        params = (company_id, company_id)
        
    rows = _db_fetchall(sql, params)
    return [
        {
            "connection_id": r[0],
            "status": r[1],
            "company_a": {"id": r[2], "profile": json.loads(r[3])},
            "company_b": {"id": r[4], "profile": json.loads(r[5])},
            "agreed_scope": json.loads(r[6]) if r[6] else {}
        } for r in rows
    ]


@app.get("/escalations")
def list_escalations(company_id: str = None):
    sql = """
        SELECT 
            e.escalation_id, e.connection_id, e.trigger_reason, e.status, e.message_json,
            c.profile as sender_profile
        FROM escalations e
        JOIN companies c ON e.sender_company_id = c.company_id
        WHERE e.status = 'pending'
    """
    params = ()
    if company_id:
        sql += " AND e.sender_company_id != ?" 
        params = (company_id,)
        
    rows = _db_fetchall(sql, params)
    res = []
    for r in rows:
        payload = json.loads(r[4])
        # Try to find a human-readable action name
        action = payload.get("action") or payload.get("envelope", {}).get("action") or "Security Review"
        res.append({
            "escalation_id": r[0],
            "connection_id": r[1],
            "action": action.replace("_", " ").title(),
            "reason": r[2],
            "status": r[3],
            "payload": payload,
            "sender_name": json.loads(r[5]).get("name") if r[5] else "Partner"
        })
    return res


@app.post("/connections/request")
def request_connection(req: ConnectionRequest):
    connection_id = create_connection(req.requesting_company_id, req.target_company_id)
    return {"connection_id": connection_id}


@app.post("/connections/{connection_id}/accept")
def accept(connection_id: str):
    accept_connection(connection_id)
    return {"status": "negotiating"}


@app.get("/connections/{connection_id}/conflicts")
def conflicts(connection_id: str):
    try:
        return {"conflicts": get_conflicts(connection_id)}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/connections/{connection_id}/resolve")
def resolve(connection_id: str, req: ResolveRequest):
    resolve_conflict(connection_id, req.capability, req.field, req.agreed_value)
    return {"status": "ok"}


class CertifyRequest(BaseModel):
    rules: list[dict] = []

@app.post("/connections/{connection_id}/certify")
def certify(connection_id: str, req: CertifyRequest = None):
    # Fetch connection and cards first
    from platform.connections.manager import _db_fetchone as mgr_fetchone, _db_execute as mgr_execute
    row = mgr_fetchone(
        """SELECT ca.agent_card_json, cb.agent_card_json 
           FROM connections c 
           JOIN companies ca ON c.company_a_id = ca.company_id 
           JOIN companies cb ON c.company_b_id = cb.company_id 
           WHERE c.connection_id = ?""",
        (connection_id,)
    )
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    cards = {
        "a": json.loads(row[0]) if row[0] else {},
        "b": json.loads(row[1]) if row[1] else {}
    }

    # If rules were passed from the frontend chat, use those. Otherwise generate them.
    rules = req.rules if req and req.rules else generate_contract(connection_id)
    
    # Save the rules to the Capability Contract table
    contract_id = save_contract(connection_id, rules)

    # Sync rules back to the connection's agreed_scope for easy UI access
    resolved = {}
    for r in rules:
        cap = r.get("capability")
        if cap:
            if cap not in resolved: resolved[cap] = {}
            if r["action"] == "BLOCK": resolved[cap]["exclusions"] = r["condition"]
            if r["action"] == "ESCALATE": resolved[cap]["threshold"] = r["condition"]
    
    mgr_execute(
        "UPDATE connections SET agreed_scope = ?, status = 'certified', updated_at = CURRENT_TIMESTAMP WHERE connection_id = ?",
        (json.dumps({"resolved_positions": resolved}), connection_id)
    )

    test_cases = generate_test_cases(rules, cards)

    suite_id = str(uuid.uuid4())
    mgr_execute(
        "INSERT INTO test_suites (suite_id, connection_id, test_cases, categories, expected_outcomes) VALUES (?, ?, ?, ?, ?)",
        (suite_id, connection_id, json.dumps(test_cases), json.dumps([]), json.dumps([]))
    )

    outcome = run_certification(connection_id, suite_id, test_cases)
    
    return {"contract_id": contract_id, "certification_outcome": outcome}


@app.post("/connections/{connection_id}/activate")
def activate(connection_id: str):
    activate_connection(connection_id)
    return {"status": "active"}


@app.post("/proxy/message")
def proxy_message(req: ProxyMessageRequest):
    result = process_message(req.model_dump())
    return result


@app.post("/escalations/{escalation_id}/approve")
def approve(escalation_id: str):
    return approve_escalation(escalation_id)


@app.post("/escalations/{escalation_id}/reject")
def reject(escalation_id: str):
    reject_escalation(escalation_id)
    return {"status": "rejected"}


@app.post("/escalations/{escalation_id}/modify")
def modify(escalation_id: str, req: ModifyRequest):
    return modify_escalation(escalation_id, req.modified_message)


@app.post("/connections/{connection_id}/propose-rule")
def propose(connection_id: str, req: ProposeRuleRequest):
    rule_id = propose_rule(connection_id, req.company_id, req.rule)
    return {"rule_id": rule_id}


@app.post("/connections/{connection_id}/review-rule/{rule_id}")
def review(connection_id: str, rule_id: str, req: ReviewRuleRequest):
    review_rule(connection_id, rule_id, req.company_id, req.approved)
    return {"status": "ok"}


@app.get("/connections/{connection_id}/escalation-patterns")
def escalation_patterns(connection_id: str):
    return {"suggestions": check_escalation_patterns(connection_id)}

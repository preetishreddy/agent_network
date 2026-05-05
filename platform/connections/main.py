from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from platform.connections.manager import (
    create_connection, accept_connection, get_conflicts,
    resolve_conflict, activate_connection
)
from platform.connections.contract import generate_contract, save_contract, generate_test_cases, run_certification
from platform.connections.proxy import process_message
from platform.connections.escalation import approve_escalation, reject_escalation, modify_escalation
from platform.connections.versioner import propose_rule, review_rule, check_escalation_patterns

app = FastAPI(title="AgentNetwork Connections API")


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


@app.post("/connections/request")
def request_connection(req: ConnectionRequest):
    connection_id = create_connection(req.requesting_company_id, req.target_company_id)
    return {"connection_id": connection_id}


@app.post("/connections/{connection_id}/accept")
def accept(connection_id: str):
    accept_connection(connection_id)
    return {"status": "negotiating"}


@app.get("/connections/{connection_id}/conflicts")
def conflicts(connection_id: str, company_id: str):
    try:
        return {"conflicts": get_conflicts(connection_id, company_id)}
    except ValueError as e:
        raise HTTPException(status_code=403, detail=str(e))


@app.post("/connections/{connection_id}/resolve")
def resolve(connection_id: str, req: ResolveRequest):
    resolve_conflict(connection_id, req.capability, req.field, req.agreed_value)
    return {"status": "ok"}


@app.post("/connections/{connection_id}/certify")
def certify(connection_id: str):
    rules = generate_contract(connection_id)
    contract_id = save_contract(connection_id, rules)

    cards = {"a": {}, "b": {}}
    test_cases = generate_test_cases(rules, cards)

    from platform.connections.manager import _db_fetchone as mgr_fetchone
    import json
    suite_row = mgr_fetchone(
        "INSERT INTO test_suites (connection_id, test_cases, categories, expected_outcomes) VALUES (%s, %s, %s, %s) RETURNING suite_id",
        (connection_id, json.dumps(test_cases), [], json.dumps([]))
    )
    suite_id = str(suite_row[0])

    outcome = run_certification(connection_id, suite_id, test_cases)
    if outcome == "pass":
        from platform.connections.manager import _db_execute
        _db_execute("UPDATE connections SET status = 'certified', updated_at = NOW() WHERE connection_id = %s", (connection_id,))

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

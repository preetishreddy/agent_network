from platform.shared.db_local import get_db, log_trace_local as log_trace
import json
import os
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig
from platform.connections.escalation import create_escalation

_EXTRACT_PROMPT = """Extract the action and parameters from this agent message.

Message: {payload}

Return ONLY valid JSON with this exact structure:
{{"action": "snake_case_action_name", "parameters": {{...key value pairs...}}}}
"""

_SEMANTIC_PROMPT = """You are a rule enforcement system. Determine if this message violates any of the given rules.

Message payload: {payload}
Envelope parameters already checked: {parameters}

Rules to check for context and intent violations:
{rules}

Consider: implicit amounts (e.g. "series of installments"), implied actions, context that changes risk.

Return ONLY valid JSON:
{{"violated": true/false, "rule_index": <index of first violated rule or null>, "reason": "<explanation or null>"}}
"""

def _db_fetchone(sql: str, params: tuple = ()):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(sql.replace("%s", "?"), params)
    row = cur.fetchone()
    conn.close()
    return row

def _db_execute(sql: str, params: tuple = ()):
    conn = get_db()
    with conn:
        conn.execute(sql.replace("%s", "?"), params)
    conn.close()


def _call_gemini_extract(payload: str) -> dict:
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    response = model.generate_content(_EXTRACT_PROMPT.format(payload=payload))
    try:
        return json.loads(response.text)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Gemini returned invalid JSON for envelope extraction: {exc}") from exc


def _call_gemini_semantic(payload: str, parameters: dict, rules: list[dict]) -> dict:
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    prompt = _SEMANTIC_PROMPT.format(
        payload=payload,
        parameters=json.dumps(parameters),
        rules=json.dumps(rules)
    )
    response = model.generate_content(prompt)
    try:
        return json.loads(response.text)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Gemini returned invalid JSON for semantic check: {exc}") from exc


def evaluate_rule(rule: dict, parameters: dict) -> bool:
    check_path = rule["check"]
    parts = check_path.split(".")[1:]
    value = parameters
    for part in parts:
        if not isinstance(value, dict) or part not in value:
            return False
        value = value[part]

    threshold = rule["value"]
    op = rule["operator"]

    # Coerce types so "81000" (str) compares correctly against 50000 (int)
    try:
        if isinstance(threshold, (int, float)) and isinstance(value, str):
            value = type(threshold)(value)
        elif isinstance(value, (int, float)) and isinstance(threshold, str):
            threshold = type(value)(threshold)
    except (ValueError, TypeError):
        return False

    ops = {
        ">": lambda a, b: a > b,
        "<": lambda a, b: a < b,
        ">=": lambda a, b: a >= b,
        "<=": lambda a, b: a <= b,
        "==": lambda a, b: a == b,
        "!=": lambda a, b: a != b,
    }
    if op not in ops:
        return False
    try:
        return ops[op](value, threshold)
    except TypeError:
        return False


def resolve_envelope(envelope: dict, payload: str) -> dict:
    # If envelope has action, trust it — fill in missing parameters from payload if needed
    if envelope and envelope.get("action"):
        if envelope.get("parameters") is None and payload:
            try:
                extracted = _call_gemini_extract(payload)
                envelope = dict(envelope)
                envelope["parameters"] = extracted.get("parameters", {})
            except Exception:
                envelope = dict(envelope)
                envelope.setdefault("parameters", {})
        return envelope
    # No action at all — extract everything from payload
    if not payload:
        raise ValueError("No envelope action and no payload to extract from")
    extracted = _call_gemini_extract(payload)
    if not extracted.get("action"):
        raise ValueError("Gemini could not extract action from payload")
    return extracted


def check_layer1(sender_company_id: str, envelope: dict) -> dict | None:
    row = _db_fetchone(
        "SELECT schema FROM companies WHERE company_id = ?",
        (sender_company_id,)
    )
    if not row or not row[0]:
        return None

    schema_data = row[0]
    if isinstance(schema_data, str):
        policies = json.loads(schema_data)
    elif isinstance(schema_data, list):
        policies = schema_data
    else:
        policies = []

    action = envelope.get("action")
    parameters = envelope.get("parameters", {})

    for rule in policies:
        if rule.get("action") != action:
            continue
        if evaluate_rule(rule, parameters):
            return rule
    return None


def check_layer2_deterministic(connection_id: str, envelope: dict) -> dict | None:
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = ? ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not row or not row[0]:
        return None

    rules = row[0] if isinstance(row[0], list) else json.loads(row[0])
    action = envelope.get("action")
    parameters = envelope.get("parameters", {})

    for rule in rules:
        if rule.get("action") != action:
            continue
        if evaluate_rule(rule, parameters):
            return rule
    return None


def check_layer2_deterministic_priority(connection_id: str, envelope: dict) -> tuple[str, dict] | tuple[None, None]:
    """Scan all matching rules, return (trigger, rule) with block taking priority over escalate."""
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = ? ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not row or not row[0]:
        return None, None
    rules = row[0] if isinstance(row[0], list) else json.loads(row[0])
    action = envelope.get("action")
    parameters = envelope.get("parameters", {})
    block_rule = None
    escalate_rule = None
    for rule in rules:
        if rule.get("action") != action:
            continue
        if evaluate_rule(rule, parameters):
            if rule.get("trigger") == "block" and block_rule is None:
                block_rule = rule
            elif rule.get("trigger") == "escalate" and escalate_rule is None:
                escalate_rule = rule
    if block_rule:
        return "block", block_rule
    if escalate_rule:
        return "escalate", escalate_rule
    return None, None


def check_layer2_semantic(connection_id: str, envelope: dict, payload: str) -> dict | None:
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = ? ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not row or not row[0]:
        return None

    rules = row[0] if isinstance(row[0], list) else json.loads(row[0])
    action = envelope.get("action")
    action_rules = [r for r in rules if r.get("action") == action]

    if not action_rules:
        return None

    result = _call_gemini_semantic(payload, envelope.get("parameters", {}), action_rules)
    if result.get("violated") and result.get("rule_index") is not None:
        idx = result["rule_index"]
        if 0 <= idx < len(action_rules):
            return action_rules[idx]
    return None


def _log_security_event(connection_id: str, event_type: str, reasons: dict) -> None:
    _db_execute(
        "INSERT INTO security_events (connection_id, event_type, reasons) VALUES (?, ?, ?)",
        (connection_id, event_type, json.dumps(reasons))
    )


def _forward_message(endpoint: str, message: dict) -> dict:
    import vertexai
    from vertexai.preview import reasoning_engines
    vertexai.init(project="agent-network-495215", location="us-central1")
    agent = reasoning_engines.ReasoningEngine(endpoint)
    payload = message.get("payload", "")
    response = agent.query(input=payload)
    return {"response": response}


from platform.shared.db import log_trace

def process_message(message: dict) -> dict:
    connection_id = message["connection_id"]
    sender_company_id = message["sender_company_id"]
    envelope = message.get("envelope", {})
    payload = message.get("payload", "")

    row = _db_fetchone(
        """SELECT c.status, c.data_retention_mode, c.company_b_id, cb.agent_endpoint
           FROM connections c JOIN companies cb ON c.company_b_id = cb.company_id
           WHERE c.connection_id = ?""",
        (connection_id,)
    )
    
    trace_payload = {
        "original_message": message,
        "resolved_envelope": envelope,
        "evaluations": []
    }

    def _log_and_return(outcome, reason=None, rule=None, escalation_id=None):
        trace_payload["outcome"] = outcome
        trace_payload["final_reason"] = reason
        trace_payload["trigger_rule"] = rule
        trace_payload["escalation_id"] = escalation_id
        log_trace("proxy_decision", "proxy", trace_payload, connection_id=connection_id, company_id=sender_company_id)
        
        res = {"outcome": outcome}
        if reason: res["reason"] = reason
        if rule: res["rule"] = rule
        if escalation_id: res["escalation_id"] = escalation_id
        return res

    if not row or row[0] != "active":
        return _log_and_return("block", "Connection not active")

    receiver_endpoint = row[3]
    
    # Layer 0: Contract Existence Check (Safe-by-Default)
    contract_row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = ? ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if not contract_row or not contract_row[0]:
        return _log_and_return("block", "Security Error: No signed Capability Contract found for this connection. All traffic blocked by default.")

    envelope = resolve_envelope(envelope, payload)
    action = envelope.get("action")
    
    # Unknown action — block and escalate
    contract_rules = contract_row[0] if isinstance(contract_row[0], list) else json.loads(contract_row[0])
    known_actions = {r["action"] for r in contract_rules}
    if action not in known_actions:
        esc_id = create_escalation(connection_id, sender_company_id, message, "out_of_scope",
                                   {"action": action, "trigger": "block", "reason": f"unknown action '{action}' not defined in contract"})
        _log_security_event(connection_id, "blocked_message", {"action": action, "reason": "out_of_scope"})
        return _log_and_return("block", f"Action '{action}' is not authorized in the current Capability Contract.", escalation_id=esc_id)

    # Layer 1: sender internal policies
    layer1_violation = check_layer1(sender_company_id, envelope)
    trace_payload["evaluations"].append({"layer": 1, "violation": layer1_violation})
    if layer1_violation:
        _log_security_event(connection_id, "blocked_message", {"rule": layer1_violation})
        return _log_and_return("block", "Internal policy violation", rule=layer1_violation)

    # Layer 2 deterministic
    l2_trigger, l2_rule = check_layer2_deterministic_priority(connection_id, envelope)
    trace_payload["evaluations"].append({"layer": 2, "deterministic": True, "trigger": l2_trigger, "rule": l2_rule})
    if l2_trigger == "block":
        _log_security_event(connection_id, "blocked_message", {"rule": l2_rule})
        return _log_and_return("block", "Contract exclusion violation", rule=l2_rule)
    if l2_trigger == "escalate":
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", l2_rule)
        return _log_and_return("escalate", escalation_id=esc_id)

    # Layer 2 semantic
    layer2_sem = check_layer2_semantic(connection_id, envelope, payload)
    trace_payload["evaluations"].append({"layer": 2, "semantic": True, "rule": layer2_sem})
    if layer2_sem:
        if layer2_sem["trigger"] == "block":
            _log_security_event(connection_id, "blocked_message", {"rule": layer2_sem})
            return _log_and_return("block", "Contract exclusion violation (semantic)", rule=layer2_sem)
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", layer2_sem)
        return _log_and_return("escalate", escalation_id=esc_id)

    # All checks passed — forward
    if message.get("dry_run"):
        return _log_and_return("forward")
    try:
        response = _forward_message(receiver_endpoint, message)
        trace_payload["endpoint_response"] = response
    except Exception as exc:
        response = {"error": str(exc), "note": "endpoint unreachable"}
        trace_payload["endpoint_error"] = str(exc)
        
    return _log_and_return("forward")

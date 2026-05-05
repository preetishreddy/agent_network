import json
import os
import psycopg2
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig
from platform.connections.escalation import create_escalation

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

vertexai.init(project="agent-network-495215", location="us-central1")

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
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


# used by process_message (Task 10)
def _db_execute(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)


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
    return ops[op](value, threshold)


def resolve_envelope(envelope: dict, payload: str) -> dict:
    if envelope and envelope.get("action") and envelope.get("parameters") is not None:
        return envelope
    extracted = _call_gemini_extract(payload)
    if not extracted.get("action"):
        raise ValueError("Gemini could not extract action from payload")
    return extracted


def check_layer1(sender_company_id: str, envelope: dict) -> dict | None:
    row = _db_fetchone(
        "SELECT schema FROM companies WHERE company_id = %s",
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
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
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


def check_layer2_semantic(connection_id: str, envelope: dict, payload: str) -> dict | None:
    row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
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
        "INSERT INTO security_events (connection_id, event_type, reasons) VALUES (%s, %s, %s)",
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


def process_message(message: dict) -> dict:
    connection_id = message["connection_id"]
    sender_company_id = message["sender_company_id"]
    envelope = message.get("envelope", {})
    payload = message.get("payload", "")

    row = _db_fetchone(
        """SELECT c.status, c.data_retention_mode, c.company_b_id, cb.agent_endpoint
           FROM connections c JOIN companies cb ON c.company_b_id = cb.company_id
           WHERE c.connection_id = %s""",
        (connection_id,)
    )
    if not row or row[0] != "active":
        raise ValueError(f"Connection {connection_id} is not active")

    receiver_endpoint = row[3]

    envelope = resolve_envelope(envelope, payload)
    action = envelope.get("action")

    # Unknown action — block and escalate
    contract_row = _db_fetchone(
        "SELECT rules_json FROM capability_contracts WHERE connection_id = %s ORDER BY created_at DESC LIMIT 1",
        (connection_id,)
    )
    if contract_row and contract_row[0]:
        contract_rules = contract_row[0] if isinstance(contract_row[0], list) else json.loads(contract_row[0])
        known_actions = {r["action"] for r in contract_rules}
        if action not in known_actions:
            esc_id = create_escalation(connection_id, sender_company_id, message, "out_of_scope",
                                       {"action": action, "trigger": "block", "reason": "unknown action"})
            _log_security_event(connection_id, "blocked_message", {"action": action, "reason": "out_of_scope"})
            return {"outcome": "block", "escalation_id": esc_id, "reason": "Unknown action not in contract"}

    # Layer 1: sender internal policies
    layer1_violation = check_layer1(sender_company_id, envelope)
    if layer1_violation:
        _log_security_event(connection_id, "blocked_message", {"rule": layer1_violation})
        return {"outcome": "block", "reason": "Internal policy violation", "rule": layer1_violation}

    # Layer 2 deterministic
    layer2_det = check_layer2_deterministic(connection_id, envelope)
    if layer2_det:
        if layer2_det["trigger"] == "block":
            _log_security_event(connection_id, "blocked_message", {"rule": layer2_det})
            return {"outcome": "block", "reason": "Contract exclusion violation", "rule": layer2_det}
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", layer2_det)
        return {"outcome": "escalate", "escalation_id": esc_id}

    # Layer 2 semantic
    layer2_sem = check_layer2_semantic(connection_id, envelope, payload)
    if layer2_sem:
        if layer2_sem["trigger"] == "block":
            _log_security_event(connection_id, "blocked_message", {"rule": layer2_sem})
            return {"outcome": "block", "reason": "Contract exclusion violation (semantic)", "rule": layer2_sem}
        esc_id = create_escalation(connection_id, sender_company_id, message, "threshold_breach", layer2_sem)
        return {"outcome": "escalate", "escalation_id": esc_id}

    # All checks passed — forward
    response = _forward_message(receiver_endpoint, message)
    return {"outcome": "forward", "response": response}

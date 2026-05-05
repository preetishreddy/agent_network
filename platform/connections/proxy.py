import json
import os
import psycopg2
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig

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

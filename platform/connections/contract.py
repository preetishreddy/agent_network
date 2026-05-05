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

# Initialize vertexai at module level
vertexai.init(project="agent-network-495215", location="us-central1")

_VALID_OPERATORS = {">", "<", ">=", "<=", "==", "!="}
_VALID_TRIGGERS = {"escalate", "block"}
_REQUIRED_RULE_FIELDS = {"action", "check", "operator", "value", "trigger"}

_CONTRACT_PROMPT = """You are generating a Capability Contract for AgentNetwork.

Given two companies' Agent Cards and their resolved negotiating positions, produce a JSON array of enforcement rules.

Each rule must have exactly these fields:
- "action": the envelope action type (snake_case, e.g. "approve_order")
- "check": dot-path into parameters (e.g. "parameters.amount")
- "operator": one of >, <, >=, <=, ==, !=
- "value": the threshold value (number or boolean)
- "trigger": "escalate" (for thresholds) or "block" (for hard exclusions)

Company A Agent Card:
{card_a}

Company B Agent Card:
{card_b}

Resolved negotiating positions (both sides agreed):
{positions}

Return ONLY a valid JSON array of rules. No explanation, no markdown, just the JSON array.
"""


def _db_execute(sql: str, params: tuple = (), fetch: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if fetch:
                return cur.fetchone()


def _db_fetchall(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


def _call_gemini(prompt: str) -> str:
    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=GenerationConfig(response_mime_type="application/json")
    )
    response = model.generate_content(prompt)
    return response.text


def validate_rules(rules: list[dict]) -> bool:
    if not rules:
        return False
    for rule in rules:
        if not _REQUIRED_RULE_FIELDS.issubset(rule.keys()):
            return False
        if rule["operator"] not in _VALID_OPERATORS:
            return False
        if rule["trigger"] not in _VALID_TRIGGERS:
            return False
    return True


def generate_contract(connection_id: str) -> list[dict]:
    sql = """
        SELECT
            c.connection_id, c.company_a_id, c.company_b_id, c.status, c.agreed_scope,
            ca.negotiating_positions, cb.negotiating_positions,
            ca.agent_card_json, cb.agent_card_json
        FROM connections c
        JOIN companies ca ON c.company_a_id = ca.company_id
        JOIN companies cb ON c.company_b_id = cb.company_id
        WHERE c.connection_id = %s
    """
    rows = _db_fetchall(sql, (connection_id,))
    if not rows:
        raise ValueError(f"Connection {connection_id} not found")

    row = rows[0]
    agreed_scope = row[4] if row[4] else {}
    pos_a = row[5] if row[5] else {}
    pos_b = row[6] if row[6] else {}
    card_a = row[7] if row[7] else {}
    card_b = row[8] if row[8] else {}

    resolved = agreed_scope.get("resolved_positions", {})
    merged_positions = {}
    for cap in set(pos_a.keys()) | set(pos_b.keys()):
        if cap in resolved:
            merged_positions[cap] = resolved[cap]
        elif cap in pos_a:
            merged_positions[cap] = pos_a[cap]
        else:
            merged_positions[cap] = pos_b[cap]

    prompt = _CONTRACT_PROMPT.format(
        card_a=json.dumps(card_a, indent=2),
        card_b=json.dumps(card_b, indent=2),
        positions=json.dumps(merged_positions, indent=2)
    )

    raw = _call_gemini(prompt)
    rules = json.loads(raw)

    if not validate_rules(rules):
        raise ValueError("Gemini produced invalid contract rules — regenerate")

    return rules


def save_contract(connection_id: str, rules: list[dict]) -> str:
    sql = """
        INSERT INTO capability_contracts (connection_id, rules_json, version_history)
        VALUES (%s, %s, %s)
        RETURNING contract_id
    """
    params = (connection_id, json.dumps(rules), json.dumps([]))
    row = _db_execute(sql, params, fetch=True)
    return str(row[0])

import json
import os
import psycopg2
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig

# Lazy import to avoid circular dependency — proxy doesn't exist yet
process_message = None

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

CRITICAL — use ONLY these standard parameter names in the "check" field:
- parameters.amount      (for monetary values, order totals, shipment values)
- parameters.quantity    (for item counts)
- parameters.vendor_approved  (boolean — vendor on approved list)
- parameters.overdue_hours    (for shipment delay checks)
- parameters.unit_price  (for per-unit pricing)

Do NOT invent parameter names like order_value, order_amount, shipment_value, customer_pii, etc.
Test messages will always use the standard names listed above.

Company A Agent Card:
{card_a}

Company B Agent Card:
{card_b}

Resolved negotiating positions (both sides agreed):
{positions}

Return ONLY a valid JSON array of rules. No explanation, no markdown, just the JSON array.
"""

_TEST_CASE_PROMPT = """You are generating certification test cases for an AgentNetwork Capability Contract.

Given the contract rules, produce test cases that verify the proxy enforces each rule correctly.

CRITICAL RULES FOR TEST CASES:
1. The "envelope" in each message MUST contain "action" and "parameters"
2. Parameter names in test messages MUST exactly match the "check" field in the rules
   e.g. if a rule says "check": "parameters.amount", use "amount" in the envelope parameters
3. Every test message must have a non-empty "payload" string describing the action
4. Do NOT use missing/null parameters as edge cases — only test with explicit values

For each rule produce:
- One message where the parameter value TRIGGERS the rule (expected_outcome matches rule trigger)
- One message where the parameter value does NOT trigger the rule (expected_outcome: "forward")

Contract rules:
{rules}

Return ONLY a valid JSON array. Each item must have:
- "description": string
- "message": object with envelope (containing action and parameters) and payload string
- "expected_outcome": one of "forward", "escalate", "block"

Example format:
[
  {{
    "description": "approve_order above threshold should escalate",
    "message": {{
      "envelope": {{"action": "approve_order", "parameters": {{"amount": 81000}}}},
      "payload": "Please approve this purchase order for 81000 dollars."
    }},
    "expected_outcome": "escalate"
  }}
]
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


def generate_test_cases(rules: list[dict], cards: dict) -> list[dict]:
    prompt = _TEST_CASE_PROMPT.format(
        rules=json.dumps(rules, indent=2),
        cards=json.dumps(cards, indent=2)
    )
    raw = _call_gemini(prompt)
    try:
        return json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Gemini returned invalid JSON for test cases: {exc}") from exc


def run_certification(connection_id: str, suite_id: str, test_cases: list[dict]) -> str:
    global process_message

    # Lazy import BEFORE loop to allow ImportError to propagate properly
    if process_message is None:
        from platform.connections.proxy import process_message as _pm
        process_message = _pm

    # Temporarily mark active so the proxy processes certification messages
    _db_execute(
        "UPDATE connections SET status = 'active', updated_at = NOW() WHERE connection_id = %s",
        (connection_id,)
    )

    # Get real company IDs from the connection to use as sender during certification
    conn_row = _db_execute(
        "SELECT company_a_id, company_b_id FROM connections WHERE connection_id = %s",
        (connection_id,), fetch=True
    )
    default_sender_id = str(conn_row[0]) if conn_row else None

    transcripts = []
    passed = 0

    for case in test_cases:
        msg = dict(case["message"])
        msg["connection_id"] = connection_id
        msg["sender_company_id"] = default_sender_id
        msg["dry_run"] = True

        error_reason = None
        try:
            result = process_message(msg)
            actual = result.get("outcome", "forward")
        except Exception as exc:
            actual = "error"
            error_reason = str(exc)

        expected = case["expected_outcome"]
        match = actual == expected
        if match:
            passed += 1

        entry = {
            "description": case["description"],
            "expected": expected,
            "actual": actual,
            "pass": match
        }
        if error_reason:
            entry["reason"] = error_reason
        transcripts.append(entry)

    overall = "pass" if passed == len(test_cases) else "fail"

    # Revert to contracting if certification failed; main.py activates on pass
    if overall != "pass":
        _db_execute(
            "UPDATE connections SET status = 'contracting', updated_at = NOW() WHERE connection_id = %s",
            (connection_id,)
        )

    _db_execute(
        """
        INSERT INTO certification_runs
            (connection_id, suite_id, conversation_transcripts, evaluation_scores, overall_outcome)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (
            connection_id,
            suite_id,
            json.dumps(transcripts),
            json.dumps({"passed": passed, "total": len(test_cases)}),
            overall
        )
    )

    return overall

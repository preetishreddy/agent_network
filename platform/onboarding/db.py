import json
import os
import psycopg2

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}

def save_agent_card(extracted: dict) -> str:
    agent_card = {
        "schema_version": "1.0",
        "company": {
            "name": extracted["company_name"],
            "industry": extracted["industry"]
        },
        "agent": {
            "name": extracted["agent_name"],
            "description": extracted["agent_purpose"],
            "endpoint": extracted["agent_endpoint"],
            "model": "gemini-2.5-flash"
        },
        "capabilities": extracted["capabilities"],
        "preferences": extracted["preferences"]
    }

    profile = {
        "name": extracted["company_name"],
        "industry": extracted["industry"]
    }

    sql = """
        INSERT INTO companies
            (profile, agent_card_json, schema, agent_endpoint, onboarding_status, negotiating_positions)
        VALUES (%s, %s, %s, %s, 'confirmed', %s)
        RETURNING company_id
    """
    params = (
        json.dumps(profile),
        json.dumps(agent_card),
        json.dumps({}),
        extracted["agent_endpoint"],
        json.dumps(extracted.get("negotiating_positions", {}))
    )

    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            company_id = cur.fetchone()[0]

    return str(company_id)

from platform.shared.db_local import get_db
import json
import uuid

def save_agent_card(extracted: dict) -> str:
    company_id = str(uuid.uuid4())
    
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

    conn = get_db()
    with conn:
        conn.execute(
            """INSERT INTO companies
               (company_id, profile, agent_card_json, schema, agent_endpoint, onboarding_status, negotiating_positions)
               VALUES (?, ?, ?, ?, ?, 'confirmed', ?)""",
            (
                company_id,
                json.dumps(profile),
                json.dumps(agent_card),
                json.dumps({}),
                extracted["agent_endpoint"],
                json.dumps(extracted.get("negotiating_positions", {}))
            )
        )
    conn.close()
    return company_id

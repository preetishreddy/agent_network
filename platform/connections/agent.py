import json
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig
from platform.connections.prompts import SYSTEM_PROMPT

def _build_context(user_card: dict, partner_card: dict, user_positions: dict, partner_positions: dict) -> str:
    return f"""
    COMPANY A (USER): {user_card.get('company', {}).get('name')}
    AGENT A: {user_card.get('agent', {}).get('name')}
    A's POSITIONS: {json.dumps(user_positions)}

    COMPANY B (PARTNER): {partner_card.get('company', {}).get('name')}
    AGENT B: {partner_card.get('agent', {}).get('name')}
    B's POSITIONS: {json.dumps(partner_positions)}
    """

def negotiate_message(history: list[dict], user_message: str, user_card: dict, partner_card: dict, user_positions: dict, partner_positions: dict) -> dict:
    vertexai.init(project="agent-network-495215", location="us-central1")
    model = GenerativeModel("gemini-2.5-flash")

    context = _build_context(user_card, partner_card, user_positions, partner_positions)
    
    convo_text = ""
    for h in history:
        prefix = "Assistant" if h["role"] == "assistant" else "User"
        convo_text += f"{prefix}: {h['text']}\n"
    convo_text += f"User: {user_message}"

    prompt = f"{SYSTEM_PROMPT}\n\nCONTEXT:\n{context}\n\nCONVERSATION:\n{convo_text}\n\nJSON RESPONSE:"

    response = model.generate_content(
        prompt,
        generation_config=GenerationConfig(
            temperature=0.2,
            response_mime_type="application/json"
        )
    )

    return json.loads(response.text)

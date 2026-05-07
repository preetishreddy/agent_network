import json
import vertexai
from vertexai.generative_models import GenerativeModel, GenerationConfig
from platform.onboarding.prompts import SYSTEM_PROMPT

def _build_conversation_text(history: list[dict], user_message: str) -> str:
    lines = []
    for turn in history:
        prefix = "Agent" if turn["role"] == "agent" else "User"
        lines.append(f"{prefix}: {turn['text']}")
    lines.append(f"User: {user_message}")
    return "\n".join(lines)

from platform.shared.db import log_trace

def send_message(session: dict, user_message: str) -> dict:
    vertexai.init(project="agent-network-495215", location="us-central1")
    company_id = session.get("company_id")

    model = GenerativeModel(
        model_name="gemini-2.5-flash",
        system_instruction=SYSTEM_PROMPT,
        generation_config=GenerationConfig(response_mime_type="application/json")
    )

    conversation_text = _build_conversation_text(session["history"], user_message)
    chat = model.start_chat()
    response = chat.send_message(conversation_text)

    try:
        parsed = json.loads(response.text)
    except json.JSONDecodeError:
        raise ValueError(f"Gemini returned non-JSON: {response.text[:200]}")

    log_trace(
        event_type="onboarding_turn",
        source_module="onboarding",
        company_id=company_id,
        payload={
            "user_message": user_message,
            "ai_response": parsed,
            "full_history_length": len(session["history"])
        }
    )

    return {
        "reply": parsed["reply"],
        "phase": parsed["phase"],
        "suggested_chips": parsed.get("suggested_chips", []),
        "suggested_capabilities": parsed.get("suggested_capabilities", []),
        "suggested_responses": parsed.get("suggested_responses", []),
        "current_capability_index": parsed.get("current_capability_index", 0),
        "extracted": parsed["extracted"]
    }

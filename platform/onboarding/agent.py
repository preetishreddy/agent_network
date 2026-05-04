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

def send_message(session: dict, user_message: str) -> dict:
    vertexai.init(project="agent-network-495215", location="us-central1")

    model = GenerativeModel(
        model_name="gemini-2.0-flash-001",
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

    return {
        "reply": parsed["reply"],
        "phase": parsed["phase"],
        "current_capability_index": parsed.get("current_capability_index", 0),
        "extracted": parsed["extracted"]
    }

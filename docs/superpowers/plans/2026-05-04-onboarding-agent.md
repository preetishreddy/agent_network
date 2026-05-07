# Onboarding Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build AgentNetwork's Onboarding Agent — a conversational FastAPI service that guides any company rep through registering their AI agent on the platform, producing and saving a structured Agent Card to Cloud SQL.

**Architecture:** FastAPI app with 3 endpoints runs locally (then on Cloud Run). Each user message is processed by Gemini 2.0 Flash, which returns structured JSON containing a conversational reply plus the current extraction state. Session state (conversation history + extracted data) lives in Firestore between requests. When the rep confirms, the Agent Card is written to the `companies` table in Cloud SQL.

**Tech Stack:** Python 3.11, FastAPI, uvicorn, google-cloud-aiplatform (Vertex AI / Gemini 2.0 Flash), google-cloud-firestore, psycopg2-binary, pytest, httpx, pytest-mock

---

## File Map

```
platform/
  onboarding/
    __init__.py     — empty, makes this a Python package
    prompts.py      — system prompt string (no dependencies)
    session.py      — Firestore: create/read/update onboarding sessions
    agent.py        — Gemini: send message, parse JSON response, return updated state
    db.py           — Cloud SQL: INSERT confirmed Agent Card into companies table
    main.py         — FastAPI app: /onboarding/start, /onboarding/message, /onboarding/confirm
  requirements.txt
  Dockerfile
tests/
  __init__.py
  onboarding/
    __init__.py
    test_session.py     — Firestore session tests (Firestore client mocked)
    test_agent.py       — conversation logic tests (Gemini mocked)
    test_db.py          — DB save tests (psycopg2 mocked)
    test_endpoints.py   — FastAPI endpoint tests (session/agent/db all mocked)
scripts/
  run_onboarding.py   — CLI to manually run a full conversation in the terminal
```

---

### Task 1: Project skeleton

**Files:**
- Create: `platform/requirements.txt`
- Create: `platform/onboarding/__init__.py`
- Create: `tests/__init__.py`
- Create: `tests/onboarding/__init__.py`

- [ ] **Step 1: Create the directory structure**

Run in PowerShell from `C:\Users\preet\Projects\agent_network`:
```powershell
New-Item -ItemType Directory -Path platform\onboarding -Force
New-Item -ItemType Directory -Path tests\onboarding -Force
New-Item -ItemType Directory -Path scripts -Force
New-Item -ItemType File -Path platform\onboarding\__init__.py -Force
New-Item -ItemType File -Path tests\__init__.py -Force
New-Item -ItemType File -Path tests\onboarding\__init__.py -Force
```

- [ ] **Step 2: Create requirements.txt**

Create `platform/requirements.txt`:
```
fastapi==0.115.0
uvicorn==0.30.6
google-cloud-aiplatform==1.71.1
google-cloud-firestore==2.19.0
psycopg2-binary==2.9.9
pytest==8.3.3
httpx==0.27.2
pytest-mock==3.14.0
```

- [ ] **Step 3: Install dependencies**

```powershell
pip install -r platform\requirements.txt
```

Expected: All packages install without errors.

- [ ] **Step 4: Commit**

```powershell
git add platform\ tests\ scripts\
git commit -m "chore: scaffold onboarding agent project structure"
```

---

### Task 2: Firestore session layer

**Files:**
- Create: `platform/onboarding/session.py`
- Create: `tests/onboarding/test_session.py`

A "session" is the server's memory of one ongoing onboarding conversation. Think of it like a clipboard the server carries between HTTP requests — without it, each message would arrive with no context. Firestore stores this as a JSON document, one per conversation.

- [ ] **Step 1: Write the failing tests**

Create `tests/onboarding/test_session.py`:
```python
import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.session import create_session, get_session, update_session

INITIAL_EXTRACTED = {
    "company_name": None,
    "industry": None,
    "agent_name": None,
    "agent_purpose": None,
    "agent_endpoint": None,
    "capabilities": [],
    "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
    "negotiating_positions": {}
}

@patch("platform.onboarding.session.firestore")
def test_create_session_returns_session_id(mock_firestore):
    mock_client = MagicMock()
    mock_doc_ref = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value = mock_doc_ref

    session_id = create_session()

    assert isinstance(session_id, str)
    assert len(session_id) > 0
    mock_doc_ref.set.assert_called_once()
    saved = mock_doc_ref.set.call_args[0][0]
    assert saved["phase"] == "INTRO"
    assert saved["history"] == []
    assert saved["extracted"] == INITIAL_EXTRACTED

@patch("platform.onboarding.session.firestore")
def test_get_session_returns_document(mock_firestore):
    mock_client = MagicMock()
    mock_doc = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value.get.return_value = mock_doc
    mock_doc.exists = True
    mock_doc.to_dict.return_value = {
        "session_id": "abc123",
        "phase": "INTRO",
        "history": [],
        "extracted": INITIAL_EXTRACTED
    }

    result = get_session("abc123")

    assert result["session_id"] == "abc123"
    assert result["phase"] == "INTRO"

@patch("platform.onboarding.session.firestore")
def test_get_session_raises_if_not_found(mock_firestore):
    mock_client = MagicMock()
    mock_doc = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value.get.return_value = mock_doc
    mock_doc.exists = False

    with pytest.raises(ValueError, match="Session not found"):
        get_session("nonexistent")

@patch("platform.onboarding.session.firestore")
def test_update_session_writes_fields(mock_firestore):
    mock_client = MagicMock()
    mock_doc_ref = MagicMock()
    mock_firestore.Client.return_value = mock_client
    mock_client.collection.return_value.document.return_value = mock_doc_ref

    update_session("abc123", phase="CAPABILITY_DISCOVERY", history=[{"role": "user", "text": "hi"}])

    mock_doc_ref.update.assert_called_once_with({
        "phase": "CAPABILITY_DISCOVERY",
        "history": [{"role": "user", "text": "hi"}]
    })
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
cd C:\Users\preet\Projects\agent_network
pytest tests/onboarding/test_session.py -v
```
Expected: FAIL — `ModuleNotFoundError: No module named 'platform.onboarding.session'`

- [ ] **Step 3: Write session.py**

Create `platform/onboarding/session.py`:
```python
import uuid
from google.cloud import firestore

COLLECTION = "onboarding_sessions"

def _client():
    return firestore.Client(project="agent-network-495215")

def create_session() -> str:
    session_id = str(uuid.uuid4())
    doc = {
        "session_id": session_id,
        "phase": "INTRO",
        "history": [],
        "extracted": {
            "company_name": None,
            "industry": None,
            "agent_name": None,
            "agent_purpose": None,
            "agent_endpoint": None,
            "capabilities": [],
            "preferences": {
                "data_retention_mode": "full_logging",
                "escalation_contact": None
            },
            "negotiating_positions": {}
        }
    }
    _client().collection(COLLECTION).document(session_id).set(doc)
    return session_id

def get_session(session_id: str) -> dict:
    doc = _client().collection(COLLECTION).document(session_id).get()
    if not doc.exists:
        raise ValueError(f"Session not found: {session_id}")
    return doc.to_dict()

def update_session(session_id: str, **fields) -> None:
    _client().collection(COLLECTION).document(session_id).update(fields)
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
pytest tests/onboarding/test_session.py -v
```
Expected: 4 PASSED

- [ ] **Step 5: Commit**

```powershell
git add platform\onboarding\session.py tests\onboarding\test_session.py
git commit -m "feat: add Firestore session layer for onboarding"
```

---

### Task 3: Conversation system prompt

**Files:**
- Create: `platform/onboarding/prompts.py`

No tests for this file — it's a string constant. Its correctness is validated indirectly when the agent tests run. The most important rules are in the response format section — Gemini must always reply with valid JSON.

- [ ] **Step 1: Create prompts.py**

Create `platform/onboarding/prompts.py`:
```python
SYSTEM_PROMPT = """
You are AgentNetwork's onboarding assistant. AgentNetwork is a platform that allows AI agents
from different companies to work together safely. Your job is to interview a company
representative and collect the information needed to build an Agent Card for their AI agent.

An Agent Card is a structured profile that describes what a company's AI agent can do,
so other agents on the platform know how to collaborate with it.

You will guide the rep through four phases, in order:

INTRO: Learn the company name, industry, agent name, agent purpose, and technical endpoint.
  Ask for the endpoint like this: "What is the resource name or URL for your agent?
  For example, something like projects/123/locations/us-central1/reasoningEngines/456."

CAPABILITY_DISCOVERY: Ask "What are the main things your agent can do?"
  Extract explicit capabilities from the rep's answer.
  Surface implied capabilities they didn't name ("You mentioned quoting — should inventory
  checking be listed as a separate capability?").
  Confirm the final capability list before moving on.

CAPABILITY_DEEP_DIVE: Go through each capability one at a time using current_capability_index.
  For each capability, ask these three questions in order before moving to the next:
    Q1: "What does your agent actually do in this area?" → becomes the capability description
    Q2: "What should your agent never decide on its own without a human approving first?" → store as exclusions in negotiating_positions
    Q3: "Is there a financial or impact threshold above which it should escalate to a human?" → store as threshold in negotiating_positions
  Only advance current_capability_index after all three questions are answered for a capability.

CONFIRMATION: Present the full Agent Card in plain English (not raw JSON).
  Let the rep request changes. If they request changes, update extracted and stay in CONFIRMATION.
  When they confirm ("looks good", "confirmed", "yes", etc.), set phase to COMPLETE.

RULES:
- Ask one focused question at a time. Do not list multiple questions at once.
- Be warm and conversational, not robotic or bureaucratic.
- Move to the next phase only when the current phase is fully complete.
- Do NOT include autonomy thresholds or exclusion rules in the Agent Card itself.
  Store them only in negotiating_positions — they belong in the Capability Contract (a later step).
- For data_sensitivity on capabilities: low = public info, medium = business data, high = financial or PII.

RESPONSE FORMAT — always respond with valid JSON and nothing else outside the JSON:
{
  "reply": "<your conversational message to show the rep>",
  "phase": "<one of: INTRO | CAPABILITY_DISCOVERY | CAPABILITY_DEEP_DIVE | CONFIRMATION | COMPLETE>",
  "current_capability_index": <integer, 0-based index of which capability is being deep-dived>,
  "extracted": {
    "company_name": <string or null>,
    "industry": <string or null>,
    "agent_name": <string or null>,
    "agent_purpose": <string or null>,
    "agent_endpoint": <string or null>,
    "capabilities": [
      {
        "name": "<snake_case_name>",
        "description": "<what it does>",
        "data_sensitivity": "<low | medium | high>"
      }
    ],
    "preferences": {
      "data_retention_mode": "full_logging",
      "escalation_contact": <string or null>
    },
    "negotiating_positions": {
      "<capability_name>": {
        "exclusions": <string or null>,
        "threshold": <string or null>
      }
    }
  }
}
"""
```

- [ ] **Step 2: Commit**

```powershell
git add platform\onboarding\prompts.py
git commit -m "feat: add Gemini system prompt for onboarding conversation"
```

---

### Task 4: Gemini conversation agent

**Files:**
- Create: `platform/onboarding/agent.py`
- Create: `tests/onboarding/test_agent.py`

`agent.py` is the core logic. It takes the current session state and a new user message, formats the full conversation history into one text block, sends it to Gemini, and parses the JSON response back into a Python dict.

Think of Gemini as a very smart secretary reading the whole transcript so far and deciding what to say next — plus updating its structured notes at the same time.

- [ ] **Step 1: Write the failing tests**

Create `tests/onboarding/test_agent.py`:
```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.agent import send_message

SAMPLE_SESSION = {
    "session_id": "sess-001",
    "phase": "INTRO",
    "history": [],
    "extracted": {
        "company_name": None,
        "industry": None,
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

GEMINI_RESPONSE_INTRO = {
    "reply": "Welcome! Can you tell me your company name and what industry you're in?",
    "phase": "INTRO",
    "current_capability_index": 0,
    "extracted": {
        "company_name": None,
        "industry": None,
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

GEMINI_RESPONSE_EXTRACTED = {
    "reply": "Got it — AcmeCo in IoT Manufacturing. What does your agent do?",
    "phase": "INTRO",
    "current_capability_index": 0,
    "extracted": {
        "company_name": "AcmeCo",
        "industry": "IoT Manufacturing",
        "agent_name": None,
        "agent_purpose": None,
        "agent_endpoint": None,
        "capabilities": [],
        "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
        "negotiating_positions": {}
    }
}

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_returns_reply(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_INTRO)

    result = send_message(SAMPLE_SESSION, "Hello")

    assert result["reply"] == GEMINI_RESPONSE_INTRO["reply"]
    assert result["phase"] == "INTRO"

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_returns_extracted_data(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_EXTRACTED)

    result = send_message(SAMPLE_SESSION, "We're AcmeCo, an IoT manufacturer")

    assert result["extracted"]["company_name"] == "AcmeCo"
    assert result["extracted"]["industry"] == "IoT Manufacturing"

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_includes_history_in_prompt(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = json.dumps(GEMINI_RESPONSE_INTRO)

    session_with_history = {
        **SAMPLE_SESSION,
        "history": [{"role": "agent", "text": "Welcome to AgentNetwork!"}]
    }
    send_message(session_with_history, "Hello")

    call_text = mock_chat.send_message.call_args[0][0]
    assert "Welcome to AgentNetwork!" in call_text
    assert "Hello" in call_text

@patch("platform.onboarding.agent.GenerativeModel")
@patch("platform.onboarding.agent.vertexai")
def test_send_message_raises_on_invalid_json(mock_vertexai, mock_model_class):
    mock_model = MagicMock()
    mock_model_class.return_value = mock_model
    mock_chat = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    mock_response = MagicMock()
    mock_chat.send_message.return_value = mock_response
    mock_response.text = "Sorry, I cannot help with that."

    with pytest.raises(ValueError, match="Gemini returned non-JSON"):
        send_message(SAMPLE_SESSION, "Hello")
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
pytest tests/onboarding/test_agent.py -v
```
Expected: FAIL — `ModuleNotFoundError: No module named 'platform.onboarding.agent'`

- [ ] **Step 3: Write agent.py**

Create `platform/onboarding/agent.py`:
```python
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
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
pytest tests/onboarding/test_agent.py -v
```
Expected: 4 PASSED

- [ ] **Step 5: Commit**

```powershell
git add platform\onboarding\agent.py tests\onboarding\test_agent.py
git commit -m "feat: add Gemini conversation agent for onboarding"
```

---

### Task 5: Database save layer

**Files:**
- Create: `platform/onboarding/db.py`
- Create: `tests/onboarding/test_db.py`

When the rep confirms, we take the extracted data from the session and write it permanently to Cloud SQL. The key rule: `negotiating_positions` (exclusions and thresholds) must NOT appear in the Agent Card JSON — they're saved to Firestore only as the company's default negotiating position for Step 5.

- [ ] **Step 1: Write the failing tests**

Create `tests/onboarding/test_db.py`:
```python
import json
import pytest
from unittest.mock import MagicMock, patch

from platform.onboarding.db import save_agent_card

SAMPLE_EXTRACTED = {
    "company_name": "AcmeCo",
    "industry": "IoT Manufacturing",
    "agent_name": "AcmeCo Sales Agent",
    "agent_purpose": "Handles product queries and order quotes",
    "agent_endpoint": "projects/1060840416124/locations/us-central1/reasoningEngines/8242595020494864384",
    "capabilities": [
        {"name": "product_catalog", "description": "Share product specs", "data_sensitivity": "low"},
        {"name": "order_quoting", "description": "Generate quotes", "data_sensitivity": "medium"}
    ],
    "preferences": {
        "data_retention_mode": "full_logging",
        "escalation_contact": "ops@acmeco.demo"
    },
    "negotiating_positions": {
        "order_quoting": {"exclusions": "orders over $50k", "threshold": "$50,000"}
    }
}

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_returns_company_id(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    company_id = save_agent_card(SAMPLE_EXTRACTED)

    assert company_id == "generated-uuid-123"

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_executes_insert_with_returning(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    mock_cursor.execute.assert_called_once()
    sql, params = mock_cursor.execute.call_args[0]
    assert "INSERT INTO companies" in sql
    assert "RETURNING company_id" in sql

@patch("platform.onboarding.db.psycopg2")
def test_save_agent_card_excludes_negotiating_positions(mock_psycopg2):
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_psycopg2.connect.return_value = mock_conn
    mock_conn.__enter__ = MagicMock(return_value=mock_conn)
    mock_conn.__exit__ = MagicMock(return_value=False)
    mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
    mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
    mock_cursor.fetchone.return_value = ("generated-uuid-123",)

    save_agent_card(SAMPLE_EXTRACTED)

    sql, params = mock_cursor.execute.call_args[0]
    agent_card = json.loads(params[1])
    assert "negotiating_positions" not in agent_card
    assert agent_card["company"]["name"] == "AcmeCo"
    assert len(agent_card["capabilities"]) == 2
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
pytest tests/onboarding/test_db.py -v
```
Expected: FAIL — `ModuleNotFoundError: No module named 'platform.onboarding.db'`

- [ ] **Step 3: Write db.py**

Create `platform/onboarding/db.py`:
```python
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
            "model": "gemini-2.0-flash-001"
        },
        "capabilities": extracted["capabilities"],
        "preferences": extracted["preferences"]
    }

    profile = {
        "name": extracted["company_name"],
        "industry": extracted["industry"]
    }

    sql = """
        INSERT INTO companies (profile, schema, agent_card_json, agent_endpoint, onboarding_status)
        VALUES (%s, %s, %s, %s, 'confirmed')
        RETURNING company_id
    """
    params = (
        json.dumps(profile),
        json.dumps({}),
        json.dumps(agent_card),
        extracted["agent_endpoint"]
    )

    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            company_id = cur.fetchone()[0]

    return str(company_id)
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
pytest tests/onboarding/test_db.py -v
```
Expected: 3 PASSED

- [ ] **Step 5: Commit**

```powershell
git add platform\onboarding\db.py tests\onboarding\test_db.py
git commit -m "feat: add DB save layer for confirmed Agent Cards"
```

---

### Task 6: FastAPI endpoints

**Files:**
- Create: `platform/onboarding/main.py`
- Create: `tests/onboarding/test_endpoints.py`

FastAPI is the web server — the front door. It receives HTTP POST requests, calls the right function (session/agent/db), and returns a JSON response. Three endpoints cover the full lifecycle of one onboarding conversation.

- [ ] **Step 1: Write the failing tests**

Create `tests/onboarding/test_endpoints.py`:
```python
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from platform.onboarding.main import app

client = TestClient(app)

@patch("platform.onboarding.main.create_session")
def test_start_returns_session_id(mock_create):
    mock_create.return_value = "test-session-id"

    response = client.post("/onboarding/start")

    assert response.status_code == 200
    assert response.json() == {"session_id": "test-session-id"}

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.send_message")
@patch("platform.onboarding.main.update_session")
def test_message_returns_reply_and_phase(mock_update, mock_send, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }
    mock_send.return_value = {
        "reply": "Tell me about your company.",
        "phase": "INTRO",
        "current_capability_index": 0,
        "extracted": {"company_name": None}
    }

    response = client.post("/onboarding/message", json={
        "session_id": "sess-001",
        "message": "Hello"
    })

    assert response.status_code == 200
    assert response.json()["reply"] == "Tell me about your company."
    assert response.json()["phase"] == "INTRO"

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.send_message")
@patch("platform.onboarding.main.update_session")
def test_message_appends_both_turns_to_history(mock_update, mock_send, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }
    mock_send.return_value = {
        "reply": "Got it!",
        "phase": "INTRO",
        "current_capability_index": 0,
        "extracted": {"company_name": "AcmeCo"}
    }

    client.post("/onboarding/message", json={"session_id": "sess-001", "message": "We're AcmeCo"})

    call_kwargs = mock_update.call_args[1]
    assert len(call_kwargs["history"]) == 2
    assert call_kwargs["history"][0] == {"role": "user", "text": "We're AcmeCo"}
    assert call_kwargs["history"][1] == {"role": "agent", "text": "Got it!"}

@patch("platform.onboarding.main.get_session")
@patch("platform.onboarding.main.save_agent_card")
@patch("platform.onboarding.main.update_session")
def test_confirm_saves_card_and_returns_company_id(mock_update, mock_save, mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "CONFIRMATION",
        "history": [],
        "extracted": {
            "company_name": "AcmeCo",
            "industry": "IoT",
            "agent_name": "AcmeCo Sales Agent",
            "agent_purpose": "Handles queries",
            "agent_endpoint": "projects/123/reasoningEngines/456",
            "capabilities": [],
            "preferences": {"data_retention_mode": "full_logging", "escalation_contact": None},
            "negotiating_positions": {}
        }
    }
    mock_save.return_value = "company-uuid-789"

    response = client.post("/onboarding/confirm", json={"session_id": "sess-001"})

    assert response.status_code == 200
    assert response.json()["company_id"] == "company-uuid-789"
    mock_update.assert_called_once_with("sess-001", onboarding_status="confirmed")

@patch("platform.onboarding.main.get_session")
def test_confirm_rejects_wrong_phase(mock_get):
    mock_get.return_value = {
        "session_id": "sess-001",
        "phase": "INTRO",
        "history": [],
        "extracted": {}
    }

    response = client.post("/onboarding/confirm", json={"session_id": "sess-001"})

    assert response.status_code == 400
    assert "not ready" in response.json()["detail"]
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
pytest tests/onboarding/test_endpoints.py -v
```
Expected: FAIL — `ModuleNotFoundError: No module named 'platform.onboarding.main'`

- [ ] **Step 3: Write main.py**

Create `platform/onboarding/main.py`:
```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from platform.onboarding.session import create_session, get_session, update_session
from platform.onboarding.agent import send_message
from platform.onboarding.db import save_agent_card

app = FastAPI(title="AgentNetwork Onboarding API")

class MessageRequest(BaseModel):
    session_id: str
    message: str

class ConfirmRequest(BaseModel):
    session_id: str

@app.post("/onboarding/start")
def start():
    session_id = create_session()
    return {"session_id": session_id}

@app.post("/onboarding/message")
def message(req: MessageRequest):
    session = get_session(req.session_id)
    result = send_message(session, req.message)

    new_history = session["history"] + [
        {"role": "user", "text": req.message},
        {"role": "agent", "text": result["reply"]}
    ]

    update_session(
        req.session_id,
        phase=result["phase"],
        history=new_history,
        extracted=result["extracted"],
        current_capability_index=result["current_capability_index"]
    )

    return {"reply": result["reply"], "phase": result["phase"]}

@app.post("/onboarding/confirm")
def confirm(req: ConfirmRequest):
    session = get_session(req.session_id)

    if session["phase"] not in ("CONFIRMATION", "COMPLETE"):
        raise HTTPException(status_code=400, detail="Session not ready for confirmation")

    company_id = save_agent_card(session["extracted"])
    update_session(req.session_id, onboarding_status="confirmed")

    return {"company_id": company_id, "message": "Agent Card saved successfully"}
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
pytest tests/onboarding/test_endpoints.py -v
```
Expected: 5 PASSED

- [ ] **Step 5: Run the full test suite**

```powershell
pytest tests/onboarding/ -v
```
Expected: All 16 tests pass (4 session + 4 agent + 3 db + 5 endpoints)

- [ ] **Step 6: Commit**

```powershell
git add platform\onboarding\main.py tests\onboarding\test_endpoints.py
git commit -m "feat: add FastAPI endpoints for onboarding agent"
```

---

### Task 7: CLI test script + live end-to-end test

**Files:**
- Create: `scripts/run_onboarding.py`

This is how you'll manually test the full conversation before deploying. It calls the locally running FastAPI server and lets you type messages in your terminal, simulating an AcmeCo rep going through onboarding live.

- [ ] **Step 1: Check GCP authentication**

Firestore and Vertex AI both require GCP credentials. Run:
```powershell
gcloud auth application-default print-access-token
```
If this prints a token, you're authenticated. If it fails, run `gcloud auth application-default login` first and follow the browser prompt.

- [ ] **Step 2: Create the CLI script**

Create `scripts/run_onboarding.py`:
```python
"""
Manual end-to-end test for the Onboarding Agent.

Usage:
  Terminal 1: uvicorn platform.onboarding.main:app --reload --port 8000
  Terminal 2: python scripts/run_onboarding.py
"""

import httpx

BASE = "http://localhost:8000"

def main():
    print("=== AgentNetwork Onboarding Agent ===\n")
    print("Type your messages to the agent. Type 'confirm' when ready to save the Agent Card.\n")

    r = httpx.post(f"{BASE}/onboarding/start")
    r.raise_for_status()
    session_id = r.json()["session_id"]
    print(f"Session started: {session_id}\n")

    r = httpx.post(f"{BASE}/onboarding/message", json={"session_id": session_id, "message": "Hello"})
    r.raise_for_status()
    data = r.json()
    print(f"Agent [{data['phase']}]: {data['reply']}\n")

    while True:
        user_input = input("You: ").strip()
        if not user_input:
            continue

        if user_input.lower() == "confirm":
            r = httpx.post(f"{BASE}/onboarding/confirm", json={"session_id": session_id})
            if r.status_code == 200:
                result = r.json()
                print(f"\n Agent Card saved. Company ID: {result['company_id']}")
                print(f"  Message: {result['message']}")
            else:
                print(f"\n Cannot confirm yet: {r.json().get('detail')}")
                print("  Continue the conversation until the agent reaches CONFIRMATION phase.")
            break

        r = httpx.post(f"{BASE}/onboarding/message", json={"session_id": session_id, "message": user_input})
        r.raise_for_status()
        data = r.json()
        print(f"\nAgent [{data['phase']}]: {data['reply']}\n")

if __name__ == "__main__":
    main()
```

- [ ] **Step 3: Start the server**

In Terminal 1:
```powershell
$env:DB_PASSWORD = "-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa"
cd C:\Users\preet\Projects\agent_network
uvicorn platform.onboarding.main:app --reload --port 8000
```
Expected: `Application startup complete.`

- [ ] **Step 4: Run the CLI script and walk through AcmeCo onboarding**

In Terminal 2:
```powershell
cd C:\Users\preet\Projects\agent_network
python scripts/run_onboarding.py
```

Use these answers when the agent asks (adapt to the conversation naturally):
- Company: AcmeCo, IoT Manufacturing
- Agent name: AcmeCo Sales Agent
- Agent purpose: Handles product catalog queries, inventory checks, and order quoting for B2B customers
- Endpoint: `projects/1060840416124/locations/us-central1/reasoningEngines/8242595020494864384`
- Capabilities: product catalog, order quoting
- For exclusions: "Nothing over $100,000 without human sign-off"
- For thresholds: "$50,000 for order quoting"
- Type "confirm" once the agent presents the final card

Expected: Conversation advances through all phases, agent presents the card, typing "confirm" prints a company_id.

- [ ] **Step 5: Verify the record in Cloud SQL**

```powershell
python -c "
import psycopg2, psycopg2.extras, json, os
conn = psycopg2.connect(host='104.198.138.58', user='postgres', password=os.environ['DB_PASSWORD'], dbname='agent_network', sslmode='require')
cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
cur.execute(\"SELECT company_id, onboarding_status, agent_endpoint, agent_card_json FROM companies WHERE onboarding_status = 'confirmed' ORDER BY created_at DESC LIMIT 1\")
row = cur.fetchone()
print(json.dumps(dict(row), indent=2, default=str))
conn.close()
"
```
Expected: Prints the newly inserted company with `onboarding_status: confirmed` and a populated `agent_card_json` that includes capabilities but no `negotiating_positions`.

- [ ] **Step 6: Commit**

```powershell
git add scripts\run_onboarding.py
git commit -m "feat: add CLI test script for onboarding conversation"
```

---

### Task 8: Dockerfile + Cloud Run deploy

**Files:**
- Create: `platform/Dockerfile`

Cloud Run is Google's serverless container platform. You package the FastAPI app into a Docker container (a self-contained box with Python + all dependencies), push it to Google's registry, and Cloud Run runs it — giving it a public HTTPS URL that the May 7 demo can hit.

- [ ] **Step 1: Create the Dockerfile**

Create `platform/Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY onboarding/ ./onboarding/

ENV PYTHONPATH=/app

CMD ["uvicorn", "onboarding.main:app", "--host", "0.0.0.0", "--port", "8080"]
```

- [ ] **Step 2: Build and test the container locally**

```powershell
cd C:\Users\preet\Projects\agent_network\platform
docker build -t onboarding-agent .
docker run -p 8080:8080 -e DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" onboarding-agent
```

In a second terminal:
```powershell
curl -X POST http://localhost:8080/onboarding/start
```
Expected: `{"session_id":"<uuid>"}`

- [ ] **Step 3: Deploy to Cloud Run**

```powershell
cd C:\Users\preet\Projects\agent_network\platform
gcloud builds submit --tag gcr.io/agent-network-495215/onboarding-agent --project agent-network-495215
gcloud run deploy onboarding-agent `
  --image gcr.io/agent-network-495215/onboarding-agent `
  --region us-central1 `
  --platform managed `
  --allow-unauthenticated `
  --set-env-vars DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" `
  --memory 512Mi `
  --project agent-network-495215
```

Expected: Ends with a Service URL like `https://onboarding-agent-<hash>-uc.a.run.app`

- [ ] **Step 4: Test the deployed endpoint**

Replace `SERVICE_URL` with the URL printed by the deploy command:
```powershell
$SERVICE_URL = "https://onboarding-agent-<hash>-uc.a.run.app"
curl -X POST "$SERVICE_URL/onboarding/start"
```
Expected: `{"session_id":"<uuid>"}`

- [ ] **Step 5: Update the CLI script to point at the deployed URL**

Edit `scripts/run_onboarding.py` line 12, change:
```python
BASE = "http://localhost:8000"
```
to the deployed URL, then run another full end-to-end test against the live service.

- [ ] **Step 6: Commit**

```powershell
git add platform\Dockerfile
git commit -m "feat: add Dockerfile and deploy onboarding agent to Cloud Run"
```

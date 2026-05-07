# Onboarding Agent — Design Spec
Date: 2026-05-03
Status: Approved by user. Ready for implementation plan.

---

## What It Is

The first AgentNetwork platform component. A conversational agent that guides a company rep through registering their agent on the network. Produces a structured Agent Card and stores it in the `companies` table.

---

## Architecture

```
User (CLI test script now / product website later)
        ↓  HTTP POST
FastAPI on Cloud Run  ←── first real routes on the backend
        ↓  session state
Firestore (onboarding_sessions collection)
        ↓  LLM calls
Gemini 2.0 Flash (via Vertex AI SDK)
        ↓  on confirm
Cloud SQL → companies table
```

### API Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/onboarding/start` | Creates a session, returns `session_id` |
| POST | `/onboarding/message` | Sends a message, returns agent reply |
| POST | `/onboarding/confirm` | Human confirms card → saves to DB, sets `onboarding_status = confirmed` |

---

## Conversation Flow

Four phases, tracked as `phase` in Firestore session document:

### Phase 1 — INTRO
Agent asks the rep to describe their company and what their agent does.
Extracts: company name, industry, agent purpose.

### Phase 2 — CAPABILITY DISCOVERY
Agent asks: "What are the main things your agent can do?"
- Extracts explicit capabilities from the rep's answer
- Surfaces implied capabilities the rep didn't name ("You mentioned quoting — should inventory check be a separate capability?")
- Confirms the final capability list before proceeding

### Phase 3 — CAPABILITY DEEP-DIVE (one loop per capability)
Three questions per capability:
1. "What does your agent do in this area?" → description
2. "What should it never decide without a human approving first?" → default exclusions (stored as negotiating position for Step 5)
3. "Is there a financial or impact threshold above which it should escalate?" → default threshold (stored as negotiating position for Step 5)

### Phase 4 — CARD GENERATION + CONFIRMATION
- Agent presents the full Agent Card in plain English (not raw JSON)
- Rep can request changes or confirm
- On confirm → saves to `companies` table

---

## Demo Company Complexity

| Company | Capabilities | Demo Purpose |
|---|---|---|
| AcmeCo | 2 (catalog, quoting) | Simple baseline — shown live during demo |
| Walmart | 4 (procurement, PO approval, vendor mgmt, delivery) | Complex enterprise config |
| SmallShop | 1 (inventory reorder) | Minimal config — contrast to Walmart |
| FreightCo | 2 (routing, shipment tracking) | Different interaction type (logistics) |

---

## Agent Card Format

A2A-inspired but AgentNetwork's own format. **Does NOT include autonomy thresholds or exclusion rules** — those are connection-specific and live in the Capability Contract (Step 5), not the Agent Card.

```json
{
  "schema_version": "1.0",
  "company": {
    "name": "AcmeCo",
    "industry": "IoT Manufacturing"
  },
  "agent": {
    "name": "AcmeCo Sales Agent",
    "description": "Handles product queries, inventory, and order quotes",
    "endpoint": "projects/1060840416124/locations/us-central1/reasoningEngines/8242595020494864384",
    "model": "gemini-2.0-flash-001"
  },
  "capabilities": [
    {
      "name": "product_catalog",
      "description": "Share product specs, availability, and pricing",
      "data_sensitivity": "low"
    },
    {
      "name": "order_quoting",
      "description": "Generate quotes based on quantity and pricing tiers",
      "data_sensitivity": "medium"
    }
  ],
  "preferences": {
    "data_retention_mode": "full_logging",
    "escalation_contact": "ops@acmeco.demo"
  }
}
```

### Key Design Decision
Q2 and Q3 answers (exclusions and thresholds) from the deep-dive are stored as the company's **default negotiating position**. They surface in Step 5 when the Capability Contract is built — not hardcoded into the Agent Card itself.

---

## What Is NOT In Scope Here
- Frontend UI (product website — comes later)
- Autonomy thresholds in the Agent Card (Step 5 / Capability Contract)
- Onboarding all four companies (AcmeCo is the live demo; others can be pre-seeded or run through the agent)

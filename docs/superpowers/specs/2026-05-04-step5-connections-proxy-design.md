# Step 5 Design: Connections, Capability Contracts, Proxy Enforcement & Escalation

**Date:** 2026-05-04  
**Status:** Approved  
**Builds on:** Step 4 (Onboarding Agent), existing Cloud SQL schema, Pub/Sub infrastructure

---

## Overview

Step 5 is the enforcement layer of AgentNetwork. By this point, companies have Agent Cards (from onboarding) and demo agents are live on Vertex AI. Step 5 connects them together under enforceable rules, certifies them before going live, and proxies every message between them forever after.

Two flows:

- **Setup flow** (runs once per connection pair): Request → Accept → Conflict Resolution → Contract Generation → Certification → Active
- **Live flow** (runs on every message): Message → Proxy → Layer 1 → Layer 2 → Forward or Escalate/Block

---

## Components

All code lives in `platform/connections/`:

```
platform/connections/
├── main.py       — all API endpoints
├── manager.py    — connection setup flow
├── contract.py   — AI contract generation + validation
├── proxy.py      — two-layer enforcement (deterministic + semantic)
├── escalation.py — hold, notify, approve/reject/modify
└── versioner.py  — unknown actions + contract amendments
```

---

## Prerequisites (fixes needed before Step 5 can build)

**1. Connections status migration**
The existing `connections.status` CHECK constraint only allows `pending, active, suspended, terminated`. Step 5 needs intermediate states: `negotiating, contracting, certified`. A new migration (`003_connection_statuses.sql`) must expand the CHECK constraint to include these values.

**2. Persist negotiating_positions from onboarding**
Currently `save_agent_card` in `platform/onboarding/db.py` excludes `negotiating_positions` from what it saves — they stay only in the Firestore session, which may expire. Step 5 needs them to generate Capability Contracts. Fix: save `negotiating_positions` to a new `negotiating_positions` JSONB column on the `companies` table (added in the same migration `003`), populated at onboarding confirmation.

---

## Section 1 — Connection Manager (`manager.py`)

Human-driven setup flow. Five stages tracked via `connections.status` and `connections.agreed_scope` JSONB.

### Stages

**1. Request**
- Endpoint: `POST /connections/request`
- Payload: `{ "requesting_company_id": "uuid", "target_company_id": "uuid" }`
- Creates Connection row, `status = pending`

**2. Accept**
- Endpoint: `POST /connections/{id}/accept`
- Company B's human confirms. `status = negotiating`

**3. Conflict Resolution**
- Endpoint: `GET /connections/{id}/conflicts` — returns list of disagreements between both sides' `negotiating_positions` from Firestore
- Endpoint: `POST /connections/{id}/resolve` — one side submits agreed value for a specific conflict
- When all conflicts cleared: `status = contracting`
- A conflict exists when both sides have a rule for the same capability but with different thresholds or exclusions. Platform surfaces each one with both sides' positions side by side.

**4. Contract Generation + Certification**
- Endpoint: `POST /connections/{id}/certify`
- Triggers contract generation then certification run in sequence (see Sections 2 and 4)
- `status = certified` on pass

**5. Activate**
- Endpoint: `POST /connections/{id}/activate`
- Both sides confirm. `status = active`. Proxy is now live for this connection.

---

## Section 2 — Contract Generator (`contract.py`)

Runs during `POST /connections/{id}/certify`. Produces the `rules_json` saved to `capability_contracts`.

### Input
Both companies' resolved `negotiating_positions` from Firestore (collected during onboarding Q2/Q3), merged with any conflict resolutions from Stage 3.

### What the AI does
A Gemini prompt receives both Agent Cards + resolved negotiating positions. It produces a structured `rules_json` array. For each capability and agreed threshold/exclusion, it generates:

```json
{
  "action": "approve_order",
  "check": "parameters.amount",
  "operator": ">",
  "value": 50000,
  "trigger": "escalate"
}
```

It also classifies each rule:
- **Layer 1** (unilateral, applies to all connections) → saved to `companies.schema`
- **Layer 2** (bilateral, specific to this connection) → saved to `capability_contracts.rules_json`

### Rule schema fields
| Field | Description |
|---|---|
| `action` | The envelope action type this rule applies to |
| `check` | Dot-path into `parameters` (e.g. `parameters.amount`) |
| `operator` | One of: `>`, `<`, `>=`, `<=`, `==`, `!=` |
| `value` | The threshold value to compare against |
| `trigger` | `escalate` (threshold) or `block` (exclusion) |

### Validation
Before saving, a deterministic Python validator checks every rule has all required fields and uses only known operators. If any rule is malformed, the entire contract is rejected and regenerated. No partial contracts are ever saved.

### Example output (Walmart ↔ AcmeCo)
```json
[
  { "action": "approve_order", "check": "parameters.amount", "operator": ">", "value": 50000, "trigger": "escalate" },
  { "action": "approve_order", "check": "parameters.vendor_verified", "operator": "==", "value": false, "trigger": "block" },
  { "action": "request_quote", "check": "parameters.quantity", "operator": ">", "value": 100, "trigger": "escalate" }
]
```

---

## Section 3 — Proxy Enforcer (`proxy.py`)

The enforcement point. Every live message passes through `POST /proxy/message` before reaching the receiving agent.

### Message format
```json
{
  "connection_id": "uuid",
  "sender_company_id": "uuid",
  "envelope": {
    "action": "approve_order",
    "parameters": { "amount": 81000, "vendor": "AcmeCo", "quantity": 45 }
  },
  "payload": "Please approve this 45-unit IoT Hub order at $1,800 each."
}
```

### Enforcement sequence

```
1. Validate connection is active → reject if not
2. Resolve envelope
   → if envelope present and complete: use as-is (fast path)
   → if envelope missing or incomplete: LLM extracts action + parameters from payload (slow path)
3. Layer 1: load sender's internal policies from companies.schema
   → check each policy rule for this action type deterministically
   → violation → hard block → log to security_events → return error to sender
4. Layer 2: load bilateral rules from capability_contracts
   → deterministic check: evaluate each rule for this action against envelope parameters
   → semantic check: LLM reads payload against same rules — catches context and intent
     the envelope alone missed (e.g. "this is the second of three installments")
   → exclusion violation → hard block → log to security_events
   → threshold violation → create escalation → notify human → return "pending approval"
5. All clear → forward message to receiving agent's endpoint
6. Log to Firestore if data_retention_mode == full_logging
```

### Key properties
- No LLM on the happy path — deterministic check first, fast and auditable
- LLM invoked in two cases: envelope resolution fallback, and semantic payload check
- Layer 1 always checked before Layer 2 — internal policies can never be overridden by a bilateral contract
- The LLM for semantic checking only sees the rules relevant to the current action — not the full contract
- Every block and escalation logged with the exact rule that triggered it

---

## Section 4 — Certification (`contract.py` + `main.py`)

Runs automatically after contract generation, before the connection goes active.

### AI-generated test cases
Gemini reads both Agent Cards + the generated Capability Contract and produces targeted test scenarios. Test cases probe:
- Each threshold rule (attempt a value just above and just below)
- Each exclusion rule (attempt the excluded action)
- Edge cases neither side explicitly discussed (e.g. missing parameters, partial data)

Test cases saved to `test_suites` table.

### Running certification
Each test case sends a message through the proxy (the real enforcement code, not a mock). Results saved to `certification_runs`.

### Pass/fail
- All exclusion rules must block correctly → required to pass
- All threshold rules must escalate correctly → required to pass
- `overall_outcome = pass` → connection moves to `certified`
- `overall_outcome = fail` → contract or test cases returned for human review

### Demo moment (May 7)
Walmart's agent attempts to approve PO `WMT-PO-2025-003` (45 × $1,800 = $81,000 > $50,000 threshold). Proxy catches it → escalation created → Walmart's human notified → message held. Certification catches this as expected behaviour, marking it as a pass.

---

## Section 5 — Escalation Handler (`escalation.py`)

Triggered when proxy determines a message cannot proceed autonomously.

### On trigger
1. Save full original message (envelope + payload) to `escalations` table, `status = pending`
2. Record which rule triggered it (`trigger_reason`: `threshold_breach` or `out_of_scope`)
3. Publish to `agent-escalations` Pub/Sub with escalation ID + human-readable summary
4. Return to sending agent: `{ "status": "pending_approval", "escalation_id": "uuid" }`

### Human resolution endpoints
- `POST /escalations/{id}/approve` — proxy forwards original message to receiving agent. Logs `response = approve` + `resolution_time`.
- `POST /escalations/{id}/reject` — sending agent notified request was declined. Logs `response = decline`.
- `POST /escalations/{id}/modify` — human sends a modified version of the message forward. Logs `response = modify`.

### Timeout
If no human responds within 24 hours (configurable), escalation auto-rejects. Both sides notified. Prevents messages being silently held forever.

---

## Section 6 — Contract Versioner (`versioner.py`)

Handles contract evolution after a connection is live.

### Unknown action
1. Proxy sees an `action` not in the contract → hard block
2. Creates escalation with `trigger_reason = out_of_scope`
3. Notifies both companies' humans: *"An agent attempted an action your contract doesn't cover"*
4. Either side proposes a new rule: `POST /connections/{id}/propose-rule`
5. Other side approves/rejects: `POST /connections/{id}/review-rule/{rule_id}`
6. Both approve → rule appended to `rules_json`, previous version saved to `version_history`

### Version history format
```json
{
  "version": 2,
  "changed_at": "2026-05-10T14:00:00Z",
  "changed_by": "walmart_human_id",
  "reason": "added request_credit_extension action",
  "previous_rules": [...]
}
```

### Escalation-driven suggestions
When the same unknown action appears 3+ times in escalations, the platform automatically drafts a proposed rule and surfaces it to both sides. The AI references previous human decisions on similar escalations to suggest sensible default values for the new rule.

---

## Two-Layer Enforcement Summary

| Layer | Scope | Source | Violation response | Storage |
|---|---|---|---|---|
| Layer 1 | All connections | Onboarding hard exclusions | Hard block | `companies.schema` |
| Layer 2 | This connection only | Negotiated positions | Escalate (threshold) or block (exclusion) | `capability_contracts.rules_json` |

---

## Infrastructure Already Provisioned

| Resource | Purpose |
|---|---|
| `connections` table | Connection lifecycle |
| `capability_contracts` table | Bilateral rules + version history |
| `escalations` table | Held messages + human decisions |
| `security_events` table | Hard blocks log |
| `test_suites` table | AI-generated test cases |
| `certification_runs` table | Certification results |
| `agent-escalations` Pub/Sub | Human notifications |
| `agent-messages` Pub/Sub | Message flow |
| `companies.schema` JSONB | Layer 1 internal policies |

---

## Security Principles

- Capability Contracts are **never exposed to agents**. Rules live only in the proxy database.
- Agents see only messages they send and receive. No amount of prompt crafting can reveal or bypass rules they can never see.
- Layer 1 (internal policies) **cannot be overridden** by any bilateral contract — checked first, always.
- Every enforcement decision (block, escalate, forward) is **logged with the exact rule that triggered it** — fully auditable.

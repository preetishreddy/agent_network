# Phase 1: Foundation

## Overview
Build the infrastructure, demo company data, and demo company agents before touching any AgentNetwork product logic. Nothing gets proxied or certified until there are real agents on both ends.

---

## Build Order

### Step 1 — Database & Backend Skeleton
Instantiate Cloud SQL and Firestore using the schema below. Deploy a FastAPI skeleton to Cloud Run (no logic yet, just routes). This is the only step with no dependencies.

**Critical:** The `data_retention_mode` field on Connections must exist from day one. All message-saving logic downstream branches on it. Retrofitting it later touches every layer.

### Step 2 — Seed Demo Company Data
Populate the databases with realistic data for all four demo companies. This is the "ground truth" the demo agents will query.

| Company | Data to Seed |
|---|---|
| AcmeCo | Product catalog, inventory levels, pricing tiers |
| Walmart | Purchase order templates, delivery schedules, approved vendor list |
| SmallShop | Simple product list, stock counts |
| FreightCo | Shipment routes, capacity schedules, tracking data |

**Note:** Seed at least one Walmart scenario where their agent *would* exceed an autonomy boundary if not constrained. This is the demo failure moment in certification.

### Step 3 — Demo Company Agents (Vertex AI Agent Engine)
Spin up four agents in Vertex AI Agent Engine — one per company. Each gets:
- A system prompt defining their persona and role
- Tool definitions pointing to their seeded data in Cloud SQL / Firestore
- A live endpoint that AgentNetwork will later proxy to

These agents are the *targets* of the AgentNetwork platform. They are not AgentNetwork itself.

**Walmart agent design note:** Configure the Walmart agent loosely enough that the Test Case Generator can catch it attempting to agree to something above its autonomy threshold. The demo requires a visible failure during certification, not just a happy path.

### Step 4 — AgentNetwork Onboarding Agent (First Platform Component)
Build the narrative-driven Onboarding Agent on Vertex AI. It should:
- Accept plain English from a user playing the role of a company rep
- Ask the three plain questions per capability to configure behaviour
- Generate structured Agent Card JSON pointing to the company's endpoint (created in Step 3)
- Present the card for human review and confirmation before storing

Output stored in the `Companies` table: `agent_card_json`, `schema`, `agent_endpoint`, `onboarding_status = confirmed`.

### Step 5 — Connections, Certification & Proxy (Core Product)
Build the enforcement layer, certification pipeline, and connection flow. By this point there are real agents with real endpoints and real Agent Cards — the proxy has something to route between.

---

## Database Schema

### Infrastructure Split

| Store | Tables |
|---|---|
| **Cloud SQL** (structured, relational) | Companies, Connections, Capability Contracts, Test Suites, Certification Runs, Escalations, Security Events |
| **Firestore** (real-time, variable structure) | Messages, live conversation threads |

---

### Cloud SQL Tables

#### Companies
| Field | Notes |
|---|---|
| `company_id` | Primary Key |
| `profile` | Name, contact, basic info |
| `schema` | Capability schema — version-controlled. Changes trigger re-certification. |
| `agent_card_json` | Generated A2A Agent Card |
| `agent_endpoint` | Routing destination for the agent |
| `onboarding_status` | `pending`, `in_progress`, `confirmed` |

#### Connections
| Field | Notes |
|---|---|
| `connection_id` | Primary Key |
| `company_a_id` | Foreign Key → Companies |
| `company_b_id` | Foreign Key → Companies |
| `status` | `pending`, `active`, `suspended`, `terminated` |
| `agreed_scope` | High-level boundaries of the relationship |
| `autonomy_config` | Per-side rules for autonomous decision-making |
| `data_retention_mode` | `full_logging`, `metadata_only`, `ephemeral` — set per connection, per side |

#### Capability Contracts
| Field | Notes |
|---|---|
| `contract_id` | Primary Key |
| `connection_id` | Foreign Key → Connections |
| `rules_json` | Machine-readable rules for deterministic enforcement. Checked by Python script only — no LLM interpretation. |
| `version_history` | Audit trail of all contract changes |

#### Test Suites
| Field | Notes |
|---|---|
| `suite_id` | Primary Key |
| `connection_id` | Foreign Key → Connections |
| `test_cases` | Prompts and scenarios |
| `categories` | `routine`, `edge`, `boundary` |
| `expected_outcomes` | Benchmark for the Evaluator Agent |
| `version_history` | Grows as production failures generate new cases |

#### Certification Runs
| Field | Notes |
|---|---|
| `run_id` | Primary Key |
| `connection_id` | Foreign Key → Connections |
| `suite_id` | Foreign Key → Test Suites |
| `conversation_transcripts` | Simulated dialogue — stored even in ZDR mode (internal certification data, not live business data) |
| `evaluation_scores` | Scored on: Comprehension, Accuracy, Action Quality, Boundary Compliance |
| `overall_outcome` | `pass`, `fail` |

#### Escalations
| Field | Notes |
|---|---|
| `escalation_id` | Primary Key |
| `connection_id` | Foreign Key → Connections |
| `message_id` | Foreign Key → Messages (Firestore) |
| `trigger_reason` | `threshold_breach`, `out_of_scope`, `agent_uncertainty`, `quality_flag` |
| `human_notified` | Timestamp + contact |
| `response` | Human's action: approve, modify, decline, answer directly |
| `resolution_time` | For SLA analytics |

> Always logged regardless of `data_retention_mode`.

#### Security Events
| Field | Notes |
|---|---|
| `event_id` | Primary Key |
| `connection_id` | Foreign Key → Connections |
| `event_type` | `injection_attempt`, `anomaly_flag`, `blocked_message` |
| `reasons` | Why the deterministic or LLM layer blocked it |

> Always logged regardless of `data_retention_mode`.

---

### Firestore Collections

#### Messages
| Field | Notes |
|---|---|
| `message_id` | Document ID |
| `connection_id` | Reference to Connections |
| `content` | Actual payload — **null if `data_retention_mode` is `metadata_only` or `ephemeral`** |
| `proxy_outcomes` | Results from deterministic + LLM enforcement layers |
| `status` | `delivered`, `escalated`, `blocked` |
| `latency` | Connection health metric |

---

## Infrastructure Checklist (Before Writing Any Code)

- [ ] GCP project created
- [ ] Vertex AI API enabled
- [ ] Cloud SQL instance provisioned
- [ ] Firestore provisioned
- [ ] Firebase Auth configured
- [ ] Cloud Run enabled
- [ ] Pub/Sub provisioned (needed by Step 5 proxy — wire up early so message flow is designed around it)
- [ ] $300 free trial activated
- [ ] Google for Startups application submitted (up to $200k credits)

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Agent runtime | Vertex AI Agent Engine | Managed routing, LangGraph support, native GCP integration |
| Backend | FastAPI on Cloud Run | Serverless, deterministic Python enforcement layer lives here |
| Structured data | Cloud SQL | Relational, auditable, legally defensible |
| Real-time messages | Firestore | Variable structure, real-time threads |
| Async delivery | Pub/Sub | No dropped payloads, guaranteed delivery |
| Auth | Firebase Auth | Built-in, integrates with GCP |
| Frontend | Next.js on Firebase Hosting | Fast CDN, free tier |
| ZDR enforcement | `data_retention_mode` field on Connections from day one | Retrofitting touches every layer — must be there at schema creation |

---

## Demo Target: May 7 — Google Cambridge Showcase

The four companies are not real users. They are seeded demo entities built to tell the AcmeCo story:

| Company | Role in Demo | Key Config |
|---|---|---|
| AcmeCo | Main POV — the company the audience watches onboard and connect | Narrative-driven onboarding, shown live |
| Walmart | Large enterprise partner | ZDR mode, complex capability contract, high autonomy threshold, **deliberately configured to fail one boundary test** |
| SmallShop | Small business partner | Simple config, full logging, low autonomy — contrast with Walmart |
| FreightCo | Logistics partner | Different interaction type (delivery coordination, not procurement) — shows network breadth |

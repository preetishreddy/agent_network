# AgentNetwork Website — Product Design Spec

**Date:** 2026-05-05
**Scope:** Public marketing site + full logged-in product experience
**Priority:** Logged-in product experience first (needed for 1-min demo recording)

---

## Overview

AgentNetwork is a B2B platform that enforces AI agent-to-agent communication via bilateral Capability Contracts. The website has two parts:

1. **Public marketing site** — explains the product, drives signups
2. **Logged-in product** — the actual experience for companies using the platform

The logged-in product serves two personas at different times:
- **Developers** — set up integrations, review raw JSON, configure endpoints
- **Business owners / ops managers** — monitor connections, manage escalations, approve/reject held messages day-to-day

---

## Tech Stack

- **Frontend:** Next.js (App Router)
- **Hosting:** Firebase Hosting
- **Auth:** Firebase Auth (email/password to start)
- **Backend:** Existing FastAPI APIs (onboarding on :8000, connections on :8001)
- **Styling:** Tailwind CSS

---

## Public Pages

### Marketing Site (/)
- Hero section: value proposition — "Your AI agents, connected safely"
- How it works: 3-step visual (Onboard → Connect → Enforce)
- Key features: bilateral contracts, certification, escalation inbox, network view
- Pricing / waitlist section
- Sign up CTA throughout

### Sign Up (/signup)
Fields: company name, email, password. On submit → create Firebase Auth account → redirect to setup wizard.

### Login (/login)
Email + password. On success → redirect to dashboard (or wizard if onboarding incomplete).

---

## Setup Wizard (/setup)

First-time experience. Full screen, no sidebar. Progress indicator at top (4 steps). User cannot access the dashboard until wizard is complete.

### Step 1 — Agent Endpoint
- Text input for agent URL (e.g. `https://agent.acmeco.com/api`)
- Below the input: category chips (E-commerce, Logistics, Procurement, Manufacturing, Retail, Other) — clicking one pre-fills suggestions and context for the AI in step 2
- "Continue" button

### Step 2 — Onboarding Conversation
- Full-screen chat takeover. No chrome except the progress bar at top.
- AI messages appear on the left. User input at the bottom.
- At each AI question, 2-3 quick-pick chips appear above the input box (e.g. "order_quoting", "inventory_check", "shipment_coordination"). Clicking a chip submits it as a message.
- User can also type freely at any point — AI adapts either way.
- AI covers: what the agent does, capabilities, thresholds per capability, hard exclusions.
- Conversation ends when AI presents a summary and asks for confirmation.

### Step 3 — Review Agent Card
- Two views toggled by a tab:
  - **Simple view** — capabilities listed in plain English cards. Each card shows: capability name, what it does, data sensitivity, threshold (e.g. "Escalates orders above $10,000"), exclusions.
  - **Developer view** — raw Agent Card JSON with a copy button. "Request changes" button opens a text input to describe what to change (sends back into the AI conversation).
- "Confirm Agent Card" button saves and moves to step 4.

### Step 4 — Done
- "Your Agent Card is live on AgentNetwork."
- Two CTAs: "Connect to a company" → /connect | "Share your invite code" → copies invite code to clipboard.
- "Go to dashboard" link.

---

## Dashboard (/dashboard)

Landing page after setup wizard. Two-panel layout: left sidebar (navigation + escalation summary), main content area.

### Left Sidebar
- Logo + company name
- Nav links: Dashboard, My Agent Card, Connections, Network
- **Escalation inbox summary** — count of pending escalations across ALL connections. Clicking opens the relevant connection page.

### Main Content
- **Top stats bar:** Active connections | Pending escalations | Messages today | Blocks triggered
- **Connections section:** Graph view by default, list view toggle (see Network Page below for detail)
- **"New Connection" button** — prominent, takes to /connect

---

## Agent Card Page (/agent-card)

Standalone page for viewing and managing the company's Agent Card.

- Same two-view toggle as wizard step 3 (Simple / Developer)
- **Simple view:** capability cards in plain English
- **Developer view:** full raw JSON, copy button, "Request changes" button
- "Re-run onboarding" option to update the card via a new AI conversation

---

## Connect Page (/connect)

Two sections:

### Send an Invite
- Input: email address or company name (if they're already on the platform, autocomplete shows them)
- On submit: generates a unique invite code, sends email to the other company, shows "Invite sent" confirmation with the code to share manually as backup

### Enter an Invite Code
- Input: paste a code received from another company
- On submit: validates the code, shows the requesting company's name, "Accept connection" button

### Pending Invites
- List of sent invites (awaiting response) and received invites (awaiting your action)
- Each row: company name, date sent/received, status, Accept / Decline buttons

---

## Connection Setup Flow (/connections/[id]/setup)

Shown after both sides accept an invite. Three sequential stages displayed on one page, each unlocking after the previous completes.

### Stage 1 — Negotiation
- Each company sees ONLY their own positions — the other side's positions are never revealed
- The platform acts as a neutral intermediary: it detects conflicts internally and asks each side to agree on a shared value without exposing what the other side asked for
- Each conflict shown as: "Your position on `approve_order` threshold is $10,000. Both parties must agree on a shared threshold to proceed. What threshold do you agree to?"
- For each conflict: a resolve input where the human submits their agreed value
- If both sides' submitted values are compatible, the conflict resolves automatically
- If still incompatible, the platform flags it and asks again — no numbers from the other side are shown
- "Submit resolutions" button — both sides must resolve all conflicts before Stage 2 unlocks

### Stage 2 — Certification
- Triggered automatically once conflicts are resolved
- Live pipeline view:
  ```
  Generating contract rules...        ✓
  Generating test cases (12)...       ✓
  Running tests...          [========= ] 10/12
  ```
- Each test row shows: description, expected outcome, actual outcome, pass/fail
- On completion, pipeline collapses into a summary card: "12/12 tests passed. Connection certified."
- If any tests fail: failure details shown, "Retry certification" button

### Stage 3 — Capability Contract
- The agreed bilateral rules, shown after certification passes
- Same two-view toggle:
  - **Simple view:** plain English rule cards — "Orders over $50,000 will be held for your procurement manager's approval"
  - **Developer view:** raw rules JSON
- "Activate Connection" button — makes the connection live

---

## Connection Page (/connections/[id])

Day-to-day view for a single active connection. Three zones:

### Top — Stats Bar
Messages today | Escalations pending | Blocks triggered | Avg latency (ms)

### Middle — Escalation Inbox
Each held message shows:
- Action (e.g. `approve_order`)
- Key parameter (e.g. `amount: $81,000`)
- Reason held (e.g. "Amount exceeds $50,000 threshold")
- Time received

Four action buttons per escalation:
- **Approve** — forwards the original message as-is
- **Reject** — sends rejection back to the sending agent
- **Modify** — opens an editor to change message parameters before approving
- **Respond directly** — opens a text input to send a custom message back to the sending agent

### Bottom — Activity Feed
Chronological log of all messages through this connection.
Each row: timestamp | action | outcome (FORWARDED / ESCALATED / BLOCKED) | parameters summary
Click any row to expand full message details (envelope + payload + which rule triggered).

### Sidebar Panel
- Partner company name + agent name
- Capability Contract summary (link to full contract)
- Connection status + activated date

---

## Network Page (/network)

Overview of all connections. Two views toggled at top right.

### Graph View (default)
- Company's own node in the center
- Lines radiating out to each connected company
- Node color: green = active, amber = pending, red = suspended
- Click a node: slides open a right panel with that connection's summary (stats, pending escalations, quick link to full connection page)

### List View
Each connection as a table row:
- Partner company name
- Status
- Contract rules count
- Messages this week
- Escalations pending
- Last activity
- "View" button → connection page

### Both views
- "New Connection" button top right
- Filter/search bar (by company name, status)

---

## Key Design Principles

1. **Capabilities are private.** The directory never shows another company's Agent Card or capabilities. Connection is invite-only.
2. **Two views everywhere.** Agent Card, Capability Contract — always a plain English view for business users and a raw JSON view for developers.
3. **Escalations surface everywhere.** Pending escalations appear in the sidebar on every page, not just the connection page.
4. **Wizard is gated.** Users cannot access the dashboard until the setup wizard is complete.
5. **AI conversation is the product.** The onboarding chat is full-screen, no distractions — it's the core "wow" moment.

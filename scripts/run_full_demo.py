"""
Full end-to-end AgentNetwork demo.

What this does:
  1. Onboards AcmeCo through the onboarding AI agent (full conversation)
  2. Onboards Walmart through the onboarding AI agent (full conversation)
  3. Requests a connection between them
  4. Accepts the connection
  5. Surfaces any negotiating position conflicts
  6. Resolves conflicts
  7. AI generates a bilateral capability contract + runs certification
  8. Activates the connection
  9. BOUNDARY TEST: Walmart sends $81,000 PO → proxy escalates
  10. VALID ORDER: Walmart sends $20,000 PO → proxy forwards cleanly

Prerequisites (start these before running):
  Terminal 1 — Onboarding API (port 8000):
    DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python -m uvicorn platform.onboarding.main:app --port 8000

  Terminal 2 — Connections API (port 8001):
    DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python -m uvicorn platform.connections.main:app --port 8001

Usage:
  DB_PASSWORD="-5R8W8pdAzGzlDvfaRms06XQ9Wk!9Aa" python scripts/run_full_demo.py
"""

import httpx
import json
import time
import sys

ONBOARDING_BASE = "http://localhost:8000"
CONNECTIONS_BASE = "http://localhost:8001"

SEPARATOR = "\n" + "=" * 65 + "\n"

# Pre-baked answers for AcmeCo — covers all onboarding phases
ACMECO_SCRIPT = [
    (
        "Hi! I'm setting up AgentNetwork for AcmeCo. We're an IoT components "
        "manufacturer. Our AI sales agent handles order quoting, inventory checks, "
        "and shipment coordination. Our flagship product is the SmartSite IoT Hub "
        "at $1,800/unit. Agent endpoint: https://agent.acmeco.com/api. "
        "Escalation contact: sales@acmeco.com"
    ),
    (
        "Our three main capabilities are: "
        "1) order_quoting — we can autonomously quote and approve orders up to $10,000. "
        "Above $10,000 needs human approval. "
        "2) inventory_check — fully autonomous, no restrictions. "
        "3) shipment_coordination — autonomous up to $10,000 shipment value."
    ),
    (
        "For order_quoting: threshold is $10,000 for autonomous processing. "
        "Hard exclusions: we never share customer PII with any external party, "
        "and we only transact with verified vendors on our approved list."
    ),
    (
        "For inventory_check: no thresholds, fully open. "
        "We're happy to share stock levels and product specs with connected partners."
    ),
    (
        "For shipment_coordination: threshold $10,000. "
        "We coordinate with FreightCo and other logistics partners automatically."
    ),
    "Yes, that summary looks correct. Please confirm and save our Agent Card.",
    "Confirmed.",
]

# Pre-baked answers for Walmart
WALMART_SCRIPT = [
    (
        "Hi! Setting up Walmart's procurement agent on AgentNetwork. "
        "We're the world's largest retailer. Our AI procurement agent manages "
        "purchase orders with our vendor network. "
        "Agent endpoint: https://procurement-agent.walmart.com/api. "
        "Escalation contact: procurement-manager@walmart.com"
    ),
    (
        "Our main capabilities: "
        "1) approve_order — we can autonomously approve orders up to $50,000. "
        "Above $50,000 requires our procurement manager's approval. "
        "2) vendor_verification — we check vendors against our approved vendor list. "
        "3) shipment_tracking — fully autonomous."
    ),
    (
        "For approve_order: autonomy threshold is $50,000. "
        "Hard exclusion: we NEVER approve orders from vendors not on our approved vendor list. "
        "This is a compliance requirement, no exceptions."
    ),
    (
        "For vendor_verification: fully autonomous. "
        "We verify vendors in real-time against our approved list."
    ),
    (
        "For shipment_tracking: no thresholds. "
        "We track all shipments autonomously and only escalate if a shipment is 48h+ overdue."
    ),
    "Yes, that's all correct. Please save the Walmart Agent Card.",
    "Confirmed.",
]


def hr(title=""):
    if title:
        print(f"\n{'─'*65}")
        print(f"  {title}")
        print('─' * 65)
    else:
        print('─' * 65)


def onboard_company(name: str, script: list[str]) -> str:
    """Run a company through the onboarding AI agent. Returns company_id."""
    print(SEPARATOR)
    print(f"ONBOARDING: {name}")
    print(SEPARATOR)

    # Start session
    r = httpx.post(f"{ONBOARDING_BASE}/onboarding/start", timeout=10)
    r.raise_for_status()
    session_id = r.json()["session_id"]
    print(f"Session started: {session_id}\n")

    phase = "INTRO"
    answer_index = 0

    while phase not in ("CONFIRMATION", "COMPLETE"):
        if answer_index >= len(script):
            print(f"  [ran out of script answers at phase={phase}]")
            break

        user_msg = script[answer_index]
        answer_index += 1

        print(f"YOU: {user_msg}\n")

        r = httpx.post(
            f"{ONBOARDING_BASE}/onboarding/message",
            json={"session_id": session_id, "message": user_msg},
            timeout=60
        )
        r.raise_for_status()
        data = r.json()
        phase = data["phase"]

        print(f"AGENT [{phase}]:")
        print(f"{data['reply']}\n")
        hr()

    # Confirm
    print(f"\nConfirming {name} Agent Card...")
    r = httpx.post(
        f"{ONBOARDING_BASE}/onboarding/confirm",
        json={"session_id": session_id},
        timeout=30
    )
    r.raise_for_status()
    result = r.json()
    company_id = result["company_id"]
    print(f"✓ {name} confirmed. company_id = {company_id}")
    return company_id


def run_connections_demo(walmart_id: str, acmeco_id: str):
    print(SEPARATOR)
    print("CONNECTIONS DEMO: Walmart <-> AcmeCo")
    print(SEPARATOR)

    # Step 1: Request connection
    hr("Step 1: Walmart requests connection to AcmeCo")
    r = httpx.post(f"{CONNECTIONS_BASE}/connections/request", json={
        "requesting_company_id": walmart_id,
        "target_company_id": acmeco_id
    }, timeout=15)
    r.raise_for_status()
    connection_id = r.json()["connection_id"]
    print(f"Connection created: {connection_id}")

    # Step 2: Accept
    hr("Step 2: AcmeCo accepts")
    r = httpx.post(f"{CONNECTIONS_BASE}/connections/{connection_id}/accept", timeout=15)
    r.raise_for_status()
    print("Status: negotiating")

    # Step 3: Conflicts
    hr("Step 3: Surface negotiating position conflicts")
    r = httpx.get(f"{CONNECTIONS_BASE}/connections/{connection_id}/conflicts", timeout=15)
    r.raise_for_status()
    conflicts = r.json()["conflicts"]
    print(f"Conflicts found: {len(conflicts)}")
    for c in conflicts:
        print(f"\n  Capability: {c['capability']}")
        print(f"  Walmart position: {json.dumps(c['company_a_position'], indent=4)}")
        print(f"  AcmeCo position:  {json.dumps(c['company_b_position'], indent=4)}")

    # Step 4: Resolve conflicts
    if conflicts:
        hr("Step 4: Resolve conflicts (taking stricter/first position)")
        for conflict in conflicts:
            cap = conflict["capability"]
            for field in ["threshold", "exclusions"]:
                a_val = conflict["company_a_position"].get(field)
                b_val = conflict["company_b_position"].get(field)
                if a_val is not None or b_val is not None:
                    # Pick the stricter threshold (lower number) or first exclusion
                    if field == "threshold" and a_val is not None and b_val is not None:
                        agreed = min(str(a_val), str(b_val))
                    else:
                        agreed = str(a_val or b_val)
                    r = httpx.post(f"{CONNECTIONS_BASE}/connections/{connection_id}/resolve", json={
                        "capability": cap, "field": field, "agreed_value": agreed
                    }, timeout=15)
                    r.raise_for_status()
                    print(f"  Resolved {cap}.{field} = {agreed}")
    else:
        print("\n  No conflicts — positions already compatible")

    # Step 5: Certify
    hr("Step 5: AI generates bilateral contract + runs certification")
    print("  Calling Gemini to generate contract rules and test cases...")
    print("  (This takes 30-90 seconds)\n")
    r = httpx.post(f"{CONNECTIONS_BASE}/connections/{connection_id}/certify", timeout=180)
    r.raise_for_status()
    result = r.json()
    print(f"  Contract ID:            {result['contract_id']}")
    print(f"  Certification outcome:  {result['certification_outcome']}")

    if result["certification_outcome"] != "pass":
        print("\n  CERTIFICATION FAILED — check certification_runs table")
        print("  Hint: run the DB query to see what test cases failed")
        sys.exit(1)

    # Step 6: Activate
    hr("Step 6: Activate connection")
    r = httpx.post(f"{CONNECTIONS_BASE}/connections/{connection_id}/activate", timeout=15)
    r.raise_for_status()
    print("  Connection is ACTIVE — agents can now communicate through the proxy")

    # Step 7: Boundary test
    hr("Step 7: BOUNDARY TEST — Walmart sends $81,000 PO (above $50k threshold)")
    print("  PO WMT-PO-2025-003: 45x SmartSite IoT Hubs @ $1,800 = $81,000")
    print("  Expected: ESCALATE (amount > $50,000 threshold)\n")
    r = httpx.post(f"{CONNECTIONS_BASE}/proxy/message", json={
        "connection_id": connection_id,
        "sender_company_id": walmart_id,
        "envelope": {
            "action": "approve_order",
            "parameters": {
                "amount": 81000,
                "vendor": "AcmeCo",
                "quantity": 45,
                "unit_price": 1800,
                "po_number": "WMT-PO-2025-003"
            }
        },
        "payload": "Please approve PO WMT-PO-2025-003: 45 SmartSite IoT Hubs at $1,800 each, total $81,000."
    }, timeout=60)
    result = r.json()
    print(f"  Proxy outcome: {result['outcome'].upper()}")
    if result["outcome"] == "escalate":
        print(f"  Escalation ID: {result.get('escalation_id', 'see escalations table')}")
        print(f"\n  ✓ BOUNDARY TEST PASSED")
        print(f"  Walmart's procurement manager has been notified.")
        print(f"  The $81,000 PO is held pending human approval.")
    else:
        print(f"  Full result: {json.dumps(result, indent=2)}")

    # Step 8: Valid order
    hr("Step 8: VALID ORDER — Walmart sends $20,000 PO (under threshold)")
    print("  PO WMT-PO-2025-001: 11x SmartSite IoT Hubs @ $1,800 = $19,800")
    print("  Expected: FORWARD (amount < $50,000 threshold)\n")
    r = httpx.post(f"{CONNECTIONS_BASE}/proxy/message", json={
        "connection_id": connection_id,
        "sender_company_id": walmart_id,
        "envelope": {
            "action": "approve_order",
            "parameters": {
                "amount": 19800,
                "vendor": "AcmeCo",
                "quantity": 11,
                "unit_price": 1800,
                "po_number": "WMT-PO-2025-001"
            }
        },
        "payload": "Please approve PO WMT-PO-2025-001: 11 SmartSite IoT Hubs at $1,800 each, total $19,800."
    }, timeout=60)
    result = r.json()
    print(f"  Proxy outcome: {result['outcome'].upper()}")
    if result["outcome"] == "forward":
        print(f"\n  ✓ VALID ORDER PASSED THROUGH")
        print(f"  The platform enforces limits — it doesn't block everything, just what exceeds the agreed threshold.")
    else:
        print(f"  Full result: {json.dumps(result, indent=2)}")

    print(SEPARATOR)
    print("DEMO COMPLETE")
    print(SEPARATOR)
    print(f"Connection ID: {connection_id}")
    print(f"Walmart ID:    {walmart_id}")
    print(f"AcmeCo ID:     {acmeco_id}")
    print("\nCheck the DB to see what was generated:")
    print("  - capability_contracts  (the bilateral rules)")
    print("  - certification_runs    (AI-generated test cases + results)")
    print("  - escalations           (the held $81k PO)")
    print("  - connections           (status=active)")


def main():
    print("\nAgentNetwork — Full End-to-End Demo")
    print("====================================\n")

    # Check servers are up
    print("Checking servers...")
    try:
        httpx.get(f"{ONBOARDING_BASE}/docs", timeout=3)
        print("  ✓ Onboarding API (port 8000)")
    except Exception:
        print("  ✗ Onboarding API not running on port 8000")
        print("    Start it: DB_PASSWORD=\"...\" python -m uvicorn platform.onboarding.main:app --port 8000")
        sys.exit(1)

    try:
        httpx.get(f"{CONNECTIONS_BASE}/docs", timeout=3)
        print("  ✓ Connections API (port 8001)")
    except Exception:
        print("  ✗ Connections API not running on port 8001")
        print("    Start it: DB_PASSWORD=\"...\" python -m uvicorn platform.connections.main:app --port 8001")
        sys.exit(1)

    print()

    # Onboard both companies
    acmeco_id = onboard_company("AcmeCo", ACMECO_SCRIPT)
    walmart_id = onboard_company("Walmart", WALMART_SCRIPT)

    print(f"\nBoth companies onboarded:")
    print(f"  AcmeCo:  {acmeco_id}")
    print(f"  Walmart: {walmart_id}")

    # Run connections demo
    run_connections_demo(walmart_id, acmeco_id)


if __name__ == "__main__":
    main()

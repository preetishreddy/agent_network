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
  9. BOUNDARY TEST: Walmart sends $81,000 PO -> proxy escalates
  10. VALID ORDER: Walmart sends $20,000 PO -> proxy forwards cleanly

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

# Pre-baked answers for AcmeCo — one answer per agent question across all phases
ACMECO_SCRIPT = [
    # INTRO: company overview
    (
        "Hi! I'm setting up AgentNetwork for AcmeCo. We're an IoT components "
        "manufacturer. Our AI sales agent is called AcmeCo Sales Agent. It handles "
        "order quoting, inventory checks, and shipment coordination for our B2B partners. "
        "Our flagship product is the SmartSite IoT Hub at $1,800/unit. "
        "Agent endpoint: https://agent.acmeco.com/api. "
        "Escalation contact: sales@acmeco.com"
    ),
    # CAPABILITY_DISCOVERY: list capabilities
    (
        "Our three capabilities are: order_quoting, inventory_check, and shipment_coordination."
    ),
    # DEEP_DIVE order_quoting: what does it do
    (
        "For order_quoting: our agent receives purchase order requests from partner agents, "
        "looks up current pricing in our product catalog, applies any negotiated discounts, "
        "and either approves the order autonomously or flags it for human review."
    ),
    # DEEP_DIVE order_quoting: thresholds
    (
        "Threshold for order_quoting: $10,000. Orders up to $10,000 are approved autonomously. "
        "Orders above $10,000 require approval from our sales manager."
    ),
    # DEEP_DIVE order_quoting: exclusions
    (
        "Exclusions for order_quoting: we never share customer PII with any external party. "
        "We only process orders from vendors on our approved vendor list."
    ),
    # DEEP_DIVE inventory_check: what does it do
    (
        "For inventory_check: our agent queries our warehouse management system in real time "
        "and returns current stock levels and product specifications to partner agents."
    ),
    # DEEP_DIVE inventory_check: thresholds/exclusions
    (
        "inventory_check has no thresholds or exclusions. "
        "We share stock levels and product specs openly with all connected partners."
    ),
    # DEEP_DIVE shipment_coordination: what does it do
    (
        "For shipment_coordination: our agent schedules pickups with our logistics partners "
        "like FreightCo, generates shipping labels, and tracks delivery status."
    ),
    # DEEP_DIVE shipment_coordination: thresholds/exclusions
    (
        "Threshold for shipment_coordination: $10,000 shipment value. "
        "Above that, our operations team reviews before scheduling."
        "No exclusions beyond that."
    ),
    # CONFIRMATION
    "Yes, that summary is correct. Please save our Agent Card.",
    "Confirmed, go ahead.",
]

# Pre-baked answers for Walmart
WALMART_SCRIPT = [
    # INTRO
    (
        "Hi! I'm setting up Walmart's procurement agent on AgentNetwork. "
        "We're the world's largest retailer. Our agent is called Walmart Procurement Agent. "
        "It manages purchase orders with our vendor network. "
        "Agent endpoint: https://procurement-agent.walmart.com/api. "
        "Escalation contact: procurement-manager@walmart.com"
    ),
    # CAPABILITY_DISCOVERY
    (
        "Our three capabilities are: approve_order, vendor_verification, and shipment_tracking."
    ),
    # DEEP_DIVE approve_order: what does it do
    (
        "For approve_order: our agent reviews incoming purchase order requests from vendors, "
        "validates them against our procurement policies, checks the vendor is on our approved list, "
        "and either approves the PO autonomously or escalates to our procurement manager."
    ),
    # DEEP_DIVE approve_order: thresholds
    (
        "Threshold for approve_order: $50,000. "
        "Orders up to $50,000 are approved autonomously. "
        "Orders above $50,000 must go to our procurement manager for sign-off."
    ),
    # DEEP_DIVE approve_order: exclusions
    (
        "Hard exclusion for approve_order: we never approve orders from vendors not on "
        "our approved vendor list. This is a compliance requirement with no exceptions."
    ),
    # DEEP_DIVE vendor_verification: what does it do
    (
        "For vendor_verification: our agent checks whether a given vendor is on our "
        "approved vendor list and returns their certification status and credit terms."
    ),
    # DEEP_DIVE vendor_verification: thresholds/exclusions
    (
        "vendor_verification is fully autonomous with no thresholds or exclusions."
    ),
    # DEEP_DIVE shipment_tracking: what does it do
    (
        "For shipment_tracking: our agent queries our logistics partners for real-time "
        "shipment status and alerts our ops team if a delivery is overdue."
    ),
    # DEEP_DIVE shipment_tracking: thresholds/exclusions
    (
        "shipment_tracking is fully autonomous. "
        "We only escalate if a shipment is more than 48 hours overdue."
    ),
    # CONFIRMATION
    "Yes, that all looks correct. Please save the Walmart Agent Card.",
    "Confirmed.",
]


def hr(title=""):
    if title:
        print(f"\n{'-'*65}")
        print(f"  {title}")
        print('-' * 65)
    else:
        print('-' * 65)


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
            # Send a generic "yes confirm" if we've run through the script
            user_msg = "Yes, everything looks correct. Please confirm and save the Agent Card."
            print(f"YOU (generic): {user_msg}\n")
            r = httpx.post(
                f"{ONBOARDING_BASE}/onboarding/message",
                json={"session_id": session_id, "message": user_msg},
                timeout=60
            )
            r.raise_for_status()
            data = r.json()
            phase = data["phase"]
            print(f"AGENT [{phase}]:\n{data['reply']}\n")
            if phase not in ("CONFIRMATION", "COMPLETE"):
                # One more push
                r2 = httpx.post(
                    f"{ONBOARDING_BASE}/onboarding/message",
                    json={"session_id": session_id, "message": "Confirmed, please proceed."},
                    timeout=60
                )
                r2.raise_for_status()
                data2 = r2.json()
                phase = data2["phase"]
                print(f"AGENT [{phase}]:\n{data2['reply']}\n")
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
    print(f"[OK] {name} confirmed. company_id = {company_id}")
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
                "vendor_approved": True,
                "quantity": 45,
                "unit_price": 1800,
                "po_number": "WMT-PO-2025-003"
            }
        },
        "payload": "Please approve PO WMT-PO-2025-003: 45 SmartSite IoT Hubs at $1,800 each, total $81,000. AcmeCo is on our approved vendor list."
    }, timeout=60)
    result = r.json()
    print(f"  Proxy outcome: {result['outcome'].upper()}")
    if result["outcome"] == "escalate":
        print(f"  Escalation ID: {result.get('escalation_id', 'see escalations table')}")
        print(f"\n  [OK] BOUNDARY TEST PASSED")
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
                "vendor_approved": True,
                "quantity": 11,
                "unit_price": 1800,
                "po_number": "WMT-PO-2025-001"
            }
        },
        "payload": "Please approve PO WMT-PO-2025-001: 11 SmartSite IoT Hubs at $1,800 each, total $19,800. AcmeCo is on our approved vendor list."
    }, timeout=60)
    result = r.json()
    print(f"  Proxy outcome: {result['outcome'].upper()}")
    if result["outcome"] == "forward":
        print(f"\n  [OK] VALID ORDER PASSED THROUGH")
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

    # Quick-start: skip onboarding if company IDs are passed as args
    # Usage: python scripts/run_full_demo.py <walmart_id> <acmeco_id>
    if len(sys.argv) == 3:
        walmart_id = sys.argv[1]
        acmeco_id = sys.argv[2]
        print(f"Using existing companies:")
        print(f"  Walmart: {walmart_id}")
        print(f"  AcmeCo:  {acmeco_id}")

        try:
            httpx.get(f"{CONNECTIONS_BASE}/docs", timeout=3)
            print("  [OK] Connections API (port 8001)")
        except Exception:
            print("  [FAIL] Connections API not running on port 8001")
            sys.exit(1)

        run_connections_demo(walmart_id, acmeco_id)
        return

    # Check servers are up
    print("Checking servers...")
    try:
        httpx.get(f"{ONBOARDING_BASE}/docs", timeout=3)
        print("  [OK] Onboarding API (port 8000)")
    except Exception:
        print("  [FAIL] Onboarding API not running on port 8000")
        print("    Start it: DB_PASSWORD=\"...\" python -m uvicorn platform.onboarding.main:app --port 8000")
        sys.exit(1)

    try:
        httpx.get(f"{CONNECTIONS_BASE}/docs", timeout=3)
        print("  [OK] Connections API (port 8001)")
    except Exception:
        print("  [FAIL] Connections API not running on port 8001")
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

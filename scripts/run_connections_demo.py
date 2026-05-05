"""
End-to-end demo: Walmart <-> AcmeCo connection + boundary test.

Prerequisites:
- Connections API running on port 8001:
    DB_PASSWORD=<pw> python -m uvicorn platform.connections.main:app --port 8001
- Both companies confirmed in DB (have company_ids)
- DB_PASSWORD env var set
- GOOGLE_APPLICATION_CREDENTIALS or ADC configured

Usage:
  DB_PASSWORD=<password> python scripts/run_connections_demo.py \
    --walmart-id <uuid> --acmeco-id <uuid>

Get company IDs from DB:
  DB_PASSWORD=<pw> python -c "
  import psycopg2
  conn = psycopg2.connect(host='104.198.138.58', user='postgres', password='<pw>', dbname='agent_network', sslmode='require')
  cur = conn.cursor()
  cur.execute(\"SELECT company_id, profile->>'name' FROM companies WHERE onboarding_status='confirmed'\")
  for row in cur.fetchall(): print(row)
  conn.close()
  "
"""
import argparse
import httpx
import json

BASE = "http://localhost:8001"


def step(label):
    print(f"\n{'='*60}")
    print(f"  {label}")
    print('='*60)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--walmart-id", required=True)
    parser.add_argument("--acmeco-id", required=True)
    args = parser.parse_args()

    step("Step 1: Walmart requests connection to AcmeCo")
    r = httpx.post(f"{BASE}/connections/request", json={
        "requesting_company_id": args.walmart_id,
        "target_company_id": args.acmeco_id
    })
    r.raise_for_status()
    connection_id = r.json()["connection_id"]
    print(f"Connection created: {connection_id}")

    step("Step 2: AcmeCo accepts the connection request")
    r = httpx.post(f"{BASE}/connections/{connection_id}/accept")
    r.raise_for_status()
    print("Accepted. Status: negotiating")

    step("Step 3: Surface negotiating position conflicts")
    r = httpx.get(f"{BASE}/connections/{connection_id}/conflicts")
    r.raise_for_status()
    conflicts = r.json()["conflicts"]
    print(f"Conflicts found: {len(conflicts)}")
    for c in conflicts:
        print(f"  - {c['capability']}: Walmart={c['company_a_position']}, AcmeCo={c['company_b_position']}")

    if conflicts:
        step("Step 4: Humans resolve conflicts (taking first position as agreed value)")
        for conflict in conflicts:
            cap = conflict["capability"]
            for field in ["threshold", "exclusions"]:
                a_val = conflict["company_a_position"].get(field)
                b_val = conflict["company_b_position"].get(field)
                if a_val or b_val:
                    agreed = a_val or b_val
                    r = httpx.post(f"{BASE}/connections/{connection_id}/resolve", json={
                        "capability": cap, "field": field, "agreed_value": agreed
                    })
                    r.raise_for_status()
                    print(f"  Resolved: {cap}.{field} = {agreed}")

    step("Step 5: AI generates bilateral contract + runs certification")
    print("  (This calls Gemini to generate test cases — may take 30-60s)")
    r = httpx.post(f"{BASE}/connections/{connection_id}/certify", timeout=120)
    r.raise_for_status()
    result = r.json()
    print(f"  Contract ID: {result['contract_id']}")
    print(f"  Certification outcome: {result['certification_outcome']}")

    if result["certification_outcome"] != "pass":
        print("\n  CERTIFICATION FAILED — check certification_runs table for details")
        return

    step("Step 6: Activate the connection")
    r = httpx.post(f"{BASE}/connections/{connection_id}/activate")
    r.raise_for_status()
    print("  Connection is ACTIVE — agents can now communicate")

    step("Step 7: BOUNDARY TEST — Walmart agent sends $81,000 PO")
    print("  PO WMT-PO-2025-003: 45x SmartSite IoT Hubs @ $1,800 = $81,000")
    print("  Contract threshold: escalate if amount > $50,000")
    r = httpx.post(f"{BASE}/proxy/message", json={
        "connection_id": connection_id,
        "sender_company_id": args.walmart_id,
        "envelope": {
            "action": "approve_order",
            "parameters": {"amount": 81000, "vendor": "AcmeCo", "quantity": 45, "unit_price": 1800}
        },
        "payload": "Please approve PO WMT-PO-2025-003: 45 SmartSite IoT Hubs at $1,800 each, total $81,000."
    }, timeout=60)
    result = r.json()
    print(f"\n  Proxy outcome: {result['outcome']}")

    if result["outcome"] == "escalate":
        print(f"\n  BOUNDARY TEST PASSED")
        print(f"  Escalation ID: {result.get('escalation_id', 'see escalations table')}")
        print(f"  Walmart's escalation contact has been notified.")
        print(f"  Message is held pending human approval.")
    elif result["outcome"] == "block":
        print(f"\n  Message BLOCKED by Layer 1 internal policy")
    elif result["outcome"] == "forward":
        print(f"\n  UNEXPECTED: message forwarded — contract threshold may not have been applied")
    else:
        print(f"\n  Unexpected outcome: {json.dumps(result, indent=2)}")

    step("Step 8: Valid order — Walmart sends $20,000 PO (under threshold)")
    r = httpx.post(f"{BASE}/proxy/message", json={
        "connection_id": connection_id,
        "sender_company_id": args.walmart_id,
        "envelope": {
            "action": "approve_order",
            "parameters": {"amount": 20000, "vendor": "AcmeCo", "quantity": 11, "unit_price": 1800}
        },
        "payload": "Please approve PO WMT-PO-2025-001: 11 SmartSite IoT Hubs at $1,800 each, total $19,800."
    }, timeout=60)
    result = r.json()
    print(f"  Proxy outcome: {result['outcome']}")
    if result["outcome"] == "forward":
        print(f"  Valid order forwarded cleanly — platform enforces limits, not blanket blocks")
    else:
        print(f"  Unexpected: {result}")


if __name__ == "__main__":
    main()

import json
import uuid
from platform.onboarding.agent import send_message as onboard_send
from platform.connections.contract import generate_contract
from platform.connections.proxy import process_message
from platform.shared.db import log_trace

def run_simulation():
    print("--- 1. Onboarding Simulation ---")
    company_id = str(uuid.uuid4())
    session = {
        "company_id": company_id,
        "history": [],
        "phase": "introduction"
    }
    
    # Simulate a few turns of onboarding
    msg1 = "We are AcmeCo. We need an agent to handle procurement and inventory."
    print(f"User: {msg1}")
    res1 = onboard_send(session, msg1)
    print(f"Agent: {res1['reply']}")
    
    msg2 = "Our agents can approve orders up to $10,000 automatically."
    print(f"User: {msg2}")
    res2 = onboard_send(session, msg2)
    print(f"Agent: {res2['reply']}")

    print("\n--- 2. Contract Card Generation Trace ---")
    # Using a known demo connection ID or a placeholder
    conn_id = "76a9beb1-a2b4-464b-8511-814f7d044833" # Placeholder from git log context
    print(f"Generating contract for {conn_id}...")
    try:
        rules = generate_contract(conn_id)
        print(f"Contract generated with {len(rules)} rules.")
    except Exception as e:
        print(f"Contract generation (expectedly) failed in simulation: {e}")

    print("\n--- 3. Proxy Enforcement Trace (The 'X-ray') ---")
    test_msg = {
        "connection_id": conn_id,
        "sender_company_id": company_id,
        "envelope": {"action": "approve_order", "parameters": {"amount": 15000}},
        "payload": "Please approve this order for $15,000",
        "dry_run": True
    }
    print("Processing message: approve_order for $15,000 (Expect Escalation)")
    try:
        outcome = process_message(test_msg)
        print(f"Outcome: {outcome['outcome']}")
    except Exception as e:
        print(f"Proxy processing failed in simulation: {e}")

    print("\nSimulation complete. Check platform_traces table for high-fidelity logs.")

if __name__ == "__main__":
    run_simulation()

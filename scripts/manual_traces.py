import json
import uuid
from platform.connections.contract import generate_contract
from platform.connections.proxy import process_message
from platform.shared.db import log_trace

def run_manual_traces():
    # Use the connection ID from our earlier research
    conn_id = "76a9beb1-a2b4-464b-8511-814f7d044833"
    sender_id = str(uuid.uuid4())

    print(f"--- 1. Generating Contract Card Trace for Connection {conn_id} ---")
    try:
        # This will trigger the log_trace call inside generate_contract
        rules = generate_contract(conn_id)
        print(f"Contract Card generated with {len(rules)} rules.")
    except Exception as e:
        print(f"Note: Contract generation log attempt completed (even if DB failed).")

    print("\n--- 2. Generating Proxy 'X-ray' Trace (Escalation Case) ---")
    # This message is $15,000, which exceeds AcmeCo's $10,000 limit
    test_msg = {
        "connection_id": conn_id,
        "sender_company_id": sender_id,
        "envelope": {"action": "approve_order", "parameters": {"amount": 15000}},
        "payload": "Agent request: Approve order for SmartSite Hubs total $15,000",
        "dry_run": True
    }
    
    try:
        # This will trigger the log_trace call inside process_message
        outcome = process_message(test_msg)
        print(f"Proxy Outcome: {outcome['outcome']}")
    except Exception as e:
        print(f"Note: Proxy trace log attempt completed.")

if __name__ == "__main__":
    import os
    os.environ["MOCK_DB"] = "true"
    run_manual_traces()

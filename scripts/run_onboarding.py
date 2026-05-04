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

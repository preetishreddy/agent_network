import sqlite3
import json

def read_traces():
    conn = sqlite3.connect('agent_network_local.db')
    conn.row_factory = sqlite3.Row
    rows = conn.execute('SELECT event_type, payload FROM platform_traces WHERE event_type IN ("onboarding_turn", "negotiation_turn") ORDER BY created_at DESC LIMIT 15').fetchall()
    conn.close()
    
    for r in reversed(rows):
        payload = json.loads(r['payload'])
        resp = payload['ai_response']
        print(f"[{r['event_type'].upper()}]")
        print(f"User: {payload['user_message']}")
        print(f"AI Response: {resp['reply']}")
        if r['event_type'] == "negotiation_turn":
            print(f"Full JSON: {json.dumps(resp, indent=2)}")
        elif resp.get('suggested_responses'):
            print(f"Suggested Responses: {resp['suggested_responses']}")
        
        if resp.get('suggested_options'):
            print(f"Suggested Options: {resp['suggested_options']}")
        if resp.get('suggested_capabilities'):
            print(f"Suggested Caps: {[c['name'] for c in resp['suggested_capabilities']]}")
        print("-" * 20)

if __name__ == "__main__":
    read_traces()

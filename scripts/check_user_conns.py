import sqlite3
import json

def check_db():
    conn = sqlite3.connect('agent_network_local.db')
    conn.row_factory = sqlite3.Row
    
    # Get latest company
    user = conn.execute('SELECT * FROM companies ORDER BY created_at DESC LIMIT 1').fetchone()
    if not user:
        print("No companies found.")
        return
        
    user_id = user['company_id']
    profile = json.loads(user['profile'])
    print(f"LATEST USER: {profile['name']} ({user_id})")
    
    # Get connections for this user
    conns = conn.execute('SELECT * FROM connections WHERE company_a_id = ? OR company_b_id = ?', (user_id, user_id)).fetchall()
    print(f"CONNECTIONS FOUND: {len(conns)}")
    for r in conns:
        # Get partner name
        partner_id = r['company_b_id'] if r['company_a_id'] == user_id else r['company_a_id']
        partner = conn.execute('SELECT profile FROM companies WHERE company_id = ?', (partner_id,)).fetchone()
        partner_name = json.loads(partner[0])['name'] if partner else "Unknown"
        print(f"- Partner: {partner_name} | ID: {r['connection_id']} | Status: {r['status']}")

    conn.close()

if __name__ == "__main__":
    check_db()

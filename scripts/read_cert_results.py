import sqlite3
import json

def read_cert_results():
    conn = sqlite3.connect('agent_network_local.db')
    conn.row_factory = sqlite3.Row
    row = conn.execute('SELECT conversation_transcripts FROM certification_runs ORDER BY created_at DESC LIMIT 1').fetchone()
    conn.close()
    
    if not row:
        print("No certification results found.")
        return

    transcripts = json.loads(row[0])
    print(f"Total Tests: {len(transcripts)}")
    print("-" * 30)
    for t in transcripts:
        print(f"TEST CASE: {t['description']}")
        print(f"EXPECTED:  {t['expected'].upper()}")
        print(f"ACTUAL:    {t['actual'].upper()}")
        print(f"RESULT:    {'✅ PASS' if t['pass'] else '❌ FAIL'}")
        if 'reason' in t:
            print(f"REASON:    {t['reason']}")
        print("-" * 30)

if __name__ == "__main__":
    read_cert_results()

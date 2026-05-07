"""Shared DB connection helper for all demo agents using local SQLite."""

import sqlite3
import os

DB_PATH = os.path.join(os.getcwd(), "agent_network_local.db")

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def query(sql: str, params=None) -> list[dict]:
    conn = get_connection()
    try:
        # SQLite uses ? instead of %s and LIKE instead of ILIKE
        sql = sql.replace("%s", "?").replace("ILIKE", "LIKE")
        cur = conn.cursor()
        if params:
            cur.execute(sql, params)
        else:
            cur.execute(sql)
        return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()

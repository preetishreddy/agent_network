"""
Connects to Cloud SQL via direct IP and runs a migration file.
Usage: python db/run_migration.py db/migrations/001_initial_schema.sql
"""

import sys
import os
import psycopg2

HOST     = "104.198.138.58"
DB_USER  = "postgres"
DB_NAME  = "agent_network"


def run_migration(sql_path: str):
    with open(sql_path, "r") as f:
        sql = f.read()

    conn = psycopg2.connect(
        host=HOST,
        user=DB_USER,
        password=os.environ["DB_PASSWORD"],
        dbname=DB_NAME,
        sslmode="require",
    )
    try:
        with conn.cursor() as cur:
            cur.execute(sql)
        conn.commit()
        print(f"Migration applied: {sql_path}")
    except Exception as e:
        conn.rollback()
        print(f"Migration failed: {e}")
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python db/run_migration.py <path_to_sql_file>")
        sys.exit(1)
    run_migration(sys.argv[1])

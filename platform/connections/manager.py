import json
import os
import psycopg2

_CONN = {
    "host": "104.198.138.58",
    "user": "postgres",
    "password": os.environ.get("DB_PASSWORD", ""),
    "dbname": "agent_network",
    "sslmode": "require"
}


def _db_execute(sql: str, params: tuple = (), fetch: bool = False):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if fetch:
                return cur.fetchone()


def _db_fetchone(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def _db_fetchall(sql: str, params: tuple = ()):
    with psycopg2.connect(**_CONN) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchall()


def create_connection(requesting_company_id: str, target_company_id: str) -> str:
    sql = """
        INSERT INTO connections
            (company_a_id, company_b_id, status, data_retention_mode, agreed_scope, autonomy_config)
        VALUES (%s, %s, %s, %s, %s, %s)
        RETURNING connection_id
    """
    params = (
        requesting_company_id,
        target_company_id,
        "pending",
        "full_logging",
        json.dumps({}),
        json.dumps({})
    )
    row = _db_execute(sql, params, fetch=True)
    return str(row[0])


def accept_connection(connection_id: str) -> None:
    sql = "UPDATE connections SET status = %s, updated_at = NOW() WHERE connection_id = %s"
    _db_execute(sql, ("negotiating", connection_id))


def get_connection(connection_id: str) -> dict:
    sql = "SELECT connection_id, company_a_id, company_b_id, status, agreed_scope FROM connections WHERE connection_id = %s"
    row = _db_fetchone(sql, (connection_id,))
    if not row:
        raise ValueError(f"Connection {connection_id} not found")
    return {
        "connection_id": str(row[0]),
        "company_a_id": str(row[1]),
        "company_b_id": str(row[2]),
        "status": row[3],
        "agreed_scope": row[4] or {}
    }


def activate_connection(connection_id: str) -> None:
    sql = "UPDATE connections SET status = %s, updated_at = NOW() WHERE connection_id = %s"
    _db_execute(sql, ("active", connection_id))

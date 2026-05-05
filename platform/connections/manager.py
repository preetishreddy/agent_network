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


def get_conflicts(connection_id: str) -> list[dict]:
    sql = """
        SELECT
            c.connection_id, c.company_a_id, c.company_b_id, c.status, c.agreed_scope,
            ca.negotiating_positions, cb.negotiating_positions
        FROM connections c
        JOIN companies ca ON c.company_a_id = ca.company_id
        JOIN companies cb ON c.company_b_id = cb.company_id
        WHERE c.connection_id = %s
    """
    rows = _db_fetchall(sql, (connection_id,))
    if not rows:
        raise ValueError(f"Connection {connection_id} not found")

    row = rows[0]
    agreed_scope = row[4] or {}
    pos_a = row[5] or {}
    pos_b = row[6] or {}

    # Parse JSON strings if needed
    if isinstance(agreed_scope, str):
        agreed_scope = json.loads(agreed_scope)
    if isinstance(pos_a, str):
        pos_a = json.loads(pos_a)
    if isinstance(pos_b, str):
        pos_b = json.loads(pos_b)

    resolved = agreed_scope.get("resolved_positions", {})
    conflicts = []

    all_capabilities = set(pos_a.keys()) | set(pos_b.keys())
    for cap in all_capabilities:
        if cap in resolved:
            continue
        a = pos_a.get(cap, {})
        b = pos_b.get(cap, {})
        if a != b:
            conflicts.append({
                "capability": cap,
                "company_a_position": a,
                "company_b_position": b
            })

    return conflicts


def resolve_conflict(connection_id: str, capability: str, field: str, agreed_value: str) -> None:
    row = _db_fetchone(
        "SELECT agreed_scope FROM connections WHERE connection_id = %s",
        (connection_id,)
    )
    agreed_scope = row[0] if row[0] else {}

    # Parse JSON string if needed
    if isinstance(agreed_scope, str):
        agreed_scope = json.loads(agreed_scope)

    resolved = agreed_scope.get("resolved_positions", {})

    if capability not in resolved:
        resolved[capability] = {}
    resolved[capability][field] = agreed_value
    agreed_scope["resolved_positions"] = resolved

    remaining = get_conflicts(connection_id)
    new_status = "contracting" if len(remaining) == 0 else "negotiating"

    _db_execute(
        "UPDATE connections SET agreed_scope = %s, status = %s, updated_at = NOW() WHERE connection_id = %s",
        (json.dumps(agreed_scope), new_status, connection_id)
    )

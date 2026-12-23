"""Helpers used by the clean_cricket_database DAG (kept out of the DAG file so they can be unit tested)."""
import os

# EF Core's migration bookkeeping: emptying it makes the migrator think nothing was ever applied.
DEFAULT_EXCLUDED_TABLES = ["__EFMigrationsHistory"]


def connect():
    """Connects to the CricketService Postgres container that runs on your machine.

    Credentials come from the repo-root .env (loaded into the container by docker-compose.yml),
    host and port from CRICKET_DB_HOST / CRICKET_DB_PORT.
    """
    import psycopg2

    return psycopg2.connect(
        host=os.environ.get("CRICKET_DB_HOST", "host.docker.internal"),
        port=int(os.environ.get("CRICKET_DB_PORT", "5440")),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        connect_timeout=10,
    )


def filter_tables(rows, excluded):
    """rows: [(schema, table), ...] -> [{"schema":..., "table":...}] without excluded tables.

    An exclusion matches either the bare table name or "schema.table", ignoring case.
    """
    excluded_names = {name.strip().lower() for name in excluded if name and name.strip()}
    tables = []
    for schema, table in rows:
        if table.lower() in excluded_names or f"{schema}.{table}".lower() in excluded_names:
            continue
        tables.append({"schema": schema, "table": table})
    return tables


def list_tables(conn, schemas, excluded):
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT table_schema, table_name
            FROM information_schema.tables
            WHERE table_type = 'BASE TABLE' AND table_schema = ANY(%s)
            ORDER BY table_schema, table_name
            """,
            (list(schemas),),
        )
        rows = cur.fetchall()
    return filter_tables(rows, excluded)


def count_rows(conn, schema, table):
    from psycopg2 import sql

    with conn.cursor() as cur:
        cur.execute(sql.SQL("SELECT COUNT(*) FROM {}.{}").format(sql.Identifier(schema), sql.Identifier(table)))
        return cur.fetchone()[0]


def truncate_table(conn, schema, table):
    """Empties one table. CASCADE is needed because Postgres refuses to truncate a table other tables
    point to; it also empties those dependent tables (they are on the list to be cleaned anyway)."""
    from psycopg2 import sql

    with conn.cursor() as cur:
        cur.execute(
            sql.SQL("TRUNCATE TABLE {}.{} RESTART IDENTITY CASCADE").format(sql.Identifier(schema), sql.Identifier(table))
        )
    conn.commit()

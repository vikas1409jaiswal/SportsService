"""Empties every table of the CricketService Postgres database, one table at a time.

DESTRUCTIVE. Safe by default: a normal run is a DRY RUN that only lists the tables and counts their rows.
To really clean: Trigger DAG w/ config (play button menu) and untick `dry_run`.

Flow: find_tables -> clean_table (one mapped task per table, run one after another) -> verify
"""
from datetime import datetime

from airflow.decorators import dag, task
from airflow.models.param import Param

from cricket_db import cleanup


@dag(
    dag_id="clean_cricket_database",
    description="Finds all tables in the CricketService database and empties them one by one (dry run by default).",
    schedule=None,  # manual only - never schedule a destructive DAG
    start_date=datetime(2024, 1, 1),
    catchup=False,
    max_active_runs=1,
    params={
        "dry_run": Param(True, type="boolean", description="Only list tables and row counts. Untick to really delete data."),
        "schemas": Param(["public"], type="array", description="Schemas whose tables are cleaned."),
        "exclude_tables": Param(
            cleanup.DEFAULT_EXCLUDED_TABLES,
            type="array",
            description="Tables to keep. Keep __EFMigrationsHistory or the migrator will re-apply every migration.",
        ),
    },
    tags=["cricket-db", "destructive"],
)
def clean_cricket_database():
    @task
    def find_tables(params=None) -> list:
        conn = cleanup.connect()
        try:
            tables = cleanup.list_tables(conn, params["schemas"], params["exclude_tables"])
        finally:
            conn.close()
        print(f"Found {len(tables)} tables to clean: " + ", ".join(f"{t['schema']}.{t['table']}" for t in tables))
        if not tables:
            raise ValueError("No tables found - check the schemas / exclude_tables parameters and the database name.")
        return tables

    @task(max_active_tis_per_dag=1)  # strictly one table at a time
    def clean_table(table: dict, params=None) -> dict:
        schema, name = table["schema"], table["table"]
        full_name = f"{schema}.{name}"
        conn = cleanup.connect()
        try:
            before = cleanup.count_rows(conn, schema, name)
            if params["dry_run"]:
                print(f"[DRY RUN] would empty {full_name} ({before} rows)")
                return {"table": full_name, "rows_before": before, "cleaned": False}

            cleanup.truncate_table(conn, schema, name)
            after = cleanup.count_rows(conn, schema, name)
            print(f"Emptied {full_name}: {before} -> {after} rows")
            return {"table": full_name, "rows_before": before, "cleaned": True, "rows_after": after}
        finally:
            conn.close()

    @task
    def verify(results: list, params=None) -> None:
        results = list(results)
        if params["dry_run"]:
            total = sum(r["rows_before"] for r in results)
            print(f"[DRY RUN] {len(results)} tables, {total} rows in total. Nothing was deleted.")
            return

        not_empty = [r["table"] for r in results if r.get("rows_after")]
        print(f"Cleaned {len(results)} tables.")
        if not_empty:
            raise RuntimeError(f"These tables are still not empty: {', '.join(not_empty)}")

    tables = find_tables()
    results = clean_table.expand(table=tables)
    verify(results)


clean_cricket_database()

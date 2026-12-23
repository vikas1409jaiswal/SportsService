"""Helpers used by the seed_cricket_matches DAG (kept out of the DAG file so they can be unit tested).

The seeder is a .NET project and the Airflow image has no .NET, so every task starts a short-lived
`dotnet/sdk` container (a sibling container, through the Docker socket) that runs CricketService.Seeder.
"""
import os

SDK_IMAGE = "mcr.microsoft.com/dotnet/sdk:8.0"

# Where the repo is on the *host* (Docker needs the host path to bind mount it). Set in docker-compose.yml.
REPO_HOST_PATH_ENV = "CRICKET_REPO_HOST_PATH"
REPO_MOUNT = "/repo"  # read-only mount inside the sdk container

# The data files live in CricketService.Data/StaticData/Data_BackUp/<folder>/<prefix>_start_X_end_Y.json
STATIC_DATA_MOUNT = "/staticdata"  # CricketService.Data/StaticData, mounted read-only (45,000 files: far too slow to copy)
DATA_ROOT = STATIC_DATA_MOUNT + "/Data_BackUp"
FORMATS = {
    "ODI": {"folder": "ODIMatches", "prefix": "ODI", "feature": "ODIMatches", "paths": "ODIMatchesData", "count": 5},
    "T20I": {"folder": "T20IMatches", "prefix": "T20I", "feature": "T20IMatches", "paths": "T20IMatchesData", "count": 4},
}

# Copy the repo first: restoring / building on the bind mount would overwrite the Windows obj/ and bin/ folders.
RUN_SCRIPT = (
    "set -e; mkdir /src; "
    f"tar -C {REPO_MOUNT} --exclude=./.git --exclude=node_modules --exclude=bin --exclude=obj "
    "--exclude=./CricketService.Data/StaticData --exclude=CricketService.Airflow --exclude=CricketService.UI --exclude=CricketService.UI.V2 -cf - . | tar -C /src -xf -; "
    "cd /src && dotnet run --project CricketService.Seeder -c Release"
)


def data_file_names(fmt, count=None):
    """Names of the data files of a format in order, e.g. ODI_start_1_end_1000.json, ODI_start_1001_end_2000.json ..."""
    spec = FORMATS[fmt]
    count = spec["count"] if count is None else count
    return [f"{spec['prefix']}_start_{i * 1000 + 1}_end_{(i + 1) * 1000}.json" for i in range(count)]


def seeder_environment(fmt, connection_string, container_data_root=DATA_ROOT):
    """Environment variables that make the seeder write only `fmt` matches to the database.

    appsettings.json holds Windows paths and the feature switches; env vars (double underscore = nesting) win over it.
    """
    spec = FORMATS[fmt]
    env = {
        "PostgresServer__ConnectionString": connection_string,
        "CRICKET_STATIC_DATA_ROOT": STATIC_DATA_MOUNT,
        "SeedDataFeatureOptions__WriteDB": "true",
        "SeedDataFeatureOptions__WriteFiles": "false",
        "SeedDataFeatureOptions__WritePdfs": "false",
        "SeedDataFeatureOptions__CricketTeams": "false",
        "SeedDataFeatureOptions__CricketPlayers": "false",
        "SeedDataFeatureOptions__TestMatches": "false",
        "SeedDataFeatureOptions__T20DMatches": "false",
    }
    for other in FORMATS.values():
        env[f"SeedDataFeatureOptions__{other['feature']}"] = "true" if other is spec else "false"
    # Array items are replaced by index, so every index of appsettings.json's array must be overridden.
    for index, name in enumerate(data_file_names(fmt)):
        env[f"StaticDataJsonFilesPath__{spec['paths']}__{index}"] = f"{container_data_root}/{spec['folder']}/{name}"
    return env


def connection_string():
    """The database seen from a sibling container: the Postgres container is published on the host."""
    return (
        f"Host={os.environ.get('CRICKET_DB_HOST', 'host.docker.internal')};"
        f"Port={os.environ.get('CRICKET_DB_PORT', '5440')};"
        f"Username={os.environ['POSTGRES_USER']};Password={os.environ['POSTGRES_PASSWORD']};"
        f"Database={os.environ['POSTGRES_DB']}"
    )


def row_counts(conn, schemas=("public",)):
    """{ "schema.table": exact row count } for every table except the EF migrations history."""
    from cricket_db import cleanup

    tables = cleanup.list_tables(conn, list(schemas), cleanup.DEFAULT_EXCLUDED_TABLES)
    return {f"{t['schema']}.{t['table']}": cleanup.count_rows(conn, t["schema"], t["table"]) for t in tables}


def describe_change(before, after):
    """Log lines for the tables whose row count changed, plus the total; [] when nothing changed."""
    lines = [f"  {name}: {after[name]} rows (+{after[name] - before.get(name, 0)})" for name in after if after[name] != before.get(name, 0)]
    if not lines:
        return []
    inserted = sum(after.values()) - sum(before.values())
    return lines + [f"  total: {sum(after.values())} rows in the database (+{inserted} since the last check)"]


def monitor_rows(stop, interval=10, log=print):
    """Runs until the `stop` threading.Event is set: every `interval` seconds logs which tables got new rows."""
    from cricket_db import cleanup

    conn = None
    try:
        conn = cleanup.connect()
        conn.autocommit = True
        before = row_counts(conn)
        log(f"[row monitor] start: {sum(before.values())} rows in {len(before)} tables")
        while not stop.wait(interval):
            after = row_counts(conn)
            lines = describe_change(before, after)
            if lines:
                log("[row monitor] rows inserted:\n" + "\n".join(lines))
            before = after
        after = row_counts(conn)
        log(f"[row monitor] end: {sum(after.values())} rows ({sum(after.values()) - sum(before.values())} since the last check)")
    except Exception as exc:  # monitoring must never fail the seeding
        log(f"[row monitor] stopped: {exc}")
    finally:
        if conn is not None:
            conn.close()

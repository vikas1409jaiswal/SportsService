# CricketService.Airflow

Local Apache Airflow for your own DAGs, running in Docker.

| | |
|---|---|
| UI | http://localhost:8080 |
| Login | `admin` / `admin` (local development only) |
| DAGs folder | [dags/](dags) - any `.py` file you drop here shows up in the UI within ~10 seconds |

## Run it

- From the desktop launcher: **Airflow** card -> Start, then Open.
- From a terminal: `start-airflow.bat` in the repo root, or `docker-compose up -d` in this folder.
- Stop: the card's Stop button, or `docker-compose down` in this folder (add `-v` to wipe run history).

The first start downloads the Airflow image (~1 GB) and takes a minute or two.

## Writing a DAG

1. Add a new `.py` file to `dags/` (use [dags/clean_cricket_database.py](dags/clean_cricket_database.py) as a reference).
2. Give it a unique `dag_id`.
3. Wait a few seconds, refresh the UI, and trigger it with the play button.

Import errors show as a red banner at the top of the UI, or run:
`docker-compose exec airflow airflow dags list-import-errors`

## Talking to the CricketService API

DAGs run inside the container, so `localhost` is the container itself. Use `http://host.docker.internal:5001`
(available as the `CRICKET_API_URL` environment variable) to reach the API running on your machine.

## clean_cricket_database (destructive)

[dags/clean_cricket_database.py](dags/clean_cricket_database.py) finds every table in the CricketService Postgres container
and empties them one at a time (`TRUNCATE ... RESTART IDENTITY CASCADE`), then verifies they are empty.

- **Dry run by default.** The play button runs a dry run: it lists the tables and row counts and deletes nothing.
  To really delete: play button -> *Trigger DAG w/ config* -> untick `dry_run`.
- `__EFMigrationsHistory` is kept (parameter `exclude_tables`), otherwise the migrator would re-apply every migration.
- Parameters: `schemas` (default `public`), `exclude_tables`, `dry_run`.
- Connection: host `host.docker.internal`, port 5440, and user / password / database from the repo-root `.env`
  (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, loaded through `env_file` in the compose file).
  The cricket database container must be running (`start-api.bat` starts it).
- CASCADE means emptying a table also empties tables that reference it - they are all on the list anyway.

## Tests

```
docker-compose exec -e PYTHONPATH=/opt/airflow/dags airflow python -m unittest discover -s /opt/airflow/tests -v
```

(In Git Bash prefix the command with `MSYS_NO_PATHCONV=1`.) They check the table filtering, SQL quoting and that all DAGs import.

## Notes

- Metadata is in SQLite (a Docker volume) with the SequentialExecutor: tasks run one at a time. That is fine for development.
- Only the Python packages in the Airflow image are available. To add more, build a small image `FROM apache/airflow:2.10.5-python3.11` with `pip install ...` and point the compose file at it.
- This compose project is separate from the repo-root `docker-compose.yml`, so stopping one never stops the other.

## seed_cricket_matches

[dags/seed_cricket_matches.py](dags/seed_cricket_matches.py) seeds ODI and then T20I matches with the existing `CricketService.Seeder`
project. Tasks: `seed_odi_matches` -> `seed_t20i_matches`.

- The Airflow image has no .NET, so each task starts a throw-away `mcr.microsoft.com/dotnet/sdk:8.0` container through the
  host's Docker (socket mounted in the compose file), copies the repo into it (your `bin`/`obj` are never touched) and runs the seeder.
  The first run downloads the SDK image and restores packages, so it is slow.
- The seeder is configured with environment variables (only the task's format on, writes to the DB only, no PDFs); the data
  files are the ones in `CricketService.Data/StaticData/Data_BackUp`. The repo's host path comes from `CRICKET_REPO_HOST_PATH`
  (defaults to `D:/MyYoutubeRepos/repo/CricketService`; set it before `docker-compose up` if your clone lives elsewhere).
- While a task runs it logs the rows inserted so far every 10 seconds (`[row monitor]` lines: per table and total), next to the seeder's own "N ODI matches seeded" lines.
- The database must be migrated first (CricketService.Migrator). Seeding twice duplicates matches: run `clean_cricket_database` before re-seeding.

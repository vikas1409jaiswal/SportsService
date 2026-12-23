"""Seeds the CricketService database with international matches, using the existing CricketService.Seeder project.

Flow: seed_odi_matches -> seed_t20i_matches   (one after another: both write to the same tables)

Each task runs the seeder in a throw-away `dotnet/sdk` container with only that format switched on.
The database must already be migrated (CricketService.Migrator; `clean_cricket_database` keeps the migration history,
so a clean + seed does not need the migrator again). Seeding twice adds the matches twice - clean first.
"""
import os
import threading
from datetime import datetime, timedelta

from airflow.decorators import dag
from airflow.providers.docker.operators.docker import DockerOperator
from docker.types import Mount

from cricket_db import seeding


class SeedOperator(DockerOperator):
    """DockerOperator that also logs, every few seconds, how many rows the seeder has inserted so far."""

    def execute(self, context):
        stop = threading.Event()
        monitor = threading.Thread(target=seeding.monitor_rows, args=(stop, 10, self.log.info), daemon=True)
        monitor.start()
        try:
            return super().execute(context)
        finally:
            stop.set()
            monitor.join(timeout=30)


def seed_task(fmt: str) -> DockerOperator:
    repo = os.environ[seeding.REPO_HOST_PATH_ENV]
    return SeedOperator(
        task_id=f"seed_{fmt.lower()}_matches",
        image=seeding.SDK_IMAGE,
        command=["bash", "-c", seeding.RUN_SCRIPT],
        environment=seeding.seeder_environment(fmt, seeding.connection_string()),
        mounts=[
            Mount(source=repo, target=seeding.REPO_MOUNT, type="bind", read_only=True),
            Mount(source=f"{repo}/CricketService.Data/StaticData", target=seeding.STATIC_DATA_MOUNT, type="bind", read_only=True),
            Mount(source="cricket-nuget-cache", target="/root/.nuget/packages", type="volume"),  # packages are restored once, not every run
        ],
        extra_hosts={"host.docker.internal": "host-gateway"},
        docker_url="unix://var/run/docker.sock",
        auto_remove="success",
        mount_tmp_dir=False,
        tty=True,
        retries=0,
        execution_timeout=timedelta(hours=2),
    )


@dag(
    dag_id="seed_cricket_matches",
    description="Seeds ODI and T20I matches into the CricketService database with CricketService.Seeder.",
    schedule=None,
    start_date=datetime(2024, 1, 1),
    catchup=False,
    max_active_runs=1,
    tags=["cricket-db", "seed"],
)
def seed_cricket_matches():
    seed_task("ODI") >> seed_task("T20I")


seed_cricket_matches()

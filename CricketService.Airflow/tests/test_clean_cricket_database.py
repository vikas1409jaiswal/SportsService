"""Run inside the container:
  docker-compose exec -e PYTHONPATH=/opt/airflow/dags airflow python -m unittest discover -s /opt/airflow/tests -v"""
import unittest
from unittest import mock

from cricket_db import cleanup


class FilterTablesTests(unittest.TestCase):
    ROWS = [("public", "Matches"), ("public", "Teams"), ("public", "__EFMigrationsHistory"), ("other", "Teams")]

    def test_keeps_everything_when_nothing_is_excluded(self):
        self.assertEqual(len(cleanup.filter_tables(self.ROWS, [])), 4)

    def test_default_exclusion_protects_the_ef_migrations_table(self):
        names = [t["table"] for t in cleanup.filter_tables(self.ROWS, cleanup.DEFAULT_EXCLUDED_TABLES)]
        self.assertNotIn("__EFMigrationsHistory", names)
        self.assertEqual(names, ["Matches", "Teams", "Teams"])

    def test_exclusion_by_bare_name_is_case_insensitive_and_hits_every_schema(self):
        tables = cleanup.filter_tables(self.ROWS, ["teams"])
        self.assertEqual([(t["schema"], t["table"]) for t in tables], [("public", "Matches"), ("public", "__EFMigrationsHistory")])

    def test_exclusion_by_qualified_name_only_hits_that_schema(self):
        tables = cleanup.filter_tables(self.ROWS, ["other.Teams"])
        self.assertIn({"schema": "public", "table": "Teams"}, tables)
        self.assertNotIn({"schema": "other", "table": "Teams"}, tables)

    def test_blank_exclusions_are_ignored(self):
        self.assertEqual(len(cleanup.filter_tables(self.ROWS, ["", "  ", None])), 4)


class SqlSafetyTests(unittest.TestCase):
    def test_truncate_passes_table_names_as_quoted_identifiers_not_as_text(self):
        from psycopg2 import sql

        cursor = mock.MagicMock()
        cursor.__enter__.return_value = cursor
        conn = mock.MagicMock()
        conn.cursor.return_value = cursor

        cleanup.truncate_table(conn, "public", 'x"; DROP TABLE y; --')

        statement = cursor.execute.call_args[0][0]
        self.assertIsInstance(statement, sql.Composed)
        identifiers = [part.strings for part in statement.seq if isinstance(part, sql.Identifier)]
        self.assertEqual(identifiers, [("public",), ('x"; DROP TABLE y; --',)])
        conn.commit.assert_called_once()


class DagDefinitionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from airflow.models import DagBag

        cls.bag = DagBag(dag_folder="/opt/airflow/dags", include_examples=False)

    def test_all_dags_import_without_errors(self):
        self.assertEqual(self.bag.import_errors, {})

    def test_cleanup_dag_is_manual_only_and_dry_run_by_default(self):
        dag = self.bag.get_dag("clean_cricket_database")
        self.assertIsNone(dag.schedule_interval)
        self.assertIs(dag.params["dry_run"], True)
        self.assertIn("__EFMigrationsHistory", dag.params["exclude_tables"])

    def test_cleanup_dag_task_order(self):
        dag = self.bag.get_dag("clean_cricket_database")
        self.assertEqual(set(dag.task_ids), {"find_tables", "clean_table", "verify"})
        self.assertEqual(dag.get_task("clean_table").upstream_task_ids, {"find_tables"})
        self.assertEqual(dag.get_task("verify").upstream_task_ids, {"clean_table"})
        self.assertEqual(dag.get_task("clean_table").max_active_tis_per_dag, 1)


if __name__ == "__main__":
    unittest.main()

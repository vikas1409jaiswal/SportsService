"""Run inside the container:
  docker-compose exec -e PYTHONPATH=/opt/airflow/dags airflow python -m unittest discover -s /opt/airflow/tests -v"""
import unittest

from cricket_db import seeding


class SeederEnvironmentTests(unittest.TestCase):
    def test_odi_switches_only_odi_on(self):
        env = seeding.seeder_environment("ODI", "conn")
        self.assertEqual(env["SeedDataFeatureOptions__ODIMatches"], "true")
        self.assertEqual(env["SeedDataFeatureOptions__T20IMatches"], "false")
        self.assertEqual(env["SeedDataFeatureOptions__WriteDB"], "true")
        self.assertEqual(env["SeedDataFeatureOptions__WritePdfs"], "false")

    def test_t20i_overrides_every_path_index(self):
        env = seeding.seeder_environment("T20I", "conn")
        paths = [v for k, v in env.items() if k.startswith("StaticDataJsonFilesPath__T20IMatchesData__")]
        self.assertEqual(len(paths), 4)
        self.assertTrue(paths[0].endswith("T20IMatches/T20I_start_1_end_1000.json"))
        self.assertTrue(paths[3].endswith("T20I_start_3001_end_4000.json"))

    def test_odi_file_names(self):
        names = seeding.data_file_names("ODI")
        self.assertEqual(len(names), 5)
        self.assertEqual(names[1], "ODI_start_1001_end_2000.json")






class RowMonitorTests(unittest.TestCase):
    def test_no_change_logs_nothing(self):
        self.assertEqual(seeding.describe_change({"public.A": 1}, {"public.A": 1}), [])

    def test_reports_changed_tables_and_total(self):
        lines = seeding.describe_change({"public.A": 1, "public.B": 5}, {"public.A": 4, "public.B": 5, "public.C": 2})
        self.assertEqual(lines[0], "  public.A: 4 rows (+3)")
        self.assertEqual(lines[1], "  public.C: 2 rows (+2)")
        self.assertIn("(+5 since the last check)", lines[-1])

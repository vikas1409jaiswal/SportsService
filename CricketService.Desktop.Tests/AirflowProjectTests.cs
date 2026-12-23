using System.Text.RegularExpressions;

namespace CricketService.Desktop.Tests
{
    /// <summary>Sanity checks on the CricketService.Airflow project the launcher starts (no Docker needed).</summary>
    public class AirflowProjectTests
    {
        private static string AirflowDir => Path.Combine(TestHelpers.RepoRoot, "CricketService.Airflow");

        [Fact]
        public void Compose_file_serves_the_ui_on_8080_and_mounts_the_dags_folder()
        {
            var compose = File.ReadAllText(Path.Combine(AirflowDir, "docker-compose.yml"));

            compose.Should().Contain("\"8080:8080\"");
            compose.Should().Contain("./dags:/opt/airflow/dags");
            compose.Should().Contain("host.docker.internal", "DAGs need a way to reach the API on the host");
        }

        [Fact]
        public void Compose_project_is_separate_from_the_repo_root_one()
        {
            var compose = File.ReadAllText(Path.Combine(AirflowDir, "docker-compose.yml"));

            compose.Should().MatchRegex(@"(?m)^name:\s*cricket-airflow\s*$");
            File.Exists(Path.Combine(TestHelpers.RepoRoot, "docker-compose.yml")).Should().BeTrue();
        }

        [Fact]
        public void Dags_folder_holds_dags_with_unique_ids()
        {
            var dagFiles = Directory.GetFiles(Path.Combine(AirflowDir, "dags"), "*.py");
            dagFiles.Should().NotBeEmpty();

            var ids = dagFiles
                .SelectMany(f => Regex.Matches(File.ReadAllText(f), "dag_id=\"([^\"]+)\"").Select(m => m.Groups[1].Value))
                .ToList();

            ids.Should().NotBeEmpty();
            ids.Should().OnlyHaveUniqueItems();
            ids.Should().Contain("clean_cricket_database");
        }

        [Fact]
        public void Start_script_targets_the_airflow_url_and_folder()
        {
            var script = File.ReadAllText(Path.Combine(TestHelpers.RepoRoot, "start-airflow.bat"));

            script.Should().Contain("http://localhost:8080");
            script.Should().Contain("CricketService.Airflow");
            script.Should().Contain("--silent");
        }
    }
}

using CricketService.Desktop.Services;

namespace CricketService.Desktop.Tests
{
    public class ServiceConfigurationTests
    {
        [Fact]
        public void Offers_all_frontend_api_and_airflow_in_that_order()
        {
            ServiceConfiguration.Services.Select(s => s.Key)
                .Should().Equal("all", "frontend", "api", "airflow");
        }

        [Fact]
        public void Every_service_has_a_batch_file_in_the_repo_root()
        {
            foreach (var service in ServiceConfiguration.Services)
            {
                File.Exists(Path.Combine(TestHelpers.RepoRoot, service.BatchFile))
                    .Should().BeTrue($"{service.BatchFile} must exist for the '{service.Key}' service");
            }
        }

        [Fact]
        public void Lookup_dictionaries_match_the_service_list()
        {
            ServiceConfiguration.ServiceBatchFiles.Keys.Should().BeEquivalentTo(ServiceConfiguration.Services.Select(s => s.Key));
            ServiceConfiguration.ServiceColors.Keys.Should().BeEquivalentTo(ServiceConfiguration.Services.Select(s => s.Key));
            ServiceConfiguration.ServiceBatchFiles["frontend"].Should().Be("start-frontend.bat");
        }

        [Fact]
        public void Services_open_the_expected_urls()
        {
            var urls = ServiceConfiguration.Services.ToDictionary(s => s.Key, s => s.OpenUrl);
            urls["api"].Should().Be("http://localhost:5001/swagger");
            urls["frontend"].Should().Be("http://localhost:44440");
            urls["all"].Should().Be("http://localhost:44440");
            urls["airflow"].Should().Be("http://localhost:8080");
        }

        [Fact]
        public void Stopping_all_also_stops_docker_and_resets_every_state()
        {
            var config = ServiceConfiguration.GetStopConfig("all");
            config.KillDocker.Should().BeTrue();
            config.StatesToUpdate.Should().BeEquivalentTo(new[] { "all", "frontend", "api" });
        }

        [Fact]
        public void Stopping_frontend_leaves_docker_and_the_api_alone()
        {
            var config = ServiceConfiguration.GetStopConfig("frontend");
            config.KillDocker.Should().BeFalse();
            config.ProcessesToKill.Should().NotContain("dotnet");
            config.StatesToUpdate.Should().Equal("frontend");
        }

        [Fact]
        public void Stopping_api_only_resets_the_api_state()
        {
            var config = ServiceConfiguration.GetStopConfig("api");
            config.KillDocker.Should().BeTrue();
            config.ProcessesToKill.Should().Equal("dotnet");
            config.StatesToUpdate.Should().Equal("api");
        }

        [Fact]
        public void Stopping_airflow_brings_down_only_its_own_compose_project()
        {
            var config = ServiceConfiguration.GetStopConfig("airflow");

            config.DockerComposeDirectory.Should().Be("CricketService.Airflow");
            config.KillDocker.Should().BeFalse("KillDocker runs compose down for the repo-root databases");
            config.ProcessesToKill.Should().BeEmpty();
            config.StatesToUpdate.Should().Equal("airflow");
        }

        [Fact]
        public void Only_airflow_uses_a_separate_compose_directory()
        {
            ServiceConfiguration.Services
                .Where(s => ServiceConfiguration.GetStopConfig(s.Key).DockerComposeDirectory != null)
                .Select(s => s.Key).Should().Equal("airflow");
        }

        [Fact]
        public void Services_with_a_port_are_the_ones_the_launcher_can_detect_on_startup()
        {
            ServiceConfiguration.Services.Where(s => s.Port.HasValue).ToDictionary(s => s.Key, s => s.Port)
                .Should().Equal(new Dictionary<string, int?> { ["frontend"] = 44440, ["api"] = 5001, ["airflow"] = 8080 });
        }

        [Fact]
        public void Unknown_service_is_rejected()
        {
            var act = () => ServiceConfiguration.GetStopConfig("database");
            act.Should().Throw<ArgumentException>().WithMessage("*database*");
        }

        [Fact]
        public void Nothing_conflicts_when_nothing_is_running()
        {
            var idle = new Dictionary<string, bool> { ["all"] = false, ["frontend"] = false, ["api"] = false };
            foreach (var key in idle.Keys)
            {
                ServiceConfiguration.FindConflict(key, idle).Should().BeNull();
            }
        }

        [Fact]
        public void Airflow_never_conflicts_with_anything()
        {
            var everythingElseRunning = new Dictionary<string, bool> { ["all"] = true, ["frontend"] = true, ["api"] = true, ["airflow"] = false };
            ServiceConfiguration.FindConflict("airflow", everythingElseRunning).Should().BeNull();
        }

        [Fact]
        public void Airflow_running_does_not_block_all_or_the_single_services()
        {
            var states = new Dictionary<string, bool> { ["all"] = false, ["frontend"] = false, ["api"] = false, ["airflow"] = true };
            foreach (var key in new[] { "all", "frontend", "api" })
            {
                ServiceConfiguration.FindConflict(key, states).Should().BeNull();
            }
        }

        [Fact]
        public void Frontend_and_api_can_run_together()
        {
            var states = new Dictionary<string, bool> { ["all"] = false, ["frontend"] = true, ["api"] = false };
            ServiceConfiguration.FindConflict("api", states).Should().BeNull();
        }

        [Theory]
        [InlineData("frontend")]
        [InlineData("api")]
        public void Starting_a_single_service_is_blocked_while_all_is_running(string service)
        {
            var states = new Dictionary<string, bool> { ["all"] = true, ["frontend"] = false, ["api"] = false };
            ServiceConfiguration.FindConflict(service, states).Should().Be("all");
        }

        [Theory]
        [InlineData("frontend")]
        [InlineData("api")]
        public void Starting_all_is_blocked_while_a_single_service_is_running(string running)
        {
            var states = new Dictionary<string, bool> { ["all"] = false, ["frontend"] = false, ["api"] = false };
            states[running] = true;
            ServiceConfiguration.FindConflict("all", states).Should().Be(running);
        }

        [Fact]
        public void Missing_state_entries_count_as_not_running()
        {
            ServiceConfiguration.FindConflict("all", new Dictionary<string, bool>()).Should().BeNull();
        }
    }
}

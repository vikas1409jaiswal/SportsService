using CricketService.Desktop.Services;

namespace CricketService.Desktop.Tests
{
    public sealed class ServiceManagerTests : IDisposable
    {
        private readonly string solutionDir = Path.Combine(Path.GetTempPath(), "cricket-svc-tests-" + Guid.NewGuid().ToString("N"));
        private readonly ServiceManager manager;

        public ServiceManagerTests()
        {
            Directory.CreateDirectory(solutionDir);
            manager = new ServiceManager(solutionDir);
        }

        public void Dispose()
        {
            manager.CleanupProcesses();

            // The stub batch file's cmd.exe may still hold the folder as its working directory for a moment.
            for (var attempt = 0; attempt < 10; attempt++)
            {
                try
                {
                    Directory.Delete(solutionDir, recursive: true);
                    return;
                }
                catch (IOException)
                {
                    Thread.Sleep(200);
                }
            }
            // Best effort only: a leftover empty temp folder must not fail the test.
        }

        [Fact]
        public void Everything_starts_out_stopped()
        {
            manager.ServiceStates.Keys.Should().BeEquivalentTo(new[] { "all", "frontend", "api", "airflow" });
            manager.ServiceStates.Values.Should().OnlyContain(running => !running);
        }

        [Fact]
        public void Starting_a_service_whose_batch_file_is_missing_fails_clearly_and_leaves_it_stopped()
        {
            var act = () => manager.StartService("api", showTerminals: false, uiVersion: "v2");

            act.Should().Throw<FileNotFoundException>().WithMessage("*start-api.bat*");
            manager.ServiceStates["api"].Should().BeFalse();
        }

        [Fact]
        public void Starting_an_unknown_service_is_rejected()
        {
            var act = () => manager.StartService("database", showTerminals: false);

            act.Should().Throw<KeyNotFoundException>();
        }

        [Theory]
        [InlineData("v2", false, "--v2 --silent")]
        [InlineData("v1", true, "--v1")]
        [InlineData(null, false, "--v2 --silent")]
        public void Starting_a_service_runs_its_batch_file_with_the_selected_UI_flags(string? uiVersion, bool showTerminals, string expectedArguments)
        {
            var argsFile = Path.Combine(solutionDir, "args.txt");
            File.WriteAllText(Path.Combine(solutionDir, "start-frontend.bat"), $"@echo off\r\necho %*> \"{argsFile}\"\r\n");

            manager.StartService("frontend", showTerminals, uiVersion);

            manager.ServiceStates["frontend"].Should().BeTrue();
            WaitForFile(argsFile).Trim().Should().Be(expectedArguments);
        }

        [Fact]
        public void Starting_one_service_does_not_mark_the_others_as_running()
        {
            File.WriteAllText(Path.Combine(solutionDir, "start-api.bat"), "@echo off\r\n");

            manager.StartService("api", showTerminals: false);

            manager.ServiceStates["api"].Should().BeTrue();
            manager.ServiceStates["frontend"].Should().BeFalse();
            manager.ServiceStates["all"].Should().BeFalse();
        }

        [Fact]
        public void Detection_marks_services_whose_port_is_already_listening_as_running()
        {
            manager.DetectRunningServices(port => port == 8080);

            manager.ServiceStates["airflow"].Should().BeTrue();
            manager.ServiceStates["api"].Should().BeFalse();
            manager.ServiceStates["frontend"].Should().BeFalse();
            manager.ServiceStates["all"].Should().BeFalse();
        }

        [Fact]
        public void Detection_leaves_everything_stopped_when_no_ports_are_listening()
        {
            manager.DetectRunningServices(_ => false);

            manager.ServiceStates.Values.Should().OnlyContain(running => !running);
        }

        [Fact]
        public void Detection_never_marks_a_running_service_as_stopped()
        {
            File.WriteAllText(Path.Combine(solutionDir, "start-api.bat"), "@echo off\r\n");
            manager.StartService("api", showTerminals: false);

            manager.DetectRunningServices(_ => false);

            manager.ServiceStates["api"].Should().BeTrue();
        }

        [Fact]
        public void IsPortListening_sees_a_real_listener_and_not_a_closed_port()
        {
            var listener = new System.Net.Sockets.TcpListener(System.Net.IPAddress.Loopback, 0);
            listener.Start();
            var port = ((System.Net.IPEndPoint)listener.LocalEndpoint).Port;
            try
            {
                ServiceManager.IsPortListening(port).Should().BeTrue();
            }
            finally
            {
                listener.Stop();
            }
            ServiceManager.IsPortListening(port).Should().BeFalse();
        }

        private static string WaitForFile(string path)
        {
            var deadline = DateTime.UtcNow.AddSeconds(15);
            while (DateTime.UtcNow < deadline)
            {
                try
                {
                    if (File.Exists(path))
                    {
                        var text = File.ReadAllText(path);
                        if (text.EndsWith('\n')) return text;
                    }
                }
                catch (IOException) { /* still being written */ }
                Thread.Sleep(100);
            }
            throw new TimeoutException($"{path} was not written in time");
        }
    }
}

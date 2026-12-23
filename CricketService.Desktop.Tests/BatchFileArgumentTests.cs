using System.Diagnostics;
using CricketService.Desktop.Services;

namespace CricketService.Desktop.Tests
{
    /// <summary>
    /// Runs the real argument-parsing section of the start scripts (everything before they launch anything)
    /// and checks which UI they pick for the flags the launcher sends.
    /// </summary>
    public sealed class BatchFileArgumentTests : IDisposable
    {
        private readonly string workDir = Path.Combine(Path.GetTempPath(), "cricket-bat-tests-" + Guid.NewGuid().ToString("N"));

        public BatchFileArgumentTests() => Directory.CreateDirectory(workDir);

        public void Dispose() => Directory.Delete(workDir, recursive: true);

        private Dictionary<string, string> ParseWith(string batFile, string stopMarker, string arguments)
        {
            var lines = File.ReadAllLines(Path.Combine(TestHelpers.RepoRoot, batFile)).ToList();
            var stopAt = lines.FindIndex(l => l.Contains(stopMarker));
            stopAt.Should().BeGreaterThan(0, $"{batFile} should contain '{stopMarker}'");

            var probe = Path.Combine(workDir, $"probe-{Guid.NewGuid():N}.bat");
            File.WriteAllLines(probe, lines.Take(stopAt)
                .Concat(new[] { "echo RESULT_SILENT=%SILENT_MODE%", "echo RESULT_UI=%UI_VERSION%", "echo RESULT_DIR=%UI_DIR%", "echo RESULT_CMD=%UI_CMD%", "echo RESULT_PATH=%UI_PATH%" }));

            var psi = new ProcessStartInfo("cmd.exe", $"/c \"\"{probe}\" {arguments}\"")
            {
                RedirectStandardOutput = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = workDir
            };
            using var process = Process.Start(psi)!;
            var output = process.StandardOutput.ReadToEnd();
            process.WaitForExit(15000).Should().BeTrue();

            return output.Split('\n')
                .Select(l => l.TrimEnd('\r'))
                .Where(l => l.StartsWith("RESULT_"))
                .Select(l => l.Split('=', 2))
                .ToDictionary(p => p[0], p => p[1]);
        }

        [Theory]
        [InlineData("start-frontend.bat", "REM Start frontend in new window")]
        [InlineData("start-all.bat", "REM Start Docker containers")]
        public void No_arguments_means_V2_with_terminals_shown(string bat, string marker)
        {
            var result = ParseWith(bat, marker, "");

            result["RESULT_UI"].Should().Be("v2");
            result["RESULT_SILENT"].Should().Be("false");
            result["RESULT_DIR"].Should().Be("CricketService.UI.V2");
            result["RESULT_CMD"].Should().Be("npm run dev");
        }

        [Theory]
        [InlineData("start-frontend.bat", "REM Start frontend in new window")]
        [InlineData("start-all.bat", "REM Start Docker containers")]
        public void Launcher_flags_for_V2_select_the_V2_project(string bat, string marker)
        {
            var result = ParseWith(bat, marker, LaunchArguments.Build("v2", showTerminals: false));

            result["RESULT_UI"].Should().Be("v2");
            result["RESULT_SILENT"].Should().Be("true");
            result["RESULT_DIR"].Should().Be("CricketService.UI.V2");
            result["RESULT_CMD"].Should().Be("npm run dev");
        }

        [Theory]
        [InlineData("start-frontend.bat", "REM Start frontend in new window", "/records")]
        [InlineData("start-all.bat", "REM Start Docker containers", "/players-comparison")]
        public void Launcher_flags_for_V1_select_the_original_project(string bat, string marker, string landingPage)
        {
            var result = ParseWith(bat, marker, LaunchArguments.Build("v1", showTerminals: true));

            result["RESULT_UI"].Should().Be("v1");
            result["RESULT_SILENT"].Should().Be("false");
            result["RESULT_DIR"].Should().Be("CricketService.UI");
            result["RESULT_CMD"].Should().Be("npm run start-both");
            result["RESULT_PATH"].Should().Be(landingPage);
        }

        [Fact]
        public void Flag_order_does_not_matter()
        {
            var result = ParseWith("start-frontend.bat", "REM Start frontend in new window", "--silent --v1");

            result["RESULT_UI"].Should().Be("v1");
            result["RESULT_SILENT"].Should().Be("true");
        }

        [Fact]
        public void Both_frontend_projects_referenced_by_the_scripts_exist()
        {
            Directory.Exists(Path.Combine(TestHelpers.RepoRoot, "CricketService.UI.V2")).Should().BeTrue();
            Directory.Exists(Path.Combine(TestHelpers.RepoRoot, "CricketService.UI")).Should().BeTrue();
        }
    }
}

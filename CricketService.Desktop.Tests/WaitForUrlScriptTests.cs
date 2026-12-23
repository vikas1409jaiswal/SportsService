using System.Diagnostics;
using System.Net;

namespace CricketService.Desktop.Tests
{
    /// <summary>The start scripts only open the browser once scripts\wait-for-url.bat reports the service healthy.</summary>
    public class WaitForUrlScriptTests
    {
        private static int RunScript(string url, int timeoutSeconds)
        {
            var script = Path.Combine(TestHelpers.RepoRoot, "scripts", "wait-for-url.bat");
            var psi = new ProcessStartInfo("cmd.exe", $"/c \"\"{script}\" {url} {timeoutSeconds}\"")
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true
            };
            using var process = Process.Start(psi)!;
            process.StandardOutput.ReadToEnd();
            process.WaitForExit(60000).Should().BeTrue("the script must give up by itself");
            return process.ExitCode;
        }

        private static (HttpListener Listener, string Url) StartServer(HttpStatusCode status)
        {
            // Pick a free port, then serve on it
            var probe = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 0);
            probe.Start();
            var port = ((IPEndPoint)probe.LocalEndpoint).Port;
            probe.Stop();

            var url = $"http://localhost:{port}/";
            var listener = new HttpListener();
            listener.Prefixes.Add(url);
            listener.Start();
            _ = Task.Run(async () =>
            {
                while (listener.IsListening)
                {
                    try
                    {
                        var context = await listener.GetContextAsync();
                        context.Response.StatusCode = (int)status;
                        context.Response.Close();
                    }
                    catch { break; }
                }
            });
            return (listener, url);
        }

        [Fact]
        public void Returns_success_as_soon_as_the_url_answers_ok()
        {
            var (listener, url) = StartServer(HttpStatusCode.OK);
            try
            {
                RunScript(url, 20).Should().Be(0);
            }
            finally { listener.Stop(); }
        }

        [Fact]
        public void Keeps_waiting_while_the_service_is_still_starting()
        {
            var (listener, url) = StartServer(HttpStatusCode.OK);
            listener.Stop(); // nothing answers yet
            var port = new Uri(url).Port;

            var starter = Task.Run(async () =>
            {
                await Task.Delay(4000);
                var late = new HttpListener();
                late.Prefixes.Add(url);
                late.Start();
                var context = await late.GetContextAsync();
                context.Response.StatusCode = 200;
                context.Response.Close();
                late.Stop();
            });

            RunScript(url, 40).Should().Be(0, $"port {port} comes up after ~4s");
            starter.Wait(5000);
        }

        [Fact]
        public void Fails_after_the_timeout_when_nothing_is_listening()
        {
            var (listener, url) = StartServer(HttpStatusCode.OK);
            listener.Stop();

            RunScript(url, 3).Should().Be(1);
        }

        [Fact]
        public void An_error_status_is_not_healthy()
        {
            var (listener, url) = StartServer(HttpStatusCode.ServiceUnavailable);
            try
            {
                RunScript(url, 3).Should().Be(1);
            }
            finally { listener.Stop(); }
        }

        [Theory]
        [InlineData("start-api.bat")]
        [InlineData("start-frontend.bat")]
        [InlineData("start-all.bat")]
        public void Start_scripts_wait_for_health_before_opening_the_browser(string bat)
        {
            var lines = File.ReadAllLines(Path.Combine(TestHelpers.RepoRoot, bat));
            var waitLine = Array.FindIndex(lines, l => l.Contains("wait-for-url.bat"));
            var openLine = Array.FindIndex(lines, l => l.Contains("chrome"));

            waitLine.Should().BeGreaterThan(0, $"{bat} must call wait-for-url.bat");
            openLine.Should().BeGreaterThan(waitLine, $"{bat} must open Chrome only after the health wait");
        }
    }
}

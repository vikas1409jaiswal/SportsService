using System.Drawing;

namespace CricketService.Desktop.Services
{
    public static class ServiceConfiguration
    {
        public const string ApiUrl = "http://localhost:5001/swagger";
        public const string FrontendUrl = "http://localhost:44440";

        // Service color constants
        public static readonly Color AllServiceColor = Color.FromArgb(76, 175, 80);
        public static readonly Color FrontendServiceColor = Color.FromArgb(33, 150, 243);
        public static readonly Color ApiServiceColor = Color.FromArgb(255, 152, 0);
        public static readonly Color RunningServiceColor = Color.FromArgb(46, 125, 50);
        public static readonly Color StopButtonActiveColor = Color.FromArgb(244, 67, 54);
        public static readonly Color DisabledButtonColor = Color.FromArgb(189, 189, 189);

        // Everything the launcher can start, in the order the cards are shown.
        public static readonly IReadOnlyList<ServiceDefinition> Services = new[]
        {
            new ServiceDefinition("all", "All services",
                "Databases, API and frontend together", "start-all.bat", AllServiceColor, FrontendUrl),
            new ServiceDefinition("frontend", "Frontend only",
                "React app on port 44440 (version chosen above)", "start-frontend.bat", FrontendServiceColor, FrontendUrl),
            new ServiceDefinition("api", "API only",
                "Databases and .NET API on port 5001 (needs Docker)", "start-api.bat", ApiServiceColor, ApiUrl),
        };

        public static readonly Dictionary<string, string> ServiceBatchFiles =
            Services.ToDictionary(s => s.Key, s => s.BatchFile);

        public static readonly Dictionary<string, Color> ServiceColors =
            Services.ToDictionary(s => s.Key, s => s.AccentColor);

        public static readonly string[] ProtectedProcesses =
        {
            "code", "devenv", "notepad", "explorer", "winlogon", "csrss", "dwm"
        };

        /// <summary>
        /// "all" already runs the API and the frontend, so it cannot run next to "api" or "frontend"
        /// (they would fight over ports 5001 and 44440). Returns the running service that blocks
        /// <paramref name="serviceName"/>, or null when it is safe to start.
        /// </summary>
        public static string? FindConflict(string serviceName, IReadOnlyDictionary<string, bool> states)
        {
            bool IsRunning(string key) => states.TryGetValue(key, out var running) && running;

            if (serviceName == "all")
            {
                return new[] { "frontend", "api" }.FirstOrDefault(IsRunning);
            }

            return IsRunning("all") ? "all" : null;
        }

        public static ServiceStopConfig GetStopConfig(string serviceName)
        {
            return serviceName switch
            {
                "all" => new ServiceStopConfig
                {
                    ProcessesToKill = new[] { "CricketService", "node", "dotnet", "chrome" },
                    KillDocker = true,
                    StatesToUpdate = new[] { "all", "frontend", "api" }
                },
                "frontend" => new ServiceStopConfig
                {
                    ProcessesToKill = new[] { "node", "chrome" },
                    KillDocker = false,
                    StatesToUpdate = new[] { "frontend" }
                },
                "api" => new ServiceStopConfig
                {
                    ProcessesToKill = new[] { "dotnet" },
                    KillDocker = true,
                    StatesToUpdate = new[] { "api" }
                },
                _ => throw new ArgumentException($"Unknown service: {serviceName}")
            };
        }
    }

    public sealed record ServiceDefinition(
        string Key,
        string Title,
        string Description,
        string BatchFile,
        Color AccentColor,
        string OpenUrl);

    public class ServiceStopConfig
    {
        public string[] ProcessesToKill { get; set; } = Array.Empty<string>();
        public bool KillDocker { get; set; }
        public string[] StatesToUpdate { get; set; } = Array.Empty<string>();
    }
}

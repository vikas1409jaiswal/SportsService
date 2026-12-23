namespace CricketService.Desktop.Services
{
    /// <summary>
    /// Builds the command line passed to start-*.bat. Keep in sync with the argument parsing at the top of those scripts.
    /// </summary>
    public static class LaunchArguments
    {
        public const string DefaultUiVersion = "v2";
        public const string SilentFlag = "--silent";

        /// <summary>Returns "v1" or "v2"; anything unrecognised falls back to the default (v2).</summary>
        public static string NormalizeUiVersion(string? uiVersion)
        {
            return uiVersion?.Trim().ToLowerInvariant() switch
            {
                "v1" => "v1",
                "v2" => "v2",
                _ => DefaultUiVersion
            };
        }

        public static string UiVersionFlag(string? uiVersion) => $"--{NormalizeUiVersion(uiVersion)}";

        public static string Build(string? uiVersion, bool showTerminals)
        {
            var flag = UiVersionFlag(uiVersion);
            return showTerminals ? flag : $"{flag} {SilentFlag}";
        }
    }
}

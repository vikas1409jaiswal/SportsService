namespace CricketService.Desktop.Utils
{
    public static class DirectoryHelper
    {
        public static string GetSolutionDirectory()
        {
            string currentDir = Path.GetDirectoryName(Application.ExecutablePath) ?? Environment.CurrentDirectory;
            return FindSolutionDirectory(currentDir);
        }

        /// <summary>
        /// Walks up from <paramref name="startDirectory"/> looking for CricketService.sln.
        /// Returns <paramref name="startDirectory"/> itself when no solution file is found.
        /// </summary>
        public static string FindSolutionDirectory(string startDirectory)
        {
            DirectoryInfo? dir = new DirectoryInfo(startDirectory);
            while (dir != null)
            {
                if (File.Exists(Path.Combine(dir.FullName, "CricketService.sln")))
                {
                    return dir.FullName;
                }
                dir = dir.Parent;
            }

            return startDirectory;
        }
    }
}

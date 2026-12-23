using CricketService.Desktop.Utils;

namespace CricketService.Desktop.Tests
{
    internal static class TestHelpers
    {
        /// <summary>Repo root (the folder holding CricketService.sln and the start-*.bat scripts).</summary>
        public static string RepoRoot { get; } = DirectoryHelper.FindSolutionDirectory(AppContext.BaseDirectory);

        /// <summary>Runs <paramref name="action"/> on an STA thread (WinForms needs one) and rethrows its exception.</summary>
        public static void RunSta(Action action)
        {
            Exception? failure = null;
            var thread = new Thread(() =>
            {
                try { action(); }
                catch (Exception ex) { failure = ex; }
            });
            thread.SetApartmentState(ApartmentState.STA);
            thread.Start();
            thread.Join();
            if (failure != null)
            {
                throw new AggregateException(failure);
            }
        }
    }
}

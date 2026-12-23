using CricketService.Desktop.Utils;

namespace CricketService.Desktop.Tests
{
    public sealed class DirectoryHelperTests : IDisposable
    {
        private readonly string root = Path.Combine(Path.GetTempPath(), "cricket-desktop-tests-" + Guid.NewGuid().ToString("N"));

        public DirectoryHelperTests() => Directory.CreateDirectory(root);

        public void Dispose() => Directory.Delete(root, recursive: true);

        [Fact]
        public void Finds_the_solution_folder_from_a_nested_build_output_folder()
        {
            File.WriteAllText(Path.Combine(root, "CricketService.sln"), "");
            var nested = Directory.CreateDirectory(Path.Combine(root, "CricketService.Desktop", "bin", "Release", "net6.0-windows")).FullName;

            DirectoryHelper.FindSolutionDirectory(nested).Should().Be(root);
        }

        [Fact]
        public void Returns_the_start_folder_when_it_already_holds_the_solution()
        {
            File.WriteAllText(Path.Combine(root, "CricketService.sln"), "");

            DirectoryHelper.FindSolutionDirectory(root).Should().Be(root);
        }

        [Fact]
        public void Falls_back_to_the_start_folder_when_no_solution_exists()
        {
            var nested = Directory.CreateDirectory(Path.Combine(root, "a", "b")).FullName;

            // %TEMP% is not inside a repo, so no CricketService.sln is found on the way up.
            DirectoryHelper.FindSolutionDirectory(nested).Should().Be(nested);
        }

        [Fact]
        public void The_test_run_itself_can_locate_the_real_repo_root()
        {
            File.Exists(Path.Combine(TestHelpers.RepoRoot, "CricketService.sln")).Should().BeTrue();
        }
    }
}

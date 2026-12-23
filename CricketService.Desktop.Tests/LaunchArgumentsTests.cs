using CricketService.Desktop.Services;

namespace CricketService.Desktop.Tests
{
    public class LaunchArgumentsTests
    {
        [Theory]
        [InlineData("V1", "v1")]
        [InlineData("v1", "v1")]
        [InlineData("V2", "v2")]
        [InlineData(" v2 ", "v2")]
        public void NormalizeUiVersion_accepts_either_case(string input, string expected)
        {
            LaunchArguments.NormalizeUiVersion(input).Should().Be(expected);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("v3")]
        [InlineData("latest")]
        public void NormalizeUiVersion_falls_back_to_v2(string? input)
        {
            LaunchArguments.NormalizeUiVersion(input).Should().Be("v2");
            LaunchArguments.DefaultUiVersion.Should().Be("v2");
        }

        [Fact]
        public void Build_hides_terminals_with_silent_flag()
        {
            LaunchArguments.Build("v2", showTerminals: false).Should().Be("--v2 --silent");
            LaunchArguments.Build("V1", showTerminals: false).Should().Be("--v1 --silent");
        }

        [Fact]
        public void Build_omits_silent_flag_when_terminals_are_shown()
        {
            LaunchArguments.Build("v2", showTerminals: true).Should().Be("--v2");
            LaunchArguments.Build("v1", showTerminals: true).Should().Be("--v1");
        }

        [Fact]
        public void Build_defaults_to_v2_when_no_version_is_given()
        {
            LaunchArguments.Build(null, showTerminals: false).Should().Be("--v2 --silent");
        }
    }
}

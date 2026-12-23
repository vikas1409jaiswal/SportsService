using CricketService.Desktop.Services;

namespace CricketService.Desktop.Tests
{
    public class MainFormTests
    {
        [Fact]
        public void Form_shows_one_card_per_service_with_the_frontend_version_defaulting_to_V2()
        {
            TestHelpers.RunSta(() =>
            {
                using var form = new MainForm();

                var cards = AllControls(form).OfType<UI.ServiceCard>().ToList();
                cards.Select(c => c.Definition.Key).Should().BeEquivalentTo(ServiceConfiguration.Services.Select(s => s.Key));
                cards.Should().OnlyContain(c => !c.IsRunning);

                var versionBox = AllControls(form).OfType<ComboBox>().Single();
                versionBox.Items.Cast<object>().Select(i => i.ToString()).Should().Equal("V1", "V2");
                versionBox.SelectedItem.Should().Be("V2");
            });
        }

        [Fact]
        public void Cards_are_stacked_in_the_declared_order_from_top_to_bottom()
        {
            TestHelpers.RunSta(() =>
            {
                using var form = new MainForm();
                form.Show();
                form.PerformLayout();

                var ordered = AllControls(form).OfType<UI.ServiceCard>()
                    .OrderBy(c => c.PointToScreen(Point.Empty).Y)
                    .Select(c => c.Definition.Key);

                ordered.Should().Equal(ServiceConfiguration.Services.Select(s => s.Key));
            });
        }

        private static IEnumerable<Control> AllControls(Control root)
        {
            foreach (Control child in root.Controls)
            {
                yield return child;
                foreach (var nested in AllControls(child)) yield return nested;
            }
        }
    }
}

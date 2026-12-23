using CricketService.Desktop.Services;
using CricketService.Desktop.UI;

namespace CricketService.Desktop.Tests
{
    public class ServiceCardTests
    {
        private static ServiceCard CreateCard(string key = "api")
        {
            var definition = ServiceConfiguration.Services.Single(s => s.Key == key);
            return new ServiceCard(definition, new ToolTip());
        }

        [Fact]
        public void A_new_card_is_stopped_so_only_Start_is_available()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();

                card.IsRunning.Should().BeFalse();
                card.StatusText.Should().Be(ServiceCard.StoppedText);
                card.StartEnabled.Should().BeTrue();
                card.StopEnabled.Should().BeFalse();
                card.OpenEnabled.Should().BeFalse();
            });
        }

        [Fact]
        public void A_running_card_offers_Stop_and_Open_but_not_Start()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();

                card.SetRunning(true);

                card.StatusText.Should().Be(ServiceCard.RunningText);
                card.StartEnabled.Should().BeFalse();
                card.StopEnabled.Should().BeTrue();
                card.OpenEnabled.Should().BeTrue();
            });
        }

        [Fact]
        public void Stopping_returns_the_card_to_its_initial_state()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();
                card.SetRunning(true);

                card.SetRunning(false);

                card.StatusText.Should().Be(ServiceCard.StoppedText);
                card.StartEnabled.Should().BeTrue();
                card.StopEnabled.Should().BeFalse();
                card.OpenEnabled.Should().BeFalse();
            });
        }

        [Fact]
        public void Busy_disables_Start_until_it_is_cleared()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();

                card.SetBusy(true);
                card.StartEnabled.Should().BeFalse();

                card.SetBusy(false);
                card.StartEnabled.Should().BeTrue();
            });
        }

        [Fact]
        public void Busy_does_not_stop_a_running_card_from_being_stopped()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();
                card.SetRunning(true);

                card.SetBusy(true);

                card.StopEnabled.Should().BeTrue();
            });
        }

        [Fact]
        public void Button_clicks_raise_the_matching_events()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard("frontend");
                var raised = new List<string>();
                card.StartRequested += (_, _) => raised.Add("start");
                card.StopRequested += (_, _) => raised.Add("stop");
                card.OpenRequested += (_, _) => raised.Add("open");

                card.RaiseStart();
                card.RaiseStop();
                card.RaiseOpen();

                raised.Should().Equal("start", "stop", "open");
            });
        }

        [Fact]
        public void Card_shows_the_service_title_and_description()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard("frontend");
                var texts = AllControls(card).OfType<Label>().Select(l => l.Text).ToList();

                texts.Should().Contain(card.Definition.Title);
                texts.Should().Contain(card.Definition.Description);
            });
        }

        [Fact]
        public void Clicking_the_real_buttons_raises_events()
        {
            TestHelpers.RunSta(() =>
            {
                using var card = CreateCard();
                var starts = 0;
                card.StartRequested += (_, _) => starts++;

                AllControls(card).OfType<Button>().Single(b => b.Text == "Start").PerformClick();

                starts.Should().Be(1);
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

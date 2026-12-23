using CricketService.Desktop.Services;

namespace CricketService.Desktop.UI
{
    /// <summary>One row of the launcher: name, description, running status and Start / Stop / Open buttons.</summary>
    public class ServiceCard : Panel
    {
        public const string RunningText = "● Running";
        public const string StoppedText = "● Stopped";

        private readonly Label lblTitle = new();
        private readonly Label lblDescription = new();
        private readonly Label lblStatus = new();
        private readonly Button btnStart = new();
        private readonly Button btnStop = new();
        private readonly Button btnOpen = new();
        private bool running;
        private bool busy;

        public ServiceCard(ServiceDefinition definition, ToolTip toolTip)
        {
            Definition = definition;
            BuildLayout(toolTip);
            SetRunning(false);
        }

        public ServiceDefinition Definition { get; }
        public bool IsRunning => running;
        public string StatusText => lblStatus.Text;

        public event EventHandler? StartRequested;
        public event EventHandler? StopRequested;
        public event EventHandler? OpenRequested;

        public bool StartEnabled => btnStart.Enabled;
        public bool StopEnabled => btnStop.Enabled;
        public bool OpenEnabled => btnOpen.Enabled;

        public void SetRunning(bool isRunning)
        {
            running = isRunning;
            lblStatus.Text = isRunning ? RunningText : StoppedText;
            lblStatus.ForeColor = isRunning ? ServiceConfiguration.RunningServiceColor : Color.FromArgb(130, 130, 130);
            ApplyButtonState();
        }

        /// <summary>Briefly disables Start while a launch is in progress, so it cannot be double-clicked.</summary>
        public void SetBusy(bool isBusy)
        {
            busy = isBusy;
            ApplyButtonState();
        }

        public void RaiseStart() => StartRequested?.Invoke(this, EventArgs.Empty);
        public void RaiseStop() => StopRequested?.Invoke(this, EventArgs.Empty);
        public void RaiseOpen() => OpenRequested?.Invoke(this, EventArgs.Empty);

        private void ApplyButtonState()
        {
            btnStart.Enabled = !running && !busy;
            btnStop.Enabled = running;
            btnOpen.Enabled = running;

            StyleButton(btnStart, btnStart.Enabled ? Definition.AccentColor : ServiceConfiguration.DisabledButtonColor);
            StyleButton(btnStop, btnStop.Enabled ? ServiceConfiguration.StopButtonActiveColor : ServiceConfiguration.DisabledButtonColor);
            StyleButton(btnOpen, btnOpen.Enabled ? Color.FromArgb(96, 125, 139) : ServiceConfiguration.DisabledButtonColor);
        }

        private void BuildLayout(ToolTip toolTip)
        {
            Dock = DockStyle.Top;
            Height = 84;
            BackColor = Color.White;
            Margin = new Padding(0, 0, 0, 10);

            var accent = new Panel { Dock = DockStyle.Left, Width = 6, BackColor = Definition.AccentColor };

            var grid = new TableLayoutPanel
            {
                Dock = DockStyle.Fill,
                ColumnCount = 5,
                RowCount = 1,
                Padding = new Padding(14, 12, 12, 12)
            };
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 105F));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 96F));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 86F));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 86F));
            grid.RowStyles.Add(new RowStyle(SizeType.Percent, 100F));

            lblTitle.Text = Definition.Title;
            lblTitle.Font = new Font("Segoe UI Semibold", 12F, FontStyle.Bold);
            lblTitle.ForeColor = Color.FromArgb(33, 33, 33);
            lblTitle.AutoSize = true;
            lblTitle.Location = new Point(0, 2);

            lblDescription.Text = Definition.Description;
            lblDescription.Font = new Font("Segoe UI", 9F);
            lblDescription.ForeColor = Color.FromArgb(110, 110, 110);
            lblDescription.AutoSize = true;
            lblDescription.Location = new Point(1, 28);

            var info = new Panel { Dock = DockStyle.Fill };
            info.Controls.Add(lblTitle);
            info.Controls.Add(lblDescription);

            lblStatus.Dock = DockStyle.Fill;
            lblStatus.TextAlign = ContentAlignment.MiddleLeft;
            lblStatus.Font = new Font("Segoe UI", 10F, FontStyle.Bold);

            ConfigureButton(btnStart, "Start", () => RaiseStart());
            ConfigureButton(btnStop, "Stop", () => RaiseStop());
            ConfigureButton(btnOpen, "Open", () => RaiseOpen());

            toolTip.SetToolTip(btnStart, $"Start {Definition.Title.ToLowerInvariant()}");
            toolTip.SetToolTip(btnStop, $"Stop {Definition.Title.ToLowerInvariant()}");
            toolTip.SetToolTip(btnOpen, $"Open {Definition.OpenUrl} in your browser");

            grid.Controls.Add(info, 0, 0);
            grid.Controls.Add(lblStatus, 1, 0);
            grid.Controls.Add(btnStart, 2, 0);
            grid.Controls.Add(btnStop, 3, 0);
            grid.Controls.Add(btnOpen, 4, 0);

            Controls.Add(grid);
            Controls.Add(accent);
        }

        private static void ConfigureButton(Button button, string text, Action onClick)
        {
            button.Text = text;
            button.Dock = DockStyle.Fill;
            button.Margin = new Padding(4, 8, 4, 8);
            button.FlatStyle = FlatStyle.Flat;
            button.FlatAppearance.BorderSize = 0;
            button.Font = new Font("Segoe UI", 10F, FontStyle.Bold);
            button.ForeColor = Color.White;
            button.Cursor = Cursors.Hand;
            button.UseVisualStyleBackColor = false;
            button.Click += (_, _) => onClick();
        }

        private static void StyleButton(Button button, Color color)
        {
            button.BackColor = color;
            button.ForeColor = Color.White;
            button.Cursor = button.Enabled ? Cursors.Hand : Cursors.Default;
        }
    }
}

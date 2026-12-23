using System.Diagnostics;
using CricketService.Desktop.Services;
using CricketService.Desktop.UI;
using CricketService.Desktop.Utils;

namespace CricketService.Desktop
{
    public partial class MainForm : Form
    {
        private readonly ServiceManager serviceManager;
        private readonly StatusManager statusManager;
        private readonly DevelopmentModeManager developmentModeManager;
        private readonly Dictionary<string, ServiceCard> cards = new();
        private System.Windows.Forms.Timer statusTimer = new();

        public MainForm()
        {
            InitializeComponent();

            var solutionDirectory = DirectoryHelper.GetSolutionDirectory();
            serviceManager = new ServiceManager(solutionDirectory);
            statusManager = new StatusManager(lblStatus, progressBar);
            developmentModeManager = new DevelopmentModeManager(chkDevMode);

            SetupForm();
            BuildServiceCards();
            InitializeServiceTracking();
        }

        private void SetupForm()
        {
            Text = "CricketService Launcher";
            Size = new Size(820, 660);
            StartPosition = FormStartPosition.CenterScreen;
            MinimumSize = new Size(680, 460);
            // the card list scrolls on small screens
            MaximizeBox = true;
            FormBorderStyle = FormBorderStyle.Sizable;
            BackColor = Color.FromArgb(240, 244, 248);

            try
            {
                Icon = SystemIcons.Application;
            }
            catch { /* Ignore icon errors */ }
        }

        private void BuildServiceCards()
        {
            // Dock = Top stacks the most recently added control highest, so add bottom-to-top.
            foreach (var definition in ServiceConfiguration.Services.Reverse())
            {
                var card = new ServiceCard(definition, toolTip);
                var key = definition.Key;
                card.StartRequested += (_, _) => StartService(key);
                card.StopRequested += (_, _) => StopService(key);
                card.OpenRequested += (_, _) => OpenInBrowser(definition);
                cards[key] = card;

                panelCards.Controls.Add(card);
                panelCards.Controls.Add(new Panel { Dock = DockStyle.Top, Height = 12, BackColor = Color.Transparent });
            }
            // The first spacer ends up above the first card; drop it so the cards sit flush with the padding.
            panelCards.Controls.RemoveAt(panelCards.Controls.Count - 1);
        }

        private void InitializeServiceTracking()
        {
            serviceManager.DetectRunningServices();

            statusTimer = new System.Windows.Forms.Timer { Interval = 2000 };
            statusTimer.Tick += StatusTimer_Tick;
            statusTimer.Start();

            UpdateServiceUI();
        }

        private void StatusTimer_Tick(object? sender, EventArgs e)
        {
            serviceManager.UpdateServiceStates();
            UpdateServiceUI();
        }

        private void UpdateServiceUI()
        {
            foreach (var (key, card) in cards)
            {
                card.SetRunning(serviceManager.ServiceStates[key]);
            }
        }

        private string GetSelectedUiVersion()
        {
            // The dropdown items are "V1" and "V2"; fall back to V2 (the default) if nothing is selected
            return LaunchArguments.NormalizeUiVersion(cmbUiVersion.SelectedItem?.ToString());
        }

        private void StartService(string serviceName)
        {
            var title = cards[serviceName].Definition.Title;

            var conflict = ServiceConfiguration.FindConflict(serviceName, serviceManager.ServiceStates);
            if (conflict != null)
            {
                var other = cards[conflict].Definition.Title;
                MessageBox.Show(
                    $"\"{other}\" is already running and would clash with \"{title}\" (same ports).\n\nStop \"{other}\" first.",
                    "Already running", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            try
            {
                statusManager.UpdateStatus($"Starting {title.ToLowerInvariant()}...", true);
                cards[serviceName].SetBusy(true);

                serviceManager.StartService(serviceName, developmentModeManager.IsDevelopmentMode(), GetSelectedUiVersion());

                statusManager.UpdateStatus($"{title} started. It can take a few seconds to be ready - use Open once it is.", false);
                UpdateServiceUI();
                ScheduleBusyReset(serviceName);
            }
            catch (Exception ex)
            {
                MessageBox.Show($"Error starting {title}: {ex.Message}", "Error",
                              MessageBoxButtons.OK, MessageBoxIcon.Error);
                cards[serviceName].SetBusy(false);
                statusManager.UpdateStatus("Ready", false);
            }
        }

        private void ScheduleBusyReset(string serviceName)
        {
            Task.Delay(2000).ContinueWith(_ =>
            {
                if (IsDisposed) return;
                try
                {
                    Invoke(() => cards[serviceName].SetBusy(false));
                }
                catch (ObjectDisposedException) { /* form closed meanwhile */ }
                catch (InvalidOperationException) { /* handle not created / destroyed */ }
            });
        }

        private void StopService(string serviceName)
        {
            var title = cards[serviceName].Definition.Title;
            try
            {
                statusManager.UpdateStatus($"Stopping {title.ToLowerInvariant()}...", true);
                serviceManager.StopService(serviceName);
                UpdateServiceUI();
                statusManager.UpdateStatus($"{title} stopped.", false);
            }
            catch (Exception ex)
            {
                MessageBox.Show($"Error stopping {title}: {ex.Message}", "Error",
                              MessageBoxButtons.OK, MessageBoxIcon.Error);
                statusManager.UpdateStatus("Ready", false);
            }
        }

        private void OpenInBrowser(ServiceDefinition definition)
        {
            try
            {
                Process.Start(new ProcessStartInfo(definition.OpenUrl) { UseShellExecute = true });
            }
            catch (Exception ex)
            {
                MessageBox.Show($"Could not open {definition.OpenUrl}: {ex.Message}", "Error",
                              MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void btnExit_Click(object? sender, EventArgs e)
        {
            Close();
        }

        private void chkDevMode_CheckedChanged(object? sender, EventArgs e)
        {
            developmentModeManager.OnCheckedChanged();
            var mode = developmentModeManager.GetCurrentModeDescription();
            statusManager.UpdateStatus($"Mode: {mode}", false);
        }

        private void MainForm_FormClosing(object? sender, FormClosingEventArgs e)
        {
            statusTimer.Stop();
            serviceManager.CleanupProcesses();
        }
    }
}

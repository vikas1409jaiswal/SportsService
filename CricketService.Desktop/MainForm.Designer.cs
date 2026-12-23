namespace CricketService.Desktop
{
    partial class MainForm
    {
        private System.ComponentModel.IContainer? components = null;
        private Label lblTitle;
        private Label lblDescription;
        private Label lblStatus;
        private Label lblVersion;
        private Label lblUiVersion;
        private ComboBox cmbUiVersion;
        private CheckBox chkDevMode;
        private Button btnExit;
        private Panel panelHeader;
        private Panel panelSettings;
        private Panel panelCards;
        private Panel panelFooter;
        private ProgressBar progressBar;
        private ToolTip toolTip;

        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        private void InitializeComponent()
        {
            components = new System.ComponentModel.Container();
            toolTip = new ToolTip(components);
            panelHeader = new Panel();
            lblTitle = new Label();
            lblDescription = new Label();
            panelSettings = new Panel();
            lblUiVersion = new Label();
            cmbUiVersion = new ComboBox();
            chkDevMode = new CheckBox();
            panelCards = new Panel();
            panelFooter = new Panel();
            lblStatus = new Label();
            progressBar = new ProgressBar();
            lblVersion = new Label();
            btnExit = new Button();
            panelHeader.SuspendLayout();
            panelSettings.SuspendLayout();
            panelFooter.SuspendLayout();
            SuspendLayout();

            // panelHeader
            panelHeader.BackColor = Color.FromArgb(33, 150, 243);
            panelHeader.Controls.Add(lblTitle);
            panelHeader.Controls.Add(lblDescription);
            panelHeader.Dock = DockStyle.Top;
            panelHeader.Name = "panelHeader";
            panelHeader.Size = new Size(784, 84);

            lblTitle.AutoSize = true;
            lblTitle.Font = new Font("Segoe UI Semibold", 20F, FontStyle.Bold);
            lblTitle.ForeColor = Color.White;
            lblTitle.Location = new Point(22, 10);
            lblTitle.Name = "lblTitle";
            lblTitle.Text = "CricketService Launcher";

            lblDescription.AutoSize = true;
            lblDescription.Font = new Font("Segoe UI", 10.5F);
            lblDescription.ForeColor = Color.FromArgb(232, 240, 254);
            lblDescription.Location = new Point(26, 52);
            lblDescription.Name = "lblDescription";
            lblDescription.Text = "Start or stop the API, frontend and Airflow. The API and Airflow need Docker Desktop running.";

            // panelSettings
            panelSettings.BackColor = Color.FromArgb(232, 240, 254);
            panelSettings.Controls.Add(lblUiVersion);
            panelSettings.Controls.Add(cmbUiVersion);
            panelSettings.Controls.Add(chkDevMode);
            panelSettings.Dock = DockStyle.Top;
            panelSettings.Name = "panelSettings";
            panelSettings.Size = new Size(784, 46);

            lblUiVersion.AutoSize = true;
            lblUiVersion.Font = new Font("Segoe UI", 10F);
            lblUiVersion.ForeColor = Color.FromArgb(55, 55, 55);
            lblUiVersion.Location = new Point(24, 14);
            lblUiVersion.Name = "lblUiVersion";
            lblUiVersion.Text = "Frontend version:";

            cmbUiVersion.DropDownStyle = ComboBoxStyle.DropDownList;
            cmbUiVersion.Font = new Font("Segoe UI", 10F);
            cmbUiVersion.Items.AddRange(new object[] { "V1", "V2" });
            cmbUiVersion.Location = new Point(145, 10);
            cmbUiVersion.Name = "cmbUiVersion";
            cmbUiVersion.Size = new Size(70, 25);
            cmbUiVersion.SelectedIndex = 1;
            toolTip.SetToolTip(cmbUiVersion, "V2 is the new UI (default). V1 is the original UI. Both use port 44440, so stop one before starting the other.");

            chkDevMode.AutoSize = true;
            chkDevMode.Font = new Font("Segoe UI", 10F);
            chkDevMode.ForeColor = Color.FromArgb(55, 55, 55);
            chkDevMode.Location = new Point(260, 12);
            chkDevMode.Name = "chkDevMode";
            chkDevMode.Text = "Show terminal windows";
            chkDevMode.UseVisualStyleBackColor = true;
            toolTip.SetToolTip(chkDevMode, "Tick this to watch the API / frontend logs. Handy when something fails to start.");
            chkDevMode.CheckedChanged += chkDevMode_CheckedChanged;

            // panelCards (service cards are added in code, see MainForm.BuildServiceCards)
            panelCards.BackColor = Color.FromArgb(240, 244, 248);
            panelCards.Dock = DockStyle.Fill;
            panelCards.Name = "panelCards";
            panelCards.Padding = new Padding(24, 18, 24, 10);
            panelCards.AutoScroll = true;

            // panelFooter
            panelFooter.BackColor = Color.FromArgb(250, 250, 250);
            panelFooter.BorderStyle = BorderStyle.FixedSingle;
            panelFooter.Controls.Add(lblStatus);
            panelFooter.Controls.Add(progressBar);
            panelFooter.Controls.Add(lblVersion);
            panelFooter.Controls.Add(btnExit);
            panelFooter.Dock = DockStyle.Bottom;
            panelFooter.Name = "panelFooter";
            panelFooter.Size = new Size(784, 48);

            lblStatus.AutoSize = true;
            lblStatus.Font = new Font("Segoe UI", 10F);
            lblStatus.ForeColor = Color.FromArgb(76, 76, 76);
            lblStatus.Location = new Point(16, 14);
            lblStatus.Name = "lblStatus";
            lblStatus.Text = "Status: Ready";

            progressBar.Anchor = AnchorStyles.Top | AnchorStyles.Left;
            progressBar.Location = new Point(420, 16);
            progressBar.Name = "progressBar";
            progressBar.Size = new Size(140, 14);
            progressBar.Style = ProgressBarStyle.Marquee;
            progressBar.Visible = false;

            lblVersion.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            lblVersion.AutoSize = true;
            lblVersion.Font = new Font("Segoe UI", 8F);
            lblVersion.ForeColor = Color.FromArgb(150, 150, 150);
            lblVersion.Location = new Point(640, 18);
            lblVersion.Name = "lblVersion";
            lblVersion.Text = "v1.1.0";

            btnExit.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnExit.BackColor = Color.FromArgb(244, 67, 54);
            btnExit.FlatAppearance.BorderSize = 0;
            btnExit.FlatStyle = FlatStyle.Flat;
            btnExit.Font = new Font("Segoe UI", 9F, FontStyle.Bold);
            btnExit.ForeColor = Color.White;
            btnExit.Location = new Point(700, 8);
            btnExit.Name = "btnExit";
            btnExit.Size = new Size(64, 30);
            btnExit.Text = "Exit";
            btnExit.UseVisualStyleBackColor = false;
            toolTip.SetToolTip(btnExit, "Close the launcher (running services are stopped)");
            btnExit.Click += btnExit_Click;

            // MainForm (docking order: fill first, then the strips)
            AutoScaleDimensions = new SizeF(7F, 15F);
            AutoScaleMode = AutoScaleMode.Font;
            BackColor = Color.FromArgb(240, 244, 248);
            ClientSize = new Size(784, 461);
            Controls.Add(panelCards);
            Controls.Add(panelSettings);
            Controls.Add(panelHeader);
            Controls.Add(panelFooter);
            Name = "MainForm";
            Text = "CricketService Launcher";
            FormClosing += MainForm_FormClosing;
            panelHeader.ResumeLayout(false);
            panelHeader.PerformLayout();
            panelSettings.ResumeLayout(false);
            panelSettings.PerformLayout();
            panelFooter.ResumeLayout(false);
            panelFooter.PerformLayout();
            ResumeLayout(false);
        }
    }
}

using System.Diagnostics;
using CricketService.Desktop.Services;

namespace CricketService.Desktop.Services
{
    public class ServiceManager
    {
        private readonly ProcessManager processManager;
        private readonly Dictionary<string, List<Process>> serviceProcesses;
        private readonly Dictionary<string, bool> serviceStates;
        private readonly string solutionDirectory;

        public ServiceManager(string solutionDirectory)
        {
            this.solutionDirectory = solutionDirectory;
            this.processManager = new ProcessManager();
            this.serviceProcesses = ServiceConfiguration.Services
                .ToDictionary(s => s.Key, _ => new List<Process>());
            this.serviceStates = ServiceConfiguration.Services
                .ToDictionary(s => s.Key, _ => false);
        }

        public Dictionary<string, bool> ServiceStates => serviceStates;

        public void StartService(string serviceName, bool showTerminals, string? uiVersion = null)
        {
            var batchFileName = ServiceConfiguration.ServiceBatchFiles[serviceName];
            var batchFile = Path.Combine(solutionDirectory, batchFileName);

            if (!File.Exists(batchFile))
            {
                throw new FileNotFoundException($"Batch file not found: {batchFile}");
            }

            var processInfo = new ProcessStartInfo
            {
                FileName = batchFile,
                Arguments = LaunchArguments.Build(uiVersion, showTerminals),
                WorkingDirectory = solutionDirectory,
                UseShellExecute = true,
                CreateNoWindow = !showTerminals,
                WindowStyle = showTerminals ? ProcessWindowStyle.Normal : ProcessWindowStyle.Hidden
            };

            var process = Process.Start(processInfo);
            if (process != null)
            {
                serviceProcesses[serviceName].Add(process);
            }

            serviceStates[serviceName] = true;
        }

        /// <summary>
        /// Marks services as running when something is already listening on their port, e.g. Airflow still up
        /// from a previous launcher session, so their Stop / Open buttons work straight away.
        /// </summary>
        public void DetectRunningServices(Func<int, bool>? isPortListening = null)
        {
            isPortListening ??= IsPortListening;
            foreach (var service in ServiceConfiguration.Services.Where(s => s.Port.HasValue))
            {
                if (isPortListening(service.Port!.Value))
                {
                    serviceStates[service.Key] = true;
                }
            }
        }

        public static bool IsPortListening(int port)
        {
            try
            {
                return System.Net.NetworkInformation.IPGlobalProperties.GetIPGlobalProperties()
                    .GetActiveTcpListeners()
                    .Any(endpoint => endpoint.Port == port);
            }
            catch
            {
                return false;
            }
        }

        public void StopService(string serviceName)
        {
            // Stop tracked processes
            StopTrackedProcesses(serviceName);

            // Kill related processes by name
            KillServiceProcesses(serviceName);
        }

        public void UpdateServiceStates()
        {
            foreach (var service in serviceStates.Keys.ToList())
            {
                var processes = serviceProcesses[service];
                var runningProcesses = processes.Where(p =>
                {
                    try
                    {
                        return !p.HasExited;
                    }
                    catch
                    {
                        return false;
                    }
                }).ToList();

                serviceProcesses[service] = runningProcesses;

                if (runningProcesses.Any())
                {
                    serviceStates[service] = true;
                }
            }
        }

        public void CleanupProcesses()
        {
            foreach (var serviceProcessList in serviceProcesses.Values)
            {
                foreach (var process in serviceProcessList.ToList())
                {
                    try
                    {
                        if (!process.HasExited)
                        {
                            process.Kill();
                        }
                        process.Dispose();
                    }
                    catch { /* Ignore cleanup errors */ }
                }
            }
        }

        private void StopTrackedProcesses(string serviceName)
        {
            var processes = serviceProcesses[serviceName];
            foreach (var process in processes.ToList())
            {
                try
                {
                    if (!process.HasExited)
                    {
                        process.Kill();
                        process.WaitForExit(5000);
                    }
                }
                catch { /* Ignore errors when killing processes */ }
            }
            processes.Clear();
        }

        private void KillServiceProcesses(string serviceName)
        {
            try
            {
                var allProcesses = Process.GetProcesses();
                var serviceConfig = ServiceConfiguration.GetStopConfig(serviceName);

                foreach (var processPattern in serviceConfig.ProcessesToKill)
                {
                    processManager.KillProcessesByPattern(allProcesses, processPattern);
                }

                if (serviceConfig.KillDocker)
                {
                    processManager.KillDockerContainers(solutionDirectory);
                }

                if (serviceConfig.DockerComposeDirectory != null)
                {
                    processManager.StopComposeProject(Path.Combine(solutionDirectory, serviceConfig.DockerComposeDirectory));
                }

                foreach (var stateToUpdate in serviceConfig.StatesToUpdate)
                {
                    serviceStates[stateToUpdate] = false;
                }
            }
            catch { /* Ignore errors */ }
        }
    }
}

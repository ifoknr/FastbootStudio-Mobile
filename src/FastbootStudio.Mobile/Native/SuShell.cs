using System;
using System.Diagnostics;
using System.Linq;
using System.Threading;
using System.IO;
using System.Threading.Tasks;
using FastbootStudio.Mobile.Core;

namespace FastbootStudio.Mobile.Native
{
    /// <summary>Runs scripts as root through su: the script goes in on stdin, so nothing is re-quoted by su.</summary>
    public sealed class SuShell : IRootShell
    {
        public static readonly SuShell Instance = new SuShell();

        // How long a command may take before it is stopped: a root manager that never answers the
        // prompt, or a command that hangs, must not hold the app (and the one job at a time) for ever.
        static readonly TimeSpan Command = TimeSpan.FromMinutes(15), Prompt = TimeSpan.FromSeconds(60),
            LongJob = TimeSpan.FromMinutes(60), Copy = TimeSpan.FromMinutes(30);

        /// <summary>Stops the process when it runs past its time limit; its reads then end and the caller sees a failure.</summary>
        sealed class Watch : IDisposable
        {
            readonly Timer timer;
            public volatile bool Expired;

            public Watch(Process p, TimeSpan limit)
            {
                timer = new Timer(_ =>
                {
                    Expired = true;
                    Log.Add("  stopped after " + limit.TotalMinutes.ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) + " min without an end");
                    try { p.Kill(true); } catch (Exception) { }
                }, null, limit, Timeout.InfiniteTimeSpan);
            }

            public void Dispose() => timer.Dispose();
        }

        public ShellResult Run(string script) => Run(script, Command);

        ShellResult Run(string script, TimeSpan limit)
        {
            Log.Add("$ " + (script.Length > 300 ? script.Substring(0, 300) + "…" : script));
            try
            {
                using (Process p = Start())
                using (Watch watch = new Watch(p, limit))
                {
                    p.StandardInput.Write(script + "\nexit $?\n");
                    p.StandardInput.Close();
                    Task<string> error = p.StandardError.ReadToEndAsync();
                    string output = p.StandardOutput.ReadToEnd();
                    p.WaitForExit();
                    ShellResult r = watch.Expired ? new ShellResult(-1, output, "timeout") : new ShellResult(p.ExitCode, output, error.Result);
                    if (!r.Ok)
                        Log.Add("  exit " + r.ExitCode + (r.Error.Length > 0 ? ": " + r.Error.Trim() : ""));
                    return r;
                }
            }
            catch (Exception e)
            {
                Log.Add("  su failed: " + e.Message);
                return new ShellResult(-1, "", e.Message);
            }
        }

        /// <summary>Runs a long job, handing each line of its output to <paramref name="line"/> as it comes.</summary>
        public ShellResult RunLines(string script, Action<string> line)
        {
            Log.Add("$ " + script);
            try
            {
                using (Process p = Start())
                using (Watch watch = new Watch(p, LongJob))
                {
                    p.StandardInput.Write(script + "\nexit $?\n");
                    p.StandardInput.Close();
                    Task<string> error = p.StandardError.ReadToEndAsync();
                    System.Text.StringBuilder all = new System.Text.StringBuilder();
                    string l;
                    while ((l = p.StandardOutput.ReadLine()) != null)
                    {
                        all.Append(l).Append('\n');
                        line?.Invoke(l);
                    }
                    p.WaitForExit();
                    ShellResult r = watch.Expired ? new ShellResult(-1, all.ToString(), "timeout") : new ShellResult(p.ExitCode, all.ToString(), error.Result);
                    if (!r.Ok)
                        Log.Add("  exit " + r.ExitCode + (r.Error.Length > 0 ? ": " + r.Error.Trim() : ""));
                    return r;
                }
            }
            catch (Exception e)
            {
                Log.Add("  su failed: " + e.Message);
                return new ShellResult(-1, "", e.Message);
            }
        }

        /// <summary>
        /// Copies a file root can read into a file the app creates itself (so it carries the
        /// app's own SELinux label and owner), by streaming cat's output.
        /// </summary>
        public bool CopyOut(string remotePath, string localPath)
        {
            Log.Add("$ cat " + remotePath + " > " + localPath);
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(localPath));
                using (Process p = Start())
                using (Watch watch = new Watch(p, Copy))
                using (FileStream file = File.Create(localPath))
                {
                    p.StandardInput.Write("cat " + Sh.Q(remotePath) + "\nexit $?\n");
                    p.StandardInput.Close();
                    Task<string> error = p.StandardError.ReadToEndAsync();
                    p.StandardOutput.BaseStream.CopyTo(file);
                    p.WaitForExit();
                    if (p.ExitCode != 0)
                        Log.Add("  exit " + p.ExitCode + ": " + error.Result.Trim());
                    return p.ExitCode == 0 && !watch.Expired;
                }
            }
            catch (Exception e)
            {
                Log.Add("  copy failed: " + e.Message);
                return false;
            }
        }

        /// <summary>
        /// Runs a script as root and hands its output to <paramref name="read"/> as a stream, as
        /// it comes: for a file too big to hold (an image going into an archive).
        /// </summary>
        public bool Stream(string script, Action<Stream> read)
        {
            Log.Add("$ " + script);
            try
            {
                using (Process p = Start())
                using (Watch watch = new Watch(p, Copy))
                {
                    p.StandardInput.Write(script + "\nexit $?\n");
                    p.StandardInput.Close();
                    Task<string> error = p.StandardError.ReadToEndAsync();
                    read(p.StandardOutput.BaseStream);
                    p.WaitForExit();
                    if (p.ExitCode != 0)
                        Log.Add("  exit " + p.ExitCode + ": " + error.Result.Trim());
                    return p.ExitCode == 0 && !watch.Expired;
                }
            }
            catch (Exception e)
            {
                Log.Add("  stream failed: " + e.Message);
                return false;
            }
        }

        /// <summary>True when su gives uid 0.</summary>
        public bool Available()
        {
            // The root manager's prompt: a person who never answers it gets "no root", not a page that waits for ever.
            ShellResult r = Run("id -u", Prompt);
            return r.Ok && r.Output.Trim() == "0";
        }

        static Process Start()
        {
            // Through sh, so su is found the way root managers expect (KernelSU answers the exec, not a file).
            ProcessStartInfo info = new ProcessStartInfo("/system/bin/sh", new[] { "-c", "exec su" })
            {
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false,
            };
            return Process.Start(info);
        }
    }

    /// <summary>The app's log: every command and result, shown on the Logs page.</summary>
    public static class Log
    {
        static readonly System.Collections.Generic.List<string> lines = new System.Collections.Generic.List<string>();

        public static void Add(string line)
        {
            lock (lines)
            {
                lines.Add(DateTime.Now.ToString("HH:mm:ss") + " " + line);
                if (lines.Count > 2000)
                    lines.RemoveRange(0, 500);
            }
        }

        public static string[] All()
        {
            lock (lines)
                return lines.ToArray();
        }

        // The serials of every phone the app has seen in this run (this one, one on the cable, backups' own).
        static readonly System.Collections.Generic.HashSet<string> serials = new System.Collections.Generic.HashSet<string>(StringComparer.Ordinal);

        /// <summary>A phone's serial, to be masked in whatever of the log leaves the app.</summary>
        public static void Serial(string serial)
        {
            if (!string.IsNullOrWhiteSpace(serial))
                lock (lines)
                    serials.Add(serial.Trim());
        }

        /// <summary>The log with every serial seen masked: for a support archive, a saved or a copied log.</summary>
        public static string[] Masked()
        {
            lock (lines)
                return lines.Select(l => Redact.Serials(l, serials)).ToArray();
        }

        /// <summary>Any text from the log (copied from the page) with every serial seen masked.</summary>
        public static string Mask(string text)
        {
            lock (lines)
                return Redact.Serials(text, serials);
        }
    }
}

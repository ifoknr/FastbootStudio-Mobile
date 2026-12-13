using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace FastbootStudio.Mobile.Core
{
    /// <summary>A write job as the journal last saw it.</summary>
    public sealed class JobRecord
    {
        /// <summary>"image", "kernel" or "restore".</summary>
        public string Kind { get; set; }
        public List<string> Partitions { get; set; } = new List<string>();

        /// <summary>The last step it reached ("backup init_boot_a", "write boot_a", "verify boot_a"...).</summary>
        public string At { get; set; }

        /// <summary>The copy it made before it wrote, once it is complete; null before that or without one.</summary>
        public string Backup { get; set; }

        /// <summary>When it started, as the phone's local time ("2026-12-13 10:15:44").</summary>
        public string Started { get; set; }
    }

    /// <summary>
    /// A small record in the app's own storage of the write job running now, updated at each
    /// step and removed when it ends. Android can stop the app in the middle of a job; when
    /// the app starts again and the record is still there, the job never ended, and the record
    /// says where it was and which copy from before puts it back.
    /// </summary>
    public sealed class JobJournal
    {
        // Steps worth keeping: where a job was when it stopped. Other lines (AnyKernel3's own output) are not.
        static readonly string[] Steps = { "backup", "write", "written", "verify", "restore", "install", "done" };
        static readonly object gate = new object();
        readonly string path;
        readonly Func<DateTime> now;

        public JobJournal(string folder, Func<DateTime> now = null)
        {
            path = Path.Combine(folder, "job.json");
            this.now = now ?? (() => DateTime.Now);
        }

        public void Begin(string kind, IEnumerable<string> partitions)
        {
            Save(new JobRecord
            {
                Kind = kind, Partitions = (partitions ?? Enumerable.Empty<string>()).Where(p => !string.IsNullOrEmpty(p)).ToList(),
                At = "start", Started = now().ToString("yyyy-MM-dd HH:mm:ss", System.Globalization.CultureInfo.InvariantCulture),
            });
        }

        /// <summary>A line of the running job's progress: kept when it is a step ("write boot_a"), ignored otherwise.</summary>
        public void Step(string line)
        {
            string first = (line ?? "").Split(' ')[0];
            if (!Steps.Contains(first, StringComparer.Ordinal))
                return;
            Update(r => r.At = line.Length > 120 ? line.Substring(0, 120) : line);
        }

        /// <summary>The copy from before is complete: the one to put back.</summary>
        public void Backup(string name) => Update(r => r.Backup = name);

        /// <summary>The job ended, well or not, with the app still there to say so.</summary>
        public void End()
        {
            lock (gate)
                try { File.Delete(path); } catch (IOException) { }
        }

        /// <summary>The job that has not ended, or null.</summary>
        public JobRecord Read()
        {
            lock (gate)
                try
                {
                    if (!File.Exists(path))
                        return null;
                    JobRecord r = JsonSerializer.Deserialize<JobRecord>(File.ReadAllText(path));
                    return r?.Kind == null ? null : r;
                }
                catch (Exception e) when (e is IOException || e is JsonException)
                {
                    return null;
                }
        }

        void Update(Action<JobRecord> change)
        {
            lock (gate)
            {
                JobRecord r = Read();
                if (r == null)
                    return;
                change(r);
                Save(r);
            }
        }

        void Save(JobRecord r)
        {
            lock (gate)
            {
                // Whole or not at all: written beside, then moved over the old one.
                string tmp = path + ".tmp";
                File.WriteAllText(tmp, JsonSerializer.Serialize(r));
                File.Move(tmp, path, true);
            }
        }
    }
}

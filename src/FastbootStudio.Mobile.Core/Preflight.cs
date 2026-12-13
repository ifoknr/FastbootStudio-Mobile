using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace FastbootStudio.Mobile.Core
{
    /// <summary>What the app knows right before the first write of a session.</summary>
    public sealed class PreflightFacts
    {
        /// <summary>
        /// "image", "kernel", "restore" (this phone, as root), "rollback" (this phone: putting back
        /// the copy the last job took before it wrote), or "otg", "sideload" (another phone on the cable).
        /// </summary>
        public string Kind { get; set; }

        /// <summary>This phone's battery, 0-100, or -1 when unknown.</summary>
        public int Battery { get; set; } = -1;
        public int MinBattery { get; set; }
        public bool Charging { get; set; }

        public bool Root { get; set; }

        /// <summary>This phone's bootloader: true unlocked, false locked, null unknown.</summary>
        public bool? Unlocked { get; set; }

        /// <summary>The setting "back up before every flash".</summary>
        public bool BackupFirst { get; set; }

        /// <summary>The app's own record has a backup from today holding the target partition.</summary>
        public bool BackupToday { get; set; }

        /// <summary>What the automatic backup takes and what is free where backups go; null when unknown.</summary>
        public long? NeedBytes { get; set; }
        public long? FreeBytes { get; set; }

        /// <summary>The phone on the cable: fastboot's "unlocked" ("yes", "no" or null) and its serial.</summary>
        public string OtgUnlocked { get; set; }
        public string OtgSerial { get; set; }

        public bool OtherPhone => Kind == "otg" || Kind == "sideload";

        /// <summary>
        /// Putting back what the last job overwrote: no backup is taken first (it would copy what
        /// failed), so no room is needed for one, and a low battery is a warning the person may
        /// accept rather than a stop, since waiting leaves the phone as the failed job left it.
        /// </summary>
        public bool Rollback => Kind == "rollback";
    }

    public sealed class PreflightItem
    {
        public PreflightItem(string code, string level, params string[] values) { Code = code; Level = level; Values = values; }

        /// <summary>"battery", "root", "bootloader", "backup", "space", "otg-bootloader", "otg-serial".</summary>
        public string Code { get; }

        /// <summary>"pass", "warn" (needs a tick) or "fail" (blocks).</summary>
        public string Level { get; }

        /// <summary>What the page puts in its sentence: a detail code first, then numbers.</summary>
        public string[] Values { get; }
    }

    /// <summary>
    /// The rule for one run of the app, kind by kind (a flash of this phone, a kernel, a
    /// restore, a rollback, a flash or a sideload over the cable): the list is shown before the
    /// first write of that kind, and once it has passed (nothing failed, the warnings ticked) it
    /// is not shown again until the app starts anew, as long as it says nothing new. A failure
    /// always brings it back, and takes the pass away until it is read again; so does a warning
    /// that was not on the list the person accepted (the backup before flashing turned off since).
    /// No write happens before a pass.
    /// </summary>
    public sealed class PreflightSession
    {
        readonly object gate = new object();
        // For each kind that passed: the warnings the person ticked for it.
        readonly Dictionary<string, HashSet<string>> passed = new Dictionary<string, HashSet<string>>(System.StringComparer.Ordinal);

        /// <summary>A warning as the person saw it: its code and its case ("backup:none", "bootloader:unknown").</summary>
        public static string Key(PreflightItem item) => item.Code + ":" + (item.Values.Length > 0 ? item.Values[0] : "");

        /// <summary>
        /// A write of this kind may go ahead: its list passed in this run of the app, nothing on
        /// it fails now, and every warning it shows now was among those accepted.
        /// </summary>
        public bool MayWrite(string kind, IEnumerable<PreflightItem> now)
        {
            lock (gate)
                return Holds(kind, now.ToList());
        }

        bool Holds(string kind, List<PreflightItem> now)
        {
            if (kind == null || !passed.TryGetValue(kind, out HashSet<string> accepted) || Preflight.Blocked(now))
                return false;
            return now.Where(i => i.Level == "warn").All(i => accepted.Contains(Key(i)));
        }

        /// <summary>Whether the list of this kind has to be shown now, for what it says at this moment.</summary>
        public bool Needed(string kind, IEnumerable<PreflightItem> items)
        {
            lock (gate)
            {
                List<PreflightItem> list = items.ToList();
                bool holds = Holds(kind, list);
                if (!holds && kind != null)
                    passed.Remove(kind);
                return !holds;
            }
        }

        /// <summary>
        /// The person read the list of this kind and goes on. False (and no pass) when something
        /// on it fails, or when it has warnings and they were not ticked.
        /// </summary>
        public bool Acknowledge(string kind, IEnumerable<PreflightItem> items, bool warningsAccepted)
        {
            lock (gate)
            {
                if (kind == null)
                    return false;
                List<PreflightItem> list = items.ToList();
                if (Preflight.Blocked(list) || !(Preflight.AllPass(list) || warningsAccepted))
                {
                    passed.Remove(kind);
                    return false;
                }
                passed[kind] = new HashSet<string>(list.Where(i => i.Level == "warn").Select(Key), System.StringComparer.Ordinal);
                return true;
            }
        }
    }

    /// <summary>
    /// The list shown before the first write of a session. It adds to the checks every flash
    /// already gets and replaces none of them: a pass here writes nothing by itself.
    /// </summary>
    public static class Preflight
    {
        public static List<PreflightItem> Evaluate(PreflightFacts f)
        {
            List<PreflightItem> items = new List<PreflightItem>();
            string level = f.Battery.ToString(CultureInfo.InvariantCulture), min = f.MinBattery.ToString(CultureInfo.InvariantCulture);
            string power = f.Charging ? "charging" : "on-battery";
            if (f.Battery < 0)
                items.Add(new PreflightItem("battery", "warn", "unknown", "", min, power));
            else if (f.Battery < f.MinBattery)
                items.Add(new PreflightItem("battery", f.Rollback ? "warn" : "fail", "low", level, min, power));
            else
                items.Add(new PreflightItem("battery", "pass", "ok", level, min, power));

            if (f.OtherPhone)
            {
                // The serial is what every OTG write is tied to.
                items.Add(string.IsNullOrEmpty(f.OtgSerial)
                    ? new PreflightItem("otg-serial", f.Kind == "sideload" ? "warn" : "fail", "none")
                    : new PreflightItem("otg-serial", "pass", "ok", f.OtgSerial));
                if (f.Kind == "otg")
                    items.Add(f.OtgUnlocked == "yes" ? new PreflightItem("otg-bootloader", "pass", "unlocked")
                        : new PreflightItem("otg-bootloader", "warn", f.OtgUnlocked == "no" ? "locked" : "unknown"));
                return items;
            }

            items.Add(f.Root ? new PreflightItem("root", "pass", "ok") : new PreflightItem("root", "fail", "none"));
            items.Add(f.Unlocked == true ? new PreflightItem("bootloader", "pass", "unlocked")
                : new PreflightItem("bootloader", "warn", f.Unlocked == false ? "locked" : "unknown"));

            // Putting back the copy from before: that copy is the backup, and nothing is copied first.
            if (f.Rollback)
            {
                items.Add(new PreflightItem("backup", "pass", "rollback"));
                return items;
            }

            // A backup from today, or one about to be taken by itself; with neither, the person says so with a tick.
            if (f.BackupToday)
                items.Add(new PreflightItem("backup", "pass", "today"));
            else if (f.BackupFirst)
                items.Add(new PreflightItem("backup", "pass", "automatic"));
            else
                items.Add(new PreflightItem("backup", "warn", "none"));

            if (f.BackupFirst)
            {
                // The automatic backup is not optional once it is on: without room for it the write is refused anyway.
                if (f.NeedBytes == null || f.FreeBytes == null)
                    items.Add(new PreflightItem("space", "warn", "unknown"));
                else
                {
                    string need = f.NeedBytes.Value.ToString(CultureInfo.InvariantCulture), free = f.FreeBytes.Value.ToString(CultureInfo.InvariantCulture);
                    items.Add(new PreflightItem("space", f.NeedBytes.Value + RootFlasher.BackupMargin > f.FreeBytes.Value ? "fail" : "pass",
                        f.NeedBytes.Value + RootFlasher.BackupMargin > f.FreeBytes.Value ? "short" : "ok", need, free));
                }
            }
            return items;
        }

        public static bool Blocked(IEnumerable<PreflightItem> items) => items.Any(i => i.Level == "fail");

        public static bool AllPass(IEnumerable<PreflightItem> items) => items.All(i => i.Level == "pass");

        /// <summary>True when a backup's folder name carries this date ("..._20261126-101544").</summary>
        public static bool IsFrom(string backupName, System.DateTime day) =>
            (backupName ?? "").Contains("_" + day.ToString("yyyyMMdd", CultureInfo.InvariantCulture) + "-");
    }
}

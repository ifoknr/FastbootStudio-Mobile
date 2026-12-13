using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json.Nodes;
using Android.Content;
using Android.OS;
using FastbootStudio.Mobile.Core;

namespace FastbootStudio.Mobile.Native
{
    /// <summary>This phone: what it is, its partitions, and the flashing and backups done on it as root.</summary>
    public sealed class Phone
    {
        readonly Context context;
        readonly SuShell su = SuShell.Instance;
        public RootFlasher Flasher { get; }
        public bool Root { get; private set; }
        public DeviceProps Props { get; private set; }
        public List<string> Partitions { get; private set; } = new List<string>();

        public Phone(Context context)
        {
            this.context = context;
            Flasher = new RootFlasher(su);
        }

        public string CacheDir => context.CacheDir.AbsolutePath;

        public PhoneIdentity Identity => Props?.Identity(Partitions.Any(p => FlashTargets.BaseName(p) == "init_boot"));

        /// <summary>Reads the phone again: getprop works without root; partitions, root manager and SELinux need it.</summary>
        public JsonObject Refresh()
        {
            Root = su.Available();
            // Apps cannot read ro.serialno since Android 10; root can, and backups are named by it.
            string props = Root ? su.Run("getprop").Output : "";
            Props = DeviceProps.Parse(props.Length > 0 ? props : Run("getprop"), Java.Lang.JavaSystem.GetProperty("os.version"));
            Partitions = Root ? Flasher.Partitions() : new List<string>();
            string manager = null, selinux = null, kernelArgs = null;
            if (Root)
            {
                manager = su.Run("if [ -x /data/adb/ksud ]; then echo \"KernelSU $(/data/adb/ksud -V 2>/dev/null | cut -d' ' -f2)\"; "
                    + "elif [ -x /data/adb/apd ]; then echo APatch; elif command -v magisk >/dev/null 2>&1; then echo \"Magisk $(magisk -v | cut -d: -f1)\"; fi").Output.Trim();
                selinux = su.Run("getenforce").Output.Trim();
                kernelArgs = su.Run("cat /proc/bootconfig 2>/dev/null; echo; cat /proc/cmdline 2>/dev/null").Output;
            }
            BatteryManager battery = (BatteryManager)context.GetSystemService(Context.BatteryService);
            int level = battery?.GetIntProperty((int)BatteryProperty.Capacity) ?? -1;
            (long total, long free) = InternalStorage();
            string slot = Props.Slot;
            BootState boot = Props.Boot(Root, kernelArgs);
            Unlocked = boot.Unlocked;
            JsonObject o = new JsonObject
            {
                ["root"] = Root, ["rootManager"] = manager, ["selinux"] = selinux,
                ["model"] = Props.Model, ["name"] = Props.Get("ro.product.marketname") ?? Props.Get("ro.product.vendor.marketname"), ["brand"] = Props.Brand, ["codename"] = Props.Device, ["product"] = Props.Product,
                ["serial"] = Props.Serial, ["android"] = Props.Android, ["sdk"] = Props.Sdk, ["patch"] = Props.PatchLevel,
                ["slot"] = slot, ["ab"] = Props.AB, ["dynamic"] = Props.Dynamic, ["platform"] = Props.Platform, ["abi"] = Props.Abi,
                ["vendor"] = Props.Vendor, ["kernel"] = Props.KernelRelease, ["kmi"] = Props.Kmi, ["avb"] = boot.Avb,
                ["unlocked"] = boot.Unlocked, ["bootHidden"] = boot.Hidden, ["battery"] = level,
                ["targets"] = Json.Strings(FlashTargets.Allowed.Where(b => FlashTargets.Resolve(b, slot, Partitions) != null)),
            };
            // This phone's internal storage (the one running the app), not a phone on the OTG cable.
            if (total > 0)
            {
                o["storageUsed"] = (int)Math.Round((total - free) * 100.0 / total);
                o["storageTotal"] = total;
                o["storageFree"] = free;
            }
            // Kept for the support archive, with the serial cut to its last four characters.
            JsonObject masked = (JsonObject)o.DeepClone();
            Log.Serial(Props.Serial);
            masked["serial"] = Redact.Mask(Props.Serial);
            LastDetails = masked.ToJsonString(new System.Text.Json.JsonSerializerOptions { WriteIndented = true });
            return o;
        }

        /// <summary>The size of /data and the bytes still free on it for apps; (0, 0) when it cannot be read.</summary>
        static (long Total, long Free) InternalStorage()
        {
            try
            {
                StatFs fs = new StatFs(Android.OS.Environment.DataDirectory.AbsolutePath);
                long total = fs.TotalBytes, free = Math.Min(fs.AvailableBytes, total);
                return total > 0 && free >= 0 ? (total, free) : (0, 0);
            }
            catch (Exception) { return (0, 0); }
        }

        /// <summary>What the Device page last showed, as text, serial masked.</summary>
        public string LastDetails { get; private set; } = "";

        /// <summary>The bootloader as the last refresh found it: true unlocked, false locked, null unknown.</summary>
        public bool? Unlocked { get; private set; }

        /// <summary>The battery is being charged.</summary>
        public bool Charging => ((BatteryManager)context.GetSystemService(Context.BatteryService))?.IsCharging ?? false;

        /// <summary>A plain command as the app (no root).</summary>
        static string Run(string command)
        {
            try
            {
                using (System.Diagnostics.Process p = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("sh", new[] { "-c", command })
                {
                    RedirectStandardOutput = true, UseShellExecute = false,
                }))
                {
                    string output = p.StandardOutput.ReadToEnd();
                    p.WaitForExit();
                    return output;
                }
            }
            catch (Exception e)
            {
                Log.Add(command + " failed: " + e.Message);
                return "";
            }
        }

        /// <summary>The real partition for a base name on "current" or "other" slot, or null.</summary>
        public string Target(string baseName, bool otherSlot)
        {
            string slot = Props?.Slot;
            if (slot != null && otherSlot)
                slot = slot == "_a" ? "_b" : "_a";
            return FlashTargets.Resolve(baseName, slot, Partitions);
        }

        // ---------------------------------------------------------------- backups

        public List<BackupEntry> Backups()
        {
            if (!Root)
                return new List<BackupEntry>();
            return BackupListing.Parse(su.Run(BackupListing.Script(RootFlasher.BackupRoot)).Output);
        }

        public List<string> Verify(string name)
        {
            if (!BackupListing.IsName(name))
                return null;
            ShellResult r = su.Run("cd " + Sh.Q(RootFlasher.BackupRoot + "/" + name) + " && sha256sum -c SHA256SUMS 2>&1");
            return BackupListing.Failed(r.Output + "\n" + r.Error, r.Ok);
        }

        public bool Delete(string name)
        {
            if (!BackupListing.IsName(name))
                return false;
            return su.Run("rm -rf " + Sh.Q(RootFlasher.BackupRoot + "/" + name)).Ok;
        }

        /// <summary>
        /// Writes a backup folder into <paramref name="archive"/> as one tar: every file in it,
        /// under the folder's name, each streamed from root's "cat" (no tar program is needed on
        /// the phone, and nothing is held in memory). False when a file could not be read whole.
        /// </summary>
        public bool ExportTar(string name, Stream archive)
        {
            if (!BackupListing.IsName(name))
                return false;
            string dir = RootFlasher.BackupRoot + "/" + name;
            ShellResult list = su.Run("cd " + Sh.Q(dir) + " && for f in *; do [ -f \"$f\" ] && echo \"$(stat -c %s \"$f\") $f\"; done; true");
            if (!list.Ok)
                return false;
            int files = 0;
            foreach (string line in Sh.Lines(list.Output))
            {
                int space = line.IndexOf(' ');
                if (space <= 0 || !long.TryParse(line.Substring(0, space), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out long size))
                    return false;
                string file = line.Substring(space + 1);
                if (file.Contains('/') || file.StartsWith(".", StringComparison.Ordinal))
                    continue;
                bool whole = true;
                bool ran = su.Stream("cat " + Sh.Q(dir + "/" + file), s =>
                {
                    try { Tar.WriteFile(archive, name + "/" + file, s, size, DateTime.Now); }
                    catch (EndOfStreamException) { whole = false; }
                });
                if (!ran || !whole)
                    return false;
                files++;
            }
            Tar.WriteEnd(archive);
            return files > 0;
        }

        /// <summary>
        /// Copies one image of a backup, with its SHA256SUMS and backup-info.txt, into the app's
        /// cache, so the check and the flash both use that copy and nothing can change in between.
        /// </summary>
        /// <param name="inUse">The file a running flash reads, if any: its folder is not replaced under it.</param>
        public BackupFolder Fetch(string name, string file, string inUse = null)
        {
            if (!BackupListing.IsName(name) || string.IsNullOrEmpty(file) || file.Contains('/') || file.StartsWith("."))
                return null;
            string local = Path.Combine(CacheDir, "backup", name);
            if (inUse != null && inUse.StartsWith(local + "/", StringComparison.Ordinal))
                throw new BridgeError("busy");
            if (Directory.Exists(local))
                Directory.Delete(local, true);
            string remote = RootFlasher.BackupRoot + "/" + name + "/";
            // The image is copied into the app's cache: refused when it cannot fit there, not cut off half-way.
            ShellResult size = su.Run("stat -c %s " + Sh.Q(remote + file));
            if (size.Ok && long.TryParse(size.Output.Trim(), out long bytes)
                && bytes + RootFlasher.BackupMargin > new Android.OS.StatFs(CacheDir).AvailableBytes)
            {
                Log.Add("fetch " + name + "/" + file + ": " + bytes + " bytes, not enough room in the cache");
                throw new BridgeError("cache-space");
            }
            foreach (string f in new[] { file, "SHA256SUMS", "backup-info.txt" })
                if (!su.CopyOut(remote + f, Path.Combine(local, f)) && f != "backup-info.txt")
                    return null;
            return BackupFolder.Read(local);
        }
    }
}

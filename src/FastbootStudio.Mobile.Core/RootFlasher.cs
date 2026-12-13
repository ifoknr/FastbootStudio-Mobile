using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using FastbootEnhance.Core.Adb;

namespace FastbootStudio.Mobile.Core
{
    /// <summary>What the person agreed to on the warning sheet.</summary>
    public sealed class Consent
    {
        /// <summary>Continue was pressed on a Notice.</summary>
        public bool NoticeAccepted { get; set; }

        /// <summary>The partition name typed on a Warn ("init_boot").</summary>
        public string TypedName { get; set; }

        public bool DeveloperMode { get; set; }
    }

    public sealed class FlashOutcome
    {
        public bool Written { get; internal set; }
        public bool Verified { get; internal set; }

        /// <summary>
        /// The write started: even when it then failed, part of the partition may be the new
        /// image's, so the backup has to go back before the phone restarts.
        /// </summary>
        public bool Touched { get; internal set; }

        /// <summary>The backup of the partition taken before writing, to put it back.</summary>
        public string BackupFolder { get; internal set; }

        public string Error { get; internal set; }
        public List<string> Log { get; } = new List<string>();
    }

    /// <summary>
    /// Writes an image to a partition of this phone as root: checks the consent against the
    /// check result again, backs the partition up in the Fastboot Studio layout, writes with
    /// dd, then reads the partition back and compares its SHA-256 with the file's.
    /// </summary>
    public sealed class RootFlasher
    {
        public static readonly string[] ByNameDirs = { "/dev/block/by-name", "/dev/block/bootdevice/by-name" };
        public const string BackupRoot = "/sdcard/FastbootStudio/Backups";

        readonly IRootShell shell;
        readonly Func<DateTime> now;
        readonly string[] byNameDirs;
        readonly string backupRoot;
        string byName;

        /// <param name="byNameDirs">Where to look for partitions (the phone's by-name folders unless a test says otherwise).</param>
        /// <param name="backupRoot">Where backups go (Backups on the shared storage unless a test says otherwise).</param>
        public RootFlasher(IRootShell shell, Func<DateTime> now = null, string[] byNameDirs = null, string backupRoot = null)
        {
            this.shell = shell;
            this.now = now ?? (() => DateTime.Now);
            this.byNameDirs = byNameDirs ?? ByNameDirs;
            this.backupRoot = backupRoot ?? BackupRoot;
        }

        /// <summary>The by-name folder found by <see cref="Partitions"/>, or null before.</summary>
        public string ByNameDir => byName;

        /// <summary>The by-name folder and the partitions in it.</summary>
        public List<string> Partitions()
        {
            foreach (string dir in byNameDirs)
            {
                ShellResult r = shell.Run("ls " + Sh.Q(dir));
                List<string> names = Sh.Lines(r.Output).Where(Sh.IsPartitionName).ToList();
                if (r.Ok && names.Count > 0)
                {
                    byName = dir;
                    return names;
                }
            }
            return new List<string>();
        }

        /// <summary>Why the last <see cref="Backup"/> returned null, when it is known: "no-space".</summary>
        public string BackupError { get; private set; }

        /// <summary>
        /// The SHA-256s of the last backup this flasher made ("init_boot_a.img" to its hash), as
        /// computed while making it: not read back from the shared storage, where another app
        /// could have changed them since.
        /// </summary>
        public IReadOnlyDictionary<string, string> LastBackupSums { get; private set; }

        /// <summary>Called with the folder and its SHA-256s as soon as a backup is complete and on the medium, before anything is written.</summary>
        public Action<string, IReadOnlyDictionary<string, string>> BackupMade { get; set; }

        /// <summary>
        /// Written data to the medium, then the clean pages dropped: a read after it comes from
        /// the storage, not from memory. Without the rights for it (a test) only the sync happens.
        /// </summary>
        internal const string DropCaches = "sync; { echo 1 > /proc/sys/vm/drop_caches; } 2>/dev/null; ";

        /// <summary>The bytes a backup of these partitions takes, or null when a size cannot be read.</summary>
        public long? BackupBytes(IEnumerable<string> partitions)
        {
            long total = 0;
            foreach (string partition in partitions)
            {
                long? bytes = PartitionBytes(partition);
                if (bytes == null)
                    return null;
                total += bytes.Value;
            }
            return total;
        }

        /// <summary>The free bytes where a folder is (df), or null when it cannot be read.</summary>
        public long? FreeBytes(string folder)
        {
            // Filesystem 1K-blocks Used Available Use% Mounted on (-P keeps it on one line).
            ShellResult r = shell.Run("df -Pk " + Sh.Q(folder) + " | tail -n 1");
            string[] cols = (Sh.Lines(r.Output).LastOrDefault() ?? "").Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            return r.Ok && cols.Length >= 4 && long.TryParse(cols[3], NumberStyles.None, CultureInfo.InvariantCulture, out long kb) ? kb * 1024 : (long?)null;
        }

        /// <summary>Room left beside the images for SHA256SUMS and backup-info.txt.</summary>
        public const long BackupMargin = 1 << 20;

        public long? PartitionBytes(string partition)
        {
            if (!Sh.IsPartitionName(partition) || (byName == null && Partitions().Count == 0))
                return null;
            ShellResult r = shell.Run("blockdev --getsize64 " + Sh.Q(byName + "/" + partition));
            return r.Ok && long.TryParse(r.Output.Trim(), out long bytes) ? bytes : (long?)null;
        }

        /// <summary>
        /// Whether the consent covers the result: never a Block; a Warn needs the base name
        /// typed exactly; a Notice needs Continue. Developer mode only matters for overridable Blocks.
        /// </summary>
        public static bool Allowed(CheckResult check, string partition, Consent consent)
        {
            if (check == null || consent == null || !check.CanFlashFor(consent.DeveloperMode))
                return false;
            switch (check.VerdictFor(consent.DeveloperMode))
            {
                case CheckLevel.Ok: return true;
                case CheckLevel.Notice: return consent.NoticeAccepted;
                case CheckLevel.Warn: return (consent.TypedName ?? "").Trim() == FlashTargets.BaseName(partition);
                default: return false;
            }
        }

        /// <summary>
        /// Flashes <paramref name="imagePath"/> (a copy in the app's own folder, which root can
        /// read) to <paramref name="partition"/> ("init_boot_a").
        /// </summary>
        public FlashOutcome Flash(string imagePath, string partition, CheckResult check, Consent consent, PhoneIdentity phone,
            bool backupFirst = true, bool readBack = true, Action<string> progress = null)
        {
            FlashOutcome outcome = new FlashOutcome();
            void Step(string line) { outcome.Log.Add(line); progress?.Invoke(line); }
            FlashOutcome Fail(string error) { outcome.Error = error; Step("error: " + error); return outcome; }

            if (!FlashTargets.IsAllowed(FlashTargets.BaseName(partition)) || !Sh.IsPartitionName(partition))
                return Fail("not-allowed");
            if (!Allowed(check, partition, consent))
                return Fail("not-confirmed");
            if (!File.Exists(imagePath))
                return Fail("no-file");
            // The file flashed is the file that was checked: hashed again right before writing.
            string sha = Sha256Sums.HashFile(imagePath);
            if (sha != check.Sha256)
                return Fail("file-changed");
            long length = new FileInfo(imagePath).Length;

            List<string> names = Partitions();
            if (!names.Contains(partition))
                return Fail("no-partition");
            string device = byName + "/" + partition;
            long? size = PartitionBytes(partition);
            if (size == null)
                return Fail("no-size");
            if (length > size.Value)
                return Fail("too-big");
            Step("check ok " + Path.GetFileName(imagePath) + " -> " + partition + " sha " + sha);

            if (backupFirst)
            {
                string folder = Backup(new[] { partition }, phone, "before-flash", Step);
                if (folder == null)
                    return Fail(BackupError ?? "backup-failed");
                outcome.BackupFolder = folder;
            }

            Step("write " + partition + " " + length + " bytes");
            outcome.Touched = true;
            ShellResult write = shell.Run("dd if=" + Sh.Q(imagePath) + " of=" + Sh.Q(device) + " bs=4194304 conv=notrunc,fsync && sync");
            if (!write.Ok)
                return Fail("write-failed: " + write.Error.Trim());
            outcome.Written = true;
            Step("written " + partition);

            if (readBack)
            {
                Step("verify " + partition);
                // From the medium, not from what the kernel still holds in memory of the write.
                ShellResult back = shell.Run(DropCaches + "blockdev --flushbufs " + Sh.Q(device) + " 2>/dev/null; head -c "
                    + length.ToString(CultureInfo.InvariantCulture) + " " + Sh.Q(device) + " | sha256sum");
                string got = Sh.Sha(back.Output);
                if (got != sha)
                    return Fail("verify-failed: " + (got ?? "no hash"));
                outcome.Verified = true;
                Step("verify ok " + got);
            }
            Step("done " + partition);
            return outcome;
        }

        /// <summary>
        /// Copies partitions to a new folder under Backups in the layout the Windows app and the
        /// Companion use: a hidden .partial- folder renamed when every image and its hash are in.
        /// Returns the folder, or null.
        /// </summary>
        public string Backup(IEnumerable<string> partitions, PhoneIdentity phone, string set, Action<string> progress = null)
        {
            BackupError = null;
            LastBackupSums = null;
            List<string> names = Partitions();
            string model = Safe(phone?.Model ?? "device"), serial = Safe(phone?.Serial ?? "unknown");
            DateTime stamp = now();
            string partial, final;
            // A folder name is never used twice: "mv" onto a backup made in the same second would
            // put this one inside it. A name that is taken gets the next second.
            for (int attempt = 0; ; attempt++)
            {
                string name = model + "_" + serial + "_" + stamp.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
                partial = backupRoot + "/.partial-" + name;
                final = backupRoot + "/" + name;
                if (shell.Run("[ ! -e " + Sh.Q(final) + " ] && [ ! -e " + Sh.Q(partial) + " ] && mkdir -p " + Sh.Q(partial)).Ok)
                    break;
                if (attempt == 4)
                    return null;
                stamp = stamp.AddSeconds(1);
            }
            partitions = partitions.Where(p => Sh.IsPartitionName(p) && names.Contains(p)).ToList();
            // The images are as big as their partitions: a backup that cannot fit is not started.
            long? need = BackupBytes(partitions), free = FreeBytes(partial);
            if (need.HasValue && free.HasValue && need.Value + BackupMargin > free.Value)
            {
                shell.Run("rm -rf " + Sh.Q(partial));
                BackupError = "no-space";
                progress?.Invoke("backup needs " + need.Value.ToString(CultureInfo.InvariantCulture) + " bytes, free " + free.Value.ToString(CultureInfo.InvariantCulture));
                return null;
            }

            List<string> sums = new List<string>(), table = new List<string>();
            Dictionary<string, string> computed = new Dictionary<string, string>(StringComparer.Ordinal);
            foreach (string partition in partitions)
            {
                if (!Sh.IsPartitionName(partition) || !names.Contains(partition))
                    continue;
                string image = partial + "/" + partition + ".img";
                progress?.Invoke("backup " + partition);
                // fsync: the copy is on the medium before its hash is taken, and so before the partition is overwritten.
                ShellResult copy = shell.Run("dd if=" + Sh.Q(byName + "/" + partition) + " of=" + Sh.Q(image) + " bs=4194304 conv=fsync");
                string sha = copy.Ok ? Sh.Sha(shell.Run(DropCaches + "sha256sum " + Sh.Q(image)).Output) : null;
                ShellResult bytes = shell.Run("stat -c %s " + Sh.Q(image));
                if (sha == null || !bytes.Ok)
                {
                    shell.Run("rm -rf " + Sh.Q(partial));
                    return null;
                }
                sums.Add(sha + "  " + partition + ".img");
                computed[partition + ".img"] = sha;
                table.Add(partition + "\t" + bytes.Output.Trim() + "\t" + sha);
            }
            if (sums.Count == 0)
            {
                shell.Run("rm -rf " + Sh.Q(partial));
                return null;
            }

            string info = "Fastboot Studio backup\n"
                + "date\t" + now().ToString("yyyy-MM-dd HH:mm:ss zzz", CultureInfo.InvariantCulture) + "\n"
                + "serial\t" + (phone?.Serial ?? "") + "\nmodel\t" + (phone?.Model ?? "") + "\nproduct\t" + (phone?.Product ?? "")
                + "\nmode\tmobile\nset\t" + set + "\nsource\t" + byName + "\n\npartition\tbytes\tsha256\n" + string.Join("\n", table) + "\n";
            ShellResult written = shell.Run("printf '%s' " + Sh.Q(string.Join("\n", sums) + "\n") + " > " + Sh.Q(partial + "/SHA256SUMS")
                + " && printf '%s' " + Sh.Q(info) + " > " + Sh.Q(partial + "/backup-info.txt")
                + " && [ ! -e " + Sh.Q(final) + " ] && mv " + Sh.Q(partial) + " " + Sh.Q(final)
                // The lists and the rename are on the medium too before the write that follows.
                + " && sync");
            if (!written.Ok)
            {
                shell.Run("rm -rf " + Sh.Q(partial));
                return null;
            }
            LastBackupSums = computed;
            BackupMade?.Invoke(final, computed);
            progress?.Invoke("backup ok " + final);
            return final;
        }

        static string Safe(string value)
        {
            string s = new string(value.Select(c => char.IsLetterOrDigit(c) || c == '-' ? c : '_').ToArray()).Trim('_');
            return s.Length == 0 ? "unknown" : s;
        }
    }
}

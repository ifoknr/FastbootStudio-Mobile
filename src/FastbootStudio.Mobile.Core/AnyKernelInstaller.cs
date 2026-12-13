using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using FastbootEnhance.Core.Adb;

namespace FastbootStudio.Mobile.Core
{
    public sealed class KernelOutcome
    {
        public bool Installed { get; internal set; }

        /// <summary>True when the boot partition the zip writes is different afterwards.</summary>
        public bool Changed { get; internal set; }

        /// <summary>The installer ran: when it then failed, <see cref="Changed"/> says whether it left the partition changed.</summary>
        public bool Ran { get; internal set; }

        public string BackupFolder { get; internal set; }
        public string Error { get; internal set; }

        /// <summary>The installer's ui_print lines and the app's own steps.</summary>
        public List<string> Log { get; } = new List<string>();
    }

    /// <summary>
    /// Runs an AnyKernel3 zip's installer as root, the way kernel flashing apps do
    /// (update-binary 3 1 zip), after the same consent gate as an image and a backup of the
    /// partitions it may write.
    /// </summary>
    public sealed class AnyKernelInstaller
    {
        public const string DefaultWorkDir = "/data/local/tmp/fbs-ak3";

        readonly IRootShell shell;
        readonly RootFlasher flasher;
        readonly string WorkDir;

        public AnyKernelInstaller(IRootShell shell, RootFlasher flasher, string workDir = null)
        {
            this.shell = shell;
            this.flasher = flasher;
            WorkDir = workDir ?? DefaultWorkDir;
        }

        /// <summary>The name typed on a Warn: the partition the zip writes ("boot" for "auto").</summary>
        public static string TypedNameFor(AnyKernelZip zip)
        {
            string block = zip?.Block;
            return string.IsNullOrEmpty(block) || block == "auto" ? "boot" : FlashTargets.BaseName(block);
        }

        /// <summary>What an AnyKernel3 installer may write, and so what is backed up before it runs.</summary>
        public static readonly IReadOnlyList<string> Writes = new[] { "boot", "init_boot", "vendor_boot", "vendor_kernel_boot", "dtbo" };

        /// <summary>The partitions of <see cref="Writes"/> the phone has, on the active slot (or without one).</summary>
        public static List<string> Touched(ICollection<string> byName, string slot) =>
            Writes.Select(b => byName != null && byName.Contains(b + slot) ? b + slot : byName != null && byName.Contains(b) ? b : null)
                .Where(n => n != null).ToList();

        public KernelOutcome Install(string zipPath, AnyKernelZip zip, Consent consent, PhoneIdentity phone, string slot, bool backupFirst = true, Action<string> progress = null)
        {
            KernelOutcome outcome = new KernelOutcome();
            void Step(string line) { outcome.Log.Add(line); progress?.Invoke(line); }
            KernelOutcome Fail(string error) { outcome.Error = error; Step("error: " + error); return outcome; }

            if (zip == null || !RootFlasher.Allowed(zip.Result, TypedNameFor(zip), consent))
                return Fail("not-confirmed");
            if (!File.Exists(zipPath) || Sha256Sums.HashFile(zipPath) != zip.Sha256)
                return Fail("file-changed");

            List<string> touched = Touched(flasher.Partitions(), slot);
            string target = touched.FirstOrDefault(n => FlashTargets.BaseName(n) == TypedNameFor(zip));
            if (target == null)
                return Fail("no-partition");

            if (backupFirst)
            {
                outcome.BackupFolder = flasher.Backup(touched, phone, "before-kernel", Step);
                if (outcome.BackupFolder == null)
                    return Fail(flasher.BackupError ?? "backup-failed");
            }
            string before = Hash(target);

            Step("install " + Path.GetFileName(zipPath));
            string binary = WorkDir + "/META-INF/com/google/android/update-binary";
            ShellResult run = shell.Run("rm -rf " + Sh.Q(WorkDir) + " && mkdir -p " + Sh.Q(WorkDir) + " && cd " + Sh.Q(WorkDir)
                + " && unzip -o -q " + Sh.Q(zipPath) + " META-INF/com/google/android/update-binary"
                // AnyKernel3 unpacks into $AKHOME, /tmp/anykernel by default, which Android does not have.
                + " && export AKHOME=" + Sh.Q(WorkDir + "/anykernel")
                + " && sh " + Sh.Q(binary) + " 3 1 " + Sh.Q(zipPath) + "; code=$?; cd /; rm -rf " + Sh.Q(WorkDir) + "; exit $code");
            foreach (string line in Sh.Lines(run.Output))
                Step(line.StartsWith("ui_print", StringComparison.Ordinal) ? line.Substring(8).Trim() : line);
            outcome.Ran = true;
            if (!run.Ok)
            {
                // A failure half-way can leave the partition changed: then the backup has to go back.
                outcome.Changed = Differs(before, Hash(target));
                return Fail("install-failed: " + (Sh.Lines(run.Error).LastOrDefault() ?? "exit " + run.ExitCode));
            }
            outcome.Installed = true;
            outcome.Changed = Differs(before, Hash(target));
            Step(outcome.Changed ? "done " + target + " changed" : "done, but " + target + " is unchanged");
            return outcome;
        }

        /// <summary>A partition that could not be hashed, before or after, is not known to be unchanged: it counts as changed.</summary>
        static bool Differs(string before, string after) => before == null || after == null || before != after;

        string Hash(string partition) => Sh.Sha(shell.Run("sha256sum " + Sh.Q(flasher.ByNameDir + "/" + partition)).Output);
    }
}

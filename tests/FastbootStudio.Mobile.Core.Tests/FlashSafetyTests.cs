using System.IO;
using System.Linq;
using Xunit;

namespace FastbootStudio.Mobile.Core.Tests
{
    public class FlashTargetsTests
    {
        [Theory]
        [InlineData("boot", true)]
        [InlineData("init_boot", true)]
        [InlineData("vendor_boot", true)]
        [InlineData("dtbo", true)]
        [InlineData("vbmeta", true)]
        [InlineData("vbmeta_system", true)]
        [InlineData("recovery", true)]
        [InlineData("system", false)]
        [InlineData("super", false)]
        [InlineData("userdata", false)]
        [InlineData("modem", false)]
        [InlineData("persist", false)]
        [InlineData("nvram", false)]
        [InlineData("abl", false)]
        [InlineData("xbl", false)]
        [InlineData("preloader", false)]
        [InlineData("vbmeta_vendor", false)]
        [InlineData("", false)]
        [InlineData(null, false)]
        public void Only_the_listed_partitions_can_be_written(string name, bool allowed)
        {
            Assert.Equal(allowed, FlashTargets.IsAllowed(name));
        }

        [Fact]
        public void Resolve_picks_the_slot_and_refuses_what_the_phone_does_not_have()
        {
            string[] ab = { "boot_a", "boot_b", "init_boot_a", "init_boot_b", "dtbo_a", "dtbo_b", "persist", "modem_a" };
            Assert.Equal("init_boot_a", FlashTargets.Resolve("init_boot", "_a", ab));
            Assert.Equal("boot_b", FlashTargets.Resolve("boot", "_b", ab));
            Assert.Null(FlashTargets.Resolve("vendor_boot", "_a", ab));
            Assert.Null(FlashTargets.Resolve("persist", null, ab));
            Assert.Null(FlashTargets.Resolve("modem", "_a", ab));
            Assert.Null(FlashTargets.Resolve("boot", "_c", ab));
            Assert.Null(FlashTargets.Resolve("boot", null, ab));

            string[] legacy = { "boot", "recovery", "dtbo", "vbmeta" };
            Assert.Equal("recovery", FlashTargets.Resolve("recovery", null, legacy));
            Assert.Equal("boot", FlashTargets.Resolve("boot", null, legacy));
            Assert.Null(FlashTargets.Resolve("init_boot", null, legacy));
        }
    }

    public class BackupCheckTests
    {
        [Fact]
        public void This_phones_backup_with_a_matching_hash_can_be_flashed()
        {
            using Samples s = new Samples();
            BackupFolder backup = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", Samples.BootImage(false)));
            CheckResult r = ImageCheck.FromBackup(backup, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone);
            Assert.Equal(CheckLevel.Ok, r.Verdict);
            Assert.True(r.CanFlash);
            Assert.True(r.Has(CheckCode.HashMatches));
            Assert.True(r.Has(CheckCode.SamePhone));
        }

        [Fact]
        public void Another_phones_backup_is_refused()
        {
            using Samples s = new Samples();
            BackupFolder backup = s.Backup("9f8e7d6c", "Redmi Note 12", "tapas_global", ("init_boot_a.img", Samples.BootImage(false)));
            CheckResult r = ImageCheck.FromBackup(backup, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone);
            Assert.Equal(CheckLevel.Block, r.Verdict);
            Assert.False(r.CanFlash);
            Assert.Contains(r.Items, i => i.Code == CheckCode.OtherPhone && i.Values[0].Contains("9f8e7d6c") && i.Values[1].Contains("a1b2c3d4"));
        }

        [Fact]
        public void A_changed_or_unlisted_image_is_refused()
        {
            using Samples s = new Samples();
            BackupFolder backup = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", Samples.BootImage(false)));
            File.AppendAllText(Path.Combine(backup.Path, "init_boot_a.img"), "x");
            CheckResult changed = ImageCheck.FromBackup(backup, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone);
            Assert.False(changed.CanFlash);
            Assert.True(changed.Has(CheckCode.HashMismatch));

            File.WriteAllBytes(Path.Combine(backup.Path, "boot_a.img"), Samples.BootImage(true));
            CheckResult unlisted = ImageCheck.FromBackup(backup, "boot_a.img", "boot_a", 64 << 20, Samples.Phone);
            Assert.False(unlisted.CanFlash);
            Assert.True(unlisted.Has(CheckCode.HashMissing));
        }

        [Fact]
        public void An_image_goes_only_to_its_own_partition()
        {
            using Samples s = new Samples();
            BackupFolder backup = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", Samples.BootImage(false)));
            CheckResult r = ImageCheck.FromBackup(backup, "init_boot_a.img", "boot_a", 64 << 20, Samples.Phone);
            Assert.False(r.CanFlash);
            Assert.True(r.Has(CheckCode.OtherPartition));
            // The other slot of the same partition is fine.
            Assert.True(ImageCheck.FromBackup(backup, "init_boot_a.img", "init_boot_b", 8 << 20, Samples.Phone).CanFlash);
        }

        [Fact]
        public void A_backup_without_a_serial_is_only_a_notice_when_model_and_product_agree()
        {
            using Samples s = new Samples();
            BackupFolder same = s.Backup("", "Xiaomi 13T Pro", "corot_global", ("dtbo_a.img", Samples.Dtbo()));
            CheckResult r = ImageCheck.FromBackup(same, "dtbo_a.img", "dtbo_a", 8 << 20, Samples.Phone);
            Assert.Equal(CheckLevel.Notice, r.Verdict);
            Assert.True(r.Has(CheckCode.PhoneUnknown));

            BackupFolder other = s.Backup("", "Redmi Note 12", "tapas_global", ("dtbo_a.img", Samples.Dtbo()));
            Assert.False(ImageCheck.FromBackup(other, "dtbo_a.img", "dtbo_a", 8 << 20, Samples.Phone).CanFlash);
        }

        [Fact]
        public void A_forbidden_partition_is_refused_before_anything_is_read()
        {
            using Samples s = new Samples();
            BackupFolder backup = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("persist.img", new byte[4096]));
            CheckResult r = ImageCheck.FromBackup(backup, "persist.img", "persist", 32 << 20, Samples.Phone);
            Assert.False(r.CanFlash);
            Assert.Single(r.Items);
            Assert.Equal(CheckCode.NotAllowed, r.Items[0].Code);
        }
    }

    public class FileCheckTests
    {
        [Fact]
        public void An_outside_file_always_needs_the_name_typed()
        {
            using Samples s = new Samples();
            string patched = s.File("magisk_patched-28100_Xk2.img", Samples.BootImage(false));
            CheckResult r = ImageCheck.FromFile(patched, "init_boot_a", 8 << 20, Samples.Phone);
            Assert.Equal(CheckLevel.Warn, r.Verdict);
            Assert.True(r.CanFlash);
            Assert.True(r.Has(CheckCode.NoFingerprint));
        }

        [Theory]
        [InlineData("init_boot.img", "init_boot")]
        [InlineData("magisk_patched-28100_init_boot_a.img", "init_boot")]
        [InlineData("boot_a.img", "boot")]
        [InlineData("patched_boot.img", "boot")]
        [InlineData("Boot.IMG", "boot")]
        [InlineData("vendor_boot.img", "vendor_boot")]
        [InlineData("vbmeta_system_a.img", "vbmeta_system")]
        [InlineData("vbmeta.img", "vbmeta")]
        [InlineData("vendor_kernel_boot.img", "vendor_kernel_boot")]
        [InlineData("bootloader.img", null)]
        [InlineData("reboot.img", null)]
        [InlineData("magisk_patched-28100_Xk2.img", null)]
        [InlineData(null, null)]
        public void A_file_name_names_a_partition_only_as_a_whole_word(string file, string named)
        {
            Assert.Equal(named, FlashTargets.NamedIn(file));
        }

        [Fact]
        public void A_file_named_for_another_partition_says_so_and_still_needs_the_name()
        {
            using Samples s = new Samples();
            string image = s.File("init_boot.img", Samples.BootImage(true));
            CheckResult boot = ImageCheck.FromFile(image, "boot_a", 16384, Samples.Phone);
            CheckItem item = Assert.Single(boot.Items, i => i.Code == CheckCode.NamedForOtherPartition);
            Assert.Equal(CheckLevel.Warn, item.Level);
            Assert.Equal(new[] { "init_boot", "boot" }, item.Values);
            Assert.NotEqual(CheckLevel.Ok, boot.Verdict);
            Assert.False(RootFlasher.Allowed(boot, "boot_a", new Consent { NoticeAccepted = true }));
            // Named for the partition it goes to, or for none: nothing more is said.
            Assert.DoesNotContain(ImageCheck.FromFile(s.File("boot.img", Samples.BootImage(true)), "boot_a", 16384, Samples.Phone).Items, i => i.Code == CheckCode.NamedForOtherPartition);
            Assert.DoesNotContain(ImageCheck.FromFile(s.File("patched.img", Samples.BootImage(true)), "boot_a", 16384, Samples.Phone).Items, i => i.Code == CheckCode.NamedForOtherPartition);
        }

        [Fact]
        public void A_bootable_image_for_recovery_has_no_boot_once_advice()
        {
            using Samples s = new Samples();
            CheckResult r = ImageCheck.FromFile(s.File("recovery.img", Samples.BootImage(true)), "recovery", 64 << 20, Samples.Phone);
            Assert.DoesNotContain(r.Items, i => i.Code == CheckCode.BootCheck && i.Values.Count > 0 && i.Values[0] == "RecoveryTryFirst");
        }

        [Fact]
        public void The_wrong_kind_of_image_is_refused()
        {
            using Samples s = new Samples();
            Assert.False(ImageCheck.FromFile(s.File("vbmeta.img", Samples.Vbmeta()), "boot_a", 64 << 20, Samples.Phone).CanFlash);
            Assert.False(ImageCheck.FromFile(s.File("dtbo.img", Samples.Dtbo()), "vbmeta_a", 1 << 20, Samples.Phone).CanFlash);
            Assert.False(ImageCheck.FromFile(s.File("junk.img", new byte[8192]), "dtbo_a", 8 << 20, Samples.Phone).CanFlash);
            // A boot image with a kernel has no place in init_boot's slot for boot... and an init_boot has no kernel for boot.
            CheckResult noKernel = ImageCheck.FromFile(s.File("init.img", Samples.BootImage(false)), "boot_a", 64 << 20, Samples.Phone);
            Assert.False(noKernel.CanFlash);
            Assert.True(ImageCheck.FromFile(s.File("v.img", Samples.Vbmeta()), "vbmeta_a", 1 << 20, Samples.Phone).CanFlash);
            Assert.True(ImageCheck.FromFile(s.File("d.img", Samples.Dtbo()), "dtbo_b", 8 << 20, Samples.Phone).CanFlash);
        }

        [Fact]
        public void An_image_bigger_than_the_partition_or_empty_is_refused()
        {
            using Samples s = new Samples();
            Assert.True(ImageCheck.FromFile(s.File("big.img", Samples.Vbmeta()), "vbmeta_a", 1024, Samples.Phone).Has(CheckCode.TooBig));
            Assert.False(ImageCheck.FromFile(s.File("empty.img", new byte[0]), "vbmeta_a", 1 << 20, Samples.Phone).CanFlash);
            Assert.False(ImageCheck.FromFile(Path.Combine(s.Root, "missing.img"), "vbmeta_a", 1 << 20, Samples.Phone).CanFlash);
        }

        [Fact]
        public void A_pasted_hash_refuses_a_different_file_and_confirms_the_same()
        {
            using Samples s = new Samples();
            string path = s.File("d.img", Samples.Dtbo());
            string real = FastbootEnhance.Core.Adb.Sha256Sums.HashFile(path);
            CheckResult wrong = ImageCheck.FromFile(path, "dtbo_a", 8 << 20, Samples.Phone, new string('0', 64));
            Assert.False(wrong.CanFlash);
            Assert.True(wrong.Has(CheckCode.ExpectedHashMismatch));
            CheckResult right = ImageCheck.FromFile(path, "dtbo_a", 8 << 20, Samples.Phone, " " + real.ToUpperInvariant() + " ");
            Assert.True(right.CanFlash);
            Assert.True(right.Has(CheckCode.ExpectedHashMatches));
            Assert.Equal(real, right.Sha256);
        }
    }

    public class AnyKernelTests
    {
        [Fact]
        public void A_zip_for_this_phone_is_read_and_accepted()
        {
            using Samples s = new Samples();
            AnyKernelZip zip = AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript), Samples.Phone);
            Assert.Equal("Kernel v4.2 by dev", zip.KernelString);
            Assert.True(zip.DeviceCheck);
            Assert.Equal(new[] { "corot", "corotin" }, zip.Devices);
            Assert.Equal("boot", zip.Block);
            Assert.True(zip.Result.CanFlash);
            Assert.True(zip.Result.Has(CheckCode.DeviceListed));
            Assert.True(zip.Result.Has(CheckCode.AndroidSupported));
            // No published hash pasted: a light notice, Continue or Cancel.
            Assert.Equal(CheckLevel.Notice, zip.Result.Verdict);
        }

        [Fact]
        public void A_zip_for_another_device_or_android_is_refused()
        {
            using Samples s = new Samples();
            string other = Samples.CorotScript.Replace("device.name1=corot", "device.name1=sweet").Replace("device.name2=corotin", "device.name2=sweetin");
            Assert.True(AnyKernelZip.Inspect(s.AnyKernel(other), Samples.Phone).Result.Has(CheckCode.DeviceNotListed));
            Assert.False(AnyKernelZip.Inspect(s.AnyKernel(other), Samples.Phone).Result.CanFlash);

            string old = Samples.CorotScript.Replace("supported.versions=13 - 15", "supported.versions=11-12");
            Assert.False(AnyKernelZip.Inspect(s.AnyKernel(old), Samples.Phone).Result.CanFlash);
        }

        [Fact]
        public void A_zip_without_device_check_is_only_a_warning()
        {
            using Samples s = new Samples();
            string off = Samples.CorotScript.Replace("do.devicecheck=1", "do.devicecheck=0");
            AnyKernelZip zip = AnyKernelZip.Inspect(s.AnyKernel(off), Samples.Phone);
            Assert.True(zip.Result.Has(CheckCode.DeviceCheckOff));
            Assert.Equal(CheckLevel.Warn, zip.Result.Verdict);
        }

        [Fact]
        public void Not_anykernel_or_unsafe_zips_are_refused()
        {
            using Samples s = new Samples();
            Assert.True(AnyKernelZip.Inspect(s.AnyKernel(null), Samples.Phone).Result.Has(CheckCode.NotAnyKernel));
            Assert.True(AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript, installer: false), Samples.Phone).Result.Has(CheckCode.NotAnyKernel));
            Assert.True(AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript, true, "../../etc/evil"), Samples.Phone).Result.Has(CheckCode.UnsafeZipEntry));
            Assert.True(AnyKernelZip.Inspect(s.File("fake.zip", new byte[] { 1, 2, 3 }), Samples.Phone).Result.Has(CheckCode.NotAnyKernel));
            Assert.False(AnyKernelZip.Inspect(Path.Combine(s.Root, "none.zip"), Samples.Phone).Result.CanFlash);
        }

        [Fact]
        public void A_pasted_hash_that_differs_refuses_the_zip()
        {
            using Samples s = new Samples();
            AnyKernelZip zip = AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript), Samples.Phone, new string('a', 64));
            Assert.False(zip.Result.CanFlash);
            Assert.True(zip.Result.Has(CheckCode.ExpectedHashMismatch));
        }

        [Theory]
        [InlineData("anykernel.sh", true)]
        [InlineData("tools/ak3-core.sh", true)]
        [InlineData("../evil", false)]
        [InlineData("a/../../evil", false)]
        [InlineData("/system/bin/sh", false)]
        [InlineData("C:/x", false)]
        public void Zip_entries_stay_inside_the_folder(string name, bool safe)
        {
            Assert.Equal(safe, AnyKernelZip.SafeEntry(name));
        }
    }

    public class KernelVersionTests
    {
        static PhoneIdentity Running(string release) => new PhoneIdentity
        {
            Serial = "a1b2c3d4", Model = "Xiaomi 13T Pro", Device = "corot", Product = "corot_global",
            AndroidRelease = "14", HasInitBoot = true, KernelRelease = release,
        };

        [Fact]
        public void A_newer_kernel_on_the_same_interface_is_only_a_notice()
        {
            using Samples s = new Samples();
            string path = s.File("boot.img", Samples.BootImage(true, "6.1.162-android14-11-gabcdef"));
            CheckResult r = ImageCheck.FromFile(path, "boot_a", 64 << 20, Running("6.1.75-android14-11-g1234"));
            Assert.Contains(r.Items, i => i.Code == CheckCode.KernelVersionDiffers && i.Level == CheckLevel.Notice
                && i.Values[0] == "6.1.162" && i.Values[1] == "6.1.75");
            Assert.True(r.CanFlash);
            Assert.DoesNotContain(r.Items, i => i.Level == CheckLevel.Block);
        }

        [Fact]
        public void Another_kernel_interface_on_the_same_series_needs_the_name_typed()
        {
            using Samples s = new Samples();
            string path = s.File("boot.img", Samples.BootImage(true, "5.15.123-android14-8-gabcdef"));
            CheckResult r = ImageCheck.FromFile(path, "boot_a", 64 << 20, Running("5.15.104-android13-8-g1234"));
            Assert.Contains(r.Items, i => i.Code == CheckCode.KernelInterfaceDiffers && i.Level == CheckLevel.Warn
                && i.Values[0] == "android14-5.15" && i.Values[1] == "android13-5.15");
            Assert.Equal(CheckLevel.Warn, r.Verdict);
            Assert.True(r.CanFlash);
        }

        [Fact]
        public void Another_kernel_series_is_refused_unless_developer_mode_is_on()
        {
            using Samples s = new Samples();
            string path = s.File("boot.img", Samples.BootImage(true, "5.10.107-android13-4-gabcdef"));
            CheckResult r = ImageCheck.FromFile(path, "boot_a", 64 << 20, Running("6.1.162-android14-5-g58715584"));
            CheckItem item = Assert.Single(r.Items, i => i.Code == CheckCode.KernelSeriesDiffers);
            Assert.Equal(new[] { "5.10.107", "6.1.162", "image" }, item.Values);
            Assert.False(r.CanFlashFor(false));
            Assert.True(r.CanFlashFor(true));
            Assert.Equal(CheckLevel.Warn, r.VerdictFor(true));
        }
    }

    public class DeveloperModeTests
    {
        [Fact]
        public void Developer_mode_lets_a_zip_for_another_device_through_with_the_name_typed()
        {
            using Samples s = new Samples();
            string other = Samples.CorotScript.Replace("device.name1=corot", "device.name1=sweet").Replace("device.name2=corotin", "device.name2=sweetin");
            CheckResult r = AnyKernelZip.Inspect(s.AnyKernel(other), Samples.Phone).Result;
            Assert.False(r.CanFlashFor(false));
            Assert.True(r.CanFlashFor(true));
            Assert.Equal(CheckLevel.Warn, r.VerdictFor(true));
        }

        [Fact]
        public void Developer_mode_never_lets_harmful_or_damaged_files_through()
        {
            using Samples s = new Samples();
            Assert.False(AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript, true, "../../etc/evil"), Samples.Phone).Result.CanFlashFor(true));
            Assert.False(AnyKernelZip.Inspect(s.AnyKernel(null), Samples.Phone).Result.CanFlashFor(true));
            Assert.False(AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript), Samples.Phone, new string('a', 64)).Result.CanFlashFor(true));

            BackupFolder other = s.Backup("9f8e7d6c", "Redmi Note 12", "tapas_global", ("init_boot_a.img", Samples.BootImage(false)));
            Assert.False(ImageCheck.FromBackup(other, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone).CanFlashFor(true));

            BackupFolder mine = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", Samples.BootImage(false)));
            File.AppendAllText(Path.Combine(mine.Path, "init_boot_a.img"), "x");
            Assert.False(ImageCheck.FromBackup(mine, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone).CanFlashFor(true));

            Assert.False(ImageCheck.FromFile(s.File("v.img", Samples.Vbmeta()), "boot_a", 64 << 20, Samples.Phone).CanFlashFor(true));
            Assert.False(ImageCheck.FromFile(s.File("p.img", new byte[4096]), "persist", 32 << 20, Samples.Phone).CanFlashFor(true));
            Assert.False(ImageCheck.FromFile(s.File("big.img", Samples.Vbmeta()), "vbmeta_a", 1024, Samples.Phone).CanFlashFor(true));
        }

        [Fact]
        public void A_custom_rom_codename_is_matched_like_anykernel3_does()
        {
            using Samples s = new Samples();
            PhoneIdentity rom = new PhoneIdentity { Device = "corot_ext", Product = "lineage_corot", AndroidRelease = "14" };
            rom.OtherDeviceNames.Add("corot");
            CheckResult r = AnyKernelZip.Inspect(s.AnyKernel(Samples.CorotScript), rom).Result;
            Assert.True(r.Has(CheckCode.DeviceListed));
            Assert.True(r.CanFlashFor(false));
        }
    }

    public class CheckResultTests
    {
        [Fact]
        public void An_empty_result_never_allows_a_flash()
        {
            CheckResult r = new CheckResult();
            Assert.False(r.CanFlash);
            Assert.Equal(CheckLevel.Block, r.Verdict);
        }
    }
}

namespace FastbootStudio.Mobile.Core.Tests
{
    public class TamperTests
    {
        [Fact]
        public void A_backup_changed_with_its_SHA256SUMS_is_caught_by_the_app_s_own_record()
        {
            using Samples s = new Samples();
            byte[] original = Samples.BootImage(false);
            BackupFolder b = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", original));
            var recorded = new System.Collections.Generic.Dictionary<string, string> { ["init_boot_a.img"] = b.Sums["init_boot_a.img"] };
            Assert.Contains(ImageCheck.FromBackup(b, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone, recorded).Items,
                i => i.Code == CheckCode.RecordedMatches);

            // Another app swaps the image and writes a matching SHA256SUMS.
            byte[] swapped = Samples.BootImage(false);
            swapped[swapped.Length - 1] ^= 0x5A;
            string img = System.IO.Path.Combine(b.Path, "init_boot_a.img");
            System.IO.File.WriteAllBytes(img, swapped);
            System.IO.File.WriteAllText(System.IO.Path.Combine(b.Path, "SHA256SUMS"), FastbootEnhance.Core.Adb.Sha256Sums.HashFile(img) + "  init_boot_a.img\n");
            BackupFolder reread = BackupFolder.Read(b.Path);
            CheckResult r = ImageCheck.FromBackup(reread, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone, recorded);
            Assert.Contains(r.Items, i => i.Code == CheckCode.HashMatches);
            CheckItem t = Assert.Single(r.Items, i => i.Code == CheckCode.BackupTampered);
            Assert.False(t.DeveloperOverride);
            Assert.False(r.CanFlashFor(true));

            // A backup the app did not make has no record: the SHA256SUMS check alone decides.
            Assert.True(ImageCheck.FromBackup(reread, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone).CanFlash);
        }

        [Fact]
        public void A_file_added_to_a_backup_the_app_recorded_is_refused()
        {
            using Samples s = new Samples();
            BackupFolder b = s.Backup("a1b2c3d4", "Xiaomi 13T Pro", "corot_global", ("init_boot_a.img", Samples.BootImage(false)), ("boot_a.img", Samples.BootImage(true)));
            // The app made this backup with init_boot only; boot_a.img and its SHA256SUMS line came later.
            var recorded = new System.Collections.Generic.Dictionary<string, string> { ["init_boot_a.img"] = b.Sums["init_boot_a.img"] };
            CheckResult r = ImageCheck.FromBackup(b, "boot_a.img", "boot_a", 8 << 20, Samples.Phone, recorded);
            Assert.Contains(r.Items, i => i.Code == CheckCode.HashMatches);
            CheckItem added = Assert.Single(r.Items, i => i.Code == CheckCode.NotRecorded);
            Assert.False(added.DeveloperOverride);
            Assert.False(r.CanFlashFor(true));
            Assert.True(ImageCheck.FromBackup(b, "init_boot_a.img", "init_boot_a", 8 << 20, Samples.Phone, recorded).CanFlash);
        }

        [Fact]
        public void A_script_line_too_long_to_read_is_refused()
        {
            ScriptScan.Hit hit = Assert.Single(ScriptScan.Scan("echo " + new string('a', 9000) + "; rm -rf /data\n"));
            Assert.Equal("hidden", hit.Reason);
        }
    }
}

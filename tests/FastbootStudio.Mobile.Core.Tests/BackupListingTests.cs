using System.IO;
using System.Linq;
using Xunit;

namespace FastbootStudio.Mobile.Core.Tests
{
    public class BackupListingTests
    {
        [Fact]
        public void Only_partial_folders_left_alone_for_ten_minutes_are_removed()
        {
            using FilePhone phone = new FilePhone();
            string old = Path.Combine(phone.Backups, ".partial-23078PND5G_a1b2c3d4_20261018-101544");
            string now = Path.Combine(phone.Backups, ".partial-23078PND5G_a1b2c3d4_20261213-101544");
            string done = Path.Combine(phone.Backups, "23078PND5G_a1b2c3d4_20261009-091233");
            foreach (string d in new[] { old, now, done })
            {
                Directory.CreateDirectory(d);
                File.WriteAllText(Path.Combine(d, "boot_a.img"), "x");
            }
            System.DateTime long_ago = System.DateTime.Now.AddMinutes(-30);
            foreach (string f in new[] { Path.Combine(old, "boot_a.img"), Path.Combine(done, "boot_a.img") })
                File.SetLastWriteTime(f, long_ago);
            Directory.SetLastWriteTime(old, long_ago);
            Directory.SetLastWriteTime(done, long_ago);
            // A folder being written now: its image changed a moment ago, the folder itself long ago.
            Directory.SetLastWriteTime(now, long_ago);

            var r = phone.Run(BackupListing.StaleScript(phone.Backups));

            Assert.True(r.Ok);
            Assert.Equal(".partial-23078PND5G_a1b2c3d4_20261018-101544", r.Output.Trim());
            Assert.False(Directory.Exists(old));
            Assert.True(Directory.Exists(now));
            Assert.True(Directory.Exists(done));
        }

        [Fact]
        public void Removing_stale_folders_where_there_are_none_is_fine()
        {
            using FilePhone phone = new FilePhone();
            Assert.True(phone.Run(BackupListing.StaleScript(phone.Backups)).Ok);
            Directory.CreateDirectory(phone.Backups);
            var r = phone.Run(BackupListing.StaleScript(phone.Backups));
            Assert.True(r.Ok);
            Assert.Equal("", r.Output.Trim());
        }

        [Fact]
        public void The_listing_script_finds_finished_backups_newest_first()
        {
            using FilePhone phone = new FilePhone();
            using Samples s = new Samples();
            string root = phone.Backups;
            Directory.CreateDirectory(root);
            void Make(string name, string serial, string model, string mode = "mobile")
            {
                string d = Path.Combine(root, name);
                Directory.CreateDirectory(d);
                File.WriteAllBytes(Path.Combine(d, "boot_a.img"), new byte[2048]);
                File.WriteAllText(Path.Combine(d, "SHA256SUMS"), FastbootEnhance.Core.Adb.Sha256Sums.HashFile(Path.Combine(d, "boot_a.img")) + "  boot_a.img\n");
                File.WriteAllText(Path.Combine(d, "backup-info.txt"), "Fastboot Studio backup\ndate\t2026-10-15\nserial\t" + serial + "\nmodel\t" + model + "\nproduct\tcorot_global\nmode\t" + mode + "\nset\tboot\n\npartition\tbytes\tsha256\n");
            }
            Make("Xiaomi_13T_Pro_a1b2c3d4_20261009-091233", "a1b2c3d4", "Xiaomi 13T Pro");
            Make("Xiaomi_13T_Pro_a1b2c3d4_20261015-221804", "a1b2c3d4", "Xiaomi 13T Pro", "companion");
            Make("Redmi_Note_12_9f8e7d6c_20260830-120501", "9f8e7d6c", "Redmi Note 12");
            Make(".partial-Xiaomi_13T_Pro_a1b2c3d4_20261018-101544", "a1b2c3d4", "Xiaomi 13T Pro");

            var list = BackupListing.Parse(phone.Run(BackupListing.Script(root)).Output);
            Assert.Equal(new[] { "Xiaomi_13T_Pro_a1b2c3d4_20261015-221804", "Xiaomi_13T_Pro_a1b2c3d4_20261009-091233", "Redmi_Note_12_9f8e7d6c_20260830-120501" },
                list.Select(b => b.Name));
            Assert.True(list[0].IsFrom(Samples.Phone));
            Assert.False(list[2].IsFrom(Samples.Phone));
            Assert.Single(list[0].Sums);
            Assert.Equal("companion", list[0].Mode);
            Assert.Equal("mobile", list[1].Mode);
            Assert.Equal("boot", list[0].Set);
            Assert.True(list[0].Kb > 0);

            File.AppendAllText(Path.Combine(root, list[1].Name, "boot_a.img"), "x");
            string check = phone.Run("cd " + Sh.Q(Path.Combine(root, list[1].Name)) + " && sha256sum -c SHA256SUMS 2>&1").Output;
            Assert.Equal(new[] { "boot_a.img" }, BackupListing.Failed(check));
        }

        [Fact]
        public void Lines_inside_a_backup_s_files_never_pass_for_the_listing_s_markers()
        {
            using FilePhone phone = new FilePhone();
            string root = phone.Backups;
            string d = Path.Combine(root, "Xiaomi_13T_Pro_a1b2c3d4_20261009-091233");
            Directory.CreateDirectory(d);
            File.WriteAllBytes(Path.Combine(d, "boot_a.img"), new byte[2048]);
            string sha = FastbootEnhance.Core.Adb.Sha256Sums.HashFile(Path.Combine(d, "boot_a.img"));
            // SHA256SUMS and backup-info.txt hold lines that look like the script's own markers.
            File.WriteAllText(Path.Combine(d, "SHA256SUMS"), sha + "  boot_a.img\n@@kb 1\n@@name Fake_a1b2c3d4_20991231-000000\n" + new string('e', 64) + "  init_boot_a.img\n");
            File.WriteAllText(Path.Combine(d, "backup-info.txt"), "Fastboot Studio backup\nserial\ta1b2c3d4\n@@sums\n" + new string('f', 64) + "  dtbo_a.img\nmodel\tXiaomi 13T Pro\n");

            var list = BackupListing.Parse(phone.Run(BackupListing.Script(root)).Output);
            BackupEntry e = Assert.Single(list);
            Assert.Equal("Xiaomi_13T_Pro_a1b2c3d4_20261009-091233", e.Name);
            Assert.Equal("a1b2c3d4", e.Serial);
            Assert.Equal("Xiaomi 13T Pro", e.Model);
            Assert.Equal(new[] { "boot_a.img", "init_boot_a.img" }, e.Sums.Keys.OrderBy(k => k));
            Assert.Equal(sha, e.Sums["boot_a.img"]);
            Assert.True(e.Kb > 1);

            // Output that does not come from the script's own echo is ignored, whatever it says.
            BackupEntry bare = Assert.Single(BackupListing.Parse("@@name X_20261009-091233\nserial\ta1b2c3d4\n@@sums\n" + sha + "  boot_a.img\n@@kb 4\n"));
            Assert.Null(bare.Serial);
            Assert.Empty(bare.Sums);
        }

        [Fact]
        public void A_check_that_could_not_run_is_never_verified()
        {
            Assert.Equal(new[] { "SHA256SUMS" }, BackupListing.Failed("sha256sum: SHA256SUMS: No such file or directory\n", false));
            Assert.Equal(new[] { "SHA256SUMS" }, BackupListing.Failed("", true));
            Assert.Empty(BackupListing.Failed("boot_a.img: OK\n", true));
            Assert.Equal(new[] { "boot_a.img" }, BackupListing.Failed("boot_a.img: FAILED\ninit_boot_a.img: OK\n", false));
        }

        [Fact]
        public void A_backup_is_also_compared_with_the_app_s_own_record()
        {
            var recorded = new System.Collections.Generic.Dictionary<string, string> { ["boot_a.img"] = new string('a', 64), ["dtbo_a.img"] = new string('b', 64) };
            var same = new System.Collections.Generic.Dictionary<string, string> { ["boot_a.img"] = new string('A', 64), ["dtbo_a.img"] = new string('b', 64), ["extra.img"] = new string('c', 64) };
            Assert.Empty(BackupListing.NotAsRecorded(same, recorded));
            var swapped = new System.Collections.Generic.Dictionary<string, string> { ["boot_a.img"] = new string('f', 64) };
            Assert.Equal(new[] { "boot_a.img", "dtbo_a.img" }, BackupListing.NotAsRecorded(swapped, recorded));
            Assert.Equal(2, BackupListing.NotAsRecorded(null, recorded).Count);
            Assert.Empty(BackupListing.NotAsRecorded(swapped, null));
        }

        [Theory]
        [InlineData("Xiaomi_13T_Pro_a1b2c3d4_20261015-221804", true)]
        [InlineData(".partial-x", false)]
        [InlineData("../x", false)]
        [InlineData("a/b", false)]
        [InlineData("", false)]
        [InlineData("x_20261015-221804\n@@name y", false)]
        [InlineData("x\r", false)]
        public void Only_plain_folder_names_are_acted_on(string name, bool ok) => Assert.Equal(ok, BackupListing.IsName(name));
    }
}

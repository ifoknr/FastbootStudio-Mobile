using System;
using System.IO;
using FastbootStudio.Mobile.Core;
using Xunit;

namespace FastbootStudio.Mobile.Core.Tests
{
    public class JobJournalTests : IDisposable
    {
        readonly string folder = Path.Combine(Path.GetTempPath(), "fbsm-journal-" + Guid.NewGuid().ToString("N"));

        public JobJournalTests() => Directory.CreateDirectory(folder);

        public void Dispose()
        {
            try { Directory.Delete(folder, true); } catch (IOException) { }
        }

        JobJournal Journal() => new JobJournal(folder, () => new DateTime(2026, 12, 13, 10, 15, 44));

        [Fact]
        public void A_job_that_did_not_end_is_read_back_with_its_last_step_and_its_copy()
        {
            JobJournal j = Journal();
            j.Begin("restore", new[] { "boot_a", "dtbo_a" });
            j.Step("backup boot_a");
            j.Backup("23078PND5G_a1b2c3d4_20261213-101544");
            j.Step("restore 2/2 dtbo_a");
            j.Step("write dtbo_a 8388608 bytes");
            j.Step("AnyKernel3 by osm0sis");

            // As the app finds it when it starts again: another instance, the same folder.
            JobRecord r = new JobJournal(folder).Read();
            Assert.Equal("restore", r.Kind);
            Assert.Equal(new[] { "boot_a", "dtbo_a" }, r.Partitions);
            Assert.Equal("write dtbo_a 8388608 bytes", r.At);
            Assert.Equal("23078PND5G_a1b2c3d4_20261213-101544", r.Backup);
            Assert.Equal("2026-12-13 10:15:44", r.Started);
        }

        [Fact]
        public void A_job_that_ended_leaves_nothing()
        {
            JobJournal j = Journal();
            j.Begin("image", new[] { "init_boot_a" });
            j.Step("write init_boot_a 8388608 bytes");
            j.End();
            Assert.Null(j.Read());
            Assert.Empty(Directory.GetFiles(folder));
        }

        [Fact]
        public void Steps_and_a_copy_without_a_job_are_ignored()
        {
            JobJournal j = Journal();
            j.Step("write boot_a 1 bytes");
            j.Backup("x");
            Assert.Null(j.Read());
        }

        [Fact]
        public void A_new_job_replaces_the_record_of_an_old_one()
        {
            JobJournal j = Journal();
            j.Begin("kernel", new[] { "boot" });
            j.Backup("old");
            j.Begin("image", new[] { "boot_a" });
            JobRecord r = j.Read();
            Assert.Equal("image", r.Kind);
            Assert.Null(r.Backup);
            Assert.Equal("start", r.At);
        }

        [Fact]
        public void A_damaged_record_reads_as_none()
        {
            File.WriteAllText(Path.Combine(folder, "job.json"), "{\"Kind\":");
            Assert.Null(Journal().Read());
        }
    }
}

using FastbootStudio.Mobile.Core;
using Xunit;

namespace FastbootStudio.Mobile.Core.Tests
{
    public class RollbackTests
    {
        [Fact]
        public void The_copy_a_job_made_is_the_one_a_rollback_puts_back()
        {
            Assert.Equal("new", Rollback.After("old", "new", wrote: true));
            Assert.Equal("new", Rollback.After(null, "new", wrote: false));
        }

        [Fact]
        public void A_job_that_wrote_without_a_copy_leaves_nothing_to_roll_back_to()
        {
            Assert.Null(Rollback.After("old", null, wrote: true));
        }

        [Fact]
        public void A_job_that_wrote_nothing_keeps_the_copy_from_before()
        {
            Assert.Equal("old", Rollback.After("old", null, wrote: false));
        }

        [Fact]
        public void Only_that_copy_is_a_rollback()
        {
            Assert.True(Rollback.Is("2026-12-13_10-00-00_before-flash", "2026-12-13_10-00-00_before-flash"));
            Assert.False(Rollback.Is("2026-12-12_10-00-00_boot", "2026-12-13_10-00-00_before-flash"));
            Assert.False(Rollback.Is("x", null));
            Assert.False(Rollback.Is(null, null));
        }
    }
}

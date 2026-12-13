using FastbootStudio.Mobile.Core;
using Xunit;

namespace FastbootStudio.Mobile.Core.Tests
{
    public class RedactTests
    {
        [Fact]
        public void Every_serial_is_masked_wherever_it_stands()
        {
            string log = "10:15:44 device a1b2c3d4e5 product corot\n10:15:50 backup ok /sdcard/FastbootStudio/Backups/23078PND5G_a1b2c3d4e5_20261213-101544\n"
                + "10:16:02 otg: open 9f8e7d6c product sweet";
            string masked = Redact.Serials(log, new[] { "a1b2c3d4e5", "9f8e7d6c" });
            Assert.DoesNotContain("a1b2c3d4e5", masked);
            Assert.DoesNotContain("9f8e7d6c", masked);
            Assert.Contains("device ******d4e5 product corot", masked);
            Assert.Contains("23078PND5G_******d4e5_20261213", masked);
            Assert.Contains("otg: open ****7d6c", masked);
        }

        [Fact]
        public void A_serial_inside_another_is_masked_with_the_longer_one()
        {
            Assert.Equal("********5678 / ****5678", Redact.Serials("ABCD12345678 / 12345678", new[] { "12345678", "ABCD12345678" }));
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("abc")]
        [InlineData("unknown")]
        [InlineData("   ")]
        public void What_is_no_serial_is_left_alone(string serial)
        {
            Assert.Equal("serial unknown abc", Redact.Serials("serial unknown abc", new[] { serial }));
        }

        [Fact]
        public void No_text_or_no_serials_changes_nothing()
        {
            Assert.Null(Redact.Serials(null, new[] { "a1b2c3d4" }));
            Assert.Equal("x a1b2c3d4", Redact.Serials("x a1b2c3d4", null));
            Assert.Equal("****", Redact.Mask("abcd"));
            Assert.Equal("****c3d4", Redact.Mask("a1b2c3d4"));
        }
    }
}

using System;
using System.Collections.Generic;
using System.Linq;

namespace FastbootStudio.Mobile.Core
{
    /// <summary>Hides the serials of phones in text that leaves the app (a support archive, a saved or copied log).</summary>
    public static class Redact
    {
        /// <summary>"a1b2c3d4e5" is "******d4e5": the last four stay, so two phones can still be told apart.</summary>
        public static string Mask(string serial)
        {
            serial = serial ?? "";
            return serial.Length > 4 ? new string('*', serial.Length - 4) + serial.Substring(serial.Length - 4) : new string('*', serial.Length);
        }

        /// <summary>
        /// Every serial in <paramref name="text"/> masked, wherever it stands (a backup's name
        /// holds it too). Values too short to be a serial, or that are no serial ("unknown"), are left alone.
        /// </summary>
        public static string Serials(string text, IEnumerable<string> serials)
        {
            if (string.IsNullOrEmpty(text) || serials == null)
                return text;
            // Longest first: one serial that holds another is masked whole.
            foreach (string s in serials.Where(IsSerial).Distinct(StringComparer.Ordinal).OrderByDescending(s => s.Length))
                text = text.Replace(s, Mask(s), StringComparison.Ordinal);
            return text;
        }

        static bool IsSerial(string s) =>
            !string.IsNullOrWhiteSpace(s) && s.Length >= 4 && !s.Equals("unknown", StringComparison.OrdinalIgnoreCase) && s.All(c => !char.IsWhiteSpace(c) && c != '*');
    }
}

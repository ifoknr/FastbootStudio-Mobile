namespace FastbootStudio.Mobile.Core
{
    /// <summary>
    /// Putting back the copy the last write job made just before it wrote is a rollback: it
    /// undoes that job, so it makes no backup of its own (the partition now holds what was just
    /// written, maybe half of it) and a battery under the minimum is a warning to accept, not a
    /// refusal. Any other backup put back is an ordinary write with every guard.
    /// </summary>
    public static class Rollback
    {
        /// <summary>
        /// The backup a rollback puts back after a write job: the one the job made; none when
        /// it wrote without making one (the older copy no longer undoes the last change); the
        /// one before when it wrote nothing.
        /// </summary>
        public static string After(string before, string made, bool wrote)
        {
            if (made != null)
                return made;
            return wrote ? null : before;
        }

        /// <summary>Whether putting back <paramref name="backupName"/> undoes the last write job.</summary>
        public static bool Is(string backupName, string last)
        {
            return last != null && backupName == last;
        }
    }
}

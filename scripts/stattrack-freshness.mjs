/**
 * StatTrack's data refreshes from a daily job on Kirk's Mac, and a failed run only shows in a
 * local log. This catches a refresh that has stopped: the newest game in the data falls behind.
 *
 * The dashboard shows regular-season games only, so there is nothing to check from mid-April
 * (playoffs, then the offseason) until a week into the next season in late October.
 */
export function maxGameAgeDays(now) {
  const month = now.getUTCMonth() + 1
  const day = now.getUTCDate()
  if ((month === 4 && day >= 15) || (month >= 5 && month <= 9) || (month === 10 && day < 28)) return null
  // The All-Star break leaves about a week with no games in mid-February.
  if (month === 2 && day >= 10 && day <= 24) return 9
  // Ten leading scorers on different teams play nearly every day, and the monitor can run
  // before that morning's capture, so a day or two of lag is normal.
  return 4
}

/** Error string, or null when the newest game is recent enough (meta.json's last_game_date). */
export function checkStatTrackFreshness(meta, now = new Date()) {
  const newest = Date.parse(`${meta?.last_game_date}T00:00:00Z`)
  if (Number.isNaN(newest)) return "meta.json has no valid last_game_date"
  const limit = maxGameAgeDays(now)
  if (limit === null) return null
  const ageDays = Math.floor((now.getTime() - newest) / 86_400_000)
  return ageDays > limit
    ? `Newest game is ${meta.last_game_date}, ${ageDays} days ago (limit ${limit}). The daily refresh on the Mac has likely failed: see ~/Library/Logs/StatTrack-refresh.log`
    : null
}

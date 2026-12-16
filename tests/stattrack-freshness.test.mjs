import assert from "node:assert/strict"
import test from "node:test"
import { checkStatTrackFreshness, maxGameAgeDays } from "../scripts/stattrack-freshness.mjs"

const at = (iso) => new Date(`${iso}T10:00:00Z`)

test("in season, a game up to 4 days old passes and an older one fails", () => {
  assert.equal(checkStatTrackFreshness({ last_game_date: "2026-12-13" }, at("2026-12-16")), null)
  assert.equal(checkStatTrackFreshness({ last_game_date: "2026-12-13" }, at("2026-12-17")), null)
  assert.match(checkStatTrackFreshness({ last_game_date: "2026-12-13" }, at("2026-12-18")), /5 days ago \(limit 4\)/)
})

test("the All-Star break allows 9 days", () => {
  assert.equal(maxGameAgeDays(at("2027-02-17")), 9)
  assert.equal(checkStatTrackFreshness({ last_game_date: "2027-02-11" }, at("2027-02-18")), null)
  assert.match(checkStatTrackFreshness({ last_game_date: "2027-02-11" }, at("2027-02-21")), /limit 9/)
})

test("no check from mid-April to late October", () => {
  for (const day of ["2027-04-15", "2027-06-30", "2027-10-27"]) {
    assert.equal(maxGameAgeDays(at(day)), null)
    assert.equal(checkStatTrackFreshness({ last_game_date: "2027-04-11" }, at(day)), null)
  }
  assert.equal(maxGameAgeDays(at("2027-10-28")), 4)
  assert.equal(maxGameAgeDays(at("2027-04-14")), 4)
})

test("a missing or malformed date fails, even out of season", () => {
  for (const meta of [{}, null, { last_game_date: "soon" }]) {
    assert.match(checkStatTrackFreshness(meta, at("2027-07-01")), /no valid last_game_date/)
  }
})

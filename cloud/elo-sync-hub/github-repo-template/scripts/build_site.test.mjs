// node --test "cloud/elo-sync-hub/github-repo-template/scripts/*.test.mjs"
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { buildSite, clubDetail, clubSummary, combinedList, driverMatcher, raceData } from "./build_site.mjs";

const ratings = (over = {}) => ({
  schema_version: 1,
  generated_at: 100,
  received_at: 200,
  club: { name: "Basement Raceway", location: "Ohio" },
  race_count: 12,
  drivers: [
    { key: "b", display: "Bobby", position: 2, rating: 1500, races: 3, provisional: true, history: [[1, 1500]] },
    { key: "a", display: "Ally", position: 1, rating: 1600, races: 9, wins: 4, podiums: 7, history: [[1, 1600]] },
  ],
  recent_races: [
    { name: "Club Night", track: "Oval", date: 300, drivers: 4, podium: ["Ally", "Bobby", "C"] },
    { name: "Sprint", track: "Oval", date: 250, drivers: 3, podium: ["Ally"] },
  ],
  ...over,
});

describe("build_site", () => {
  it("keeps the app's numbers and order", () => {
    const d = clubDetail("basement-1", ratings(), { name: "Old name" });
    assert.equal(d.name, "Basement Raceway", "the snapshot's club name wins");
    assert.deepEqual(
      d.leaderboard.map((x) => [x.position, x.display, x.rating]),
      [
        [1, "Ally", 1600],
        [2, "Bobby", 1500],
      ],
    );
    assert.deepEqual(d.tracks, ["Oval"]);
    assert.equal(d.race_count, 12);
    assert.equal(d.updated_at, 200);
  });

  it("skips a club that hasn't sent ratings", () => {
    assert.equal(clubDetail("x", null, { name: "X" }), null);
  });

  it("sums a club up for its card", () => {
    const s = clubSummary(clubDetail("basement-1", ratings(), null));
    assert.equal(s.drivers, 2);
    assert.equal(s.races, 12);
    assert.equal(s.tracks, 1);
    assert.equal(s.last_race_at, 300);
    assert.deepEqual(s.leader, { display: "Ally", rating: 1600 });
  });

  it("adds the top 3, races per week and races in the last 30 days to the card", () => {
    const DAY = 86400000;
    const now = Date.now();
    const t1 = now - 2 * DAY; // this week
    const t2 = now - 9 * DAY; // last week
    const t3 = now - 60 * DAY; // too old for the 30 days, but inside the 12 weeks
    const s = clubSummary(
      clubDetail(
        "basement-1",
        ratings({
          recent_races: [],
          drivers: [
            {
              key: "a",
              display: "Ally",
              position: 1,
              rating: 1600,
              races: 3,
              history: [
                [t3, 1510],
                [t2, 1560],
                [t1, 1600],
              ],
            },
            {
              key: "b",
              display: "Bobby",
              position: 2,
              rating: 1550,
              races: 2,
              history: [
                [t2, 1540],
                [t1, 1550],
              ],
            },
            { key: "c", display: "Cat", position: 3, rating: 1500, races: 1, history: [[t1, 1500]] },
            { key: "d", display: "Dee", position: 4, rating: 1450, races: 1, history: [[t3, 1450]] },
          ],
        }),
        null,
      ),
    );
    assert.deepEqual(
      s.top3.map((d) => d.display),
      ["Ally", "Bobby", "Cat"],
    );
    assert.equal(s.weeks.length, 12);
    const counts = s.weeks.map((w) => w[1]);
    assert.equal(counts[11], 1, "the race 2 days ago is in the last week");
    assert.equal(counts[10], 1, "the race 9 days ago is in the week before");
    assert.equal(
      counts.reduce((a, b) => a + b, 0),
      3,
      "the race 60 days ago is in the 12 weeks too (8.5 weeks back)",
    );
    assert.equal(s.races_30d, 2, "two races in the last 30 days; races share a moment, so each counts once");
  });

  it("lists settled drivers of all clubs, best first", () => {
    const list = combinedList([
      clubDetail("a", ratings(), null),
      clubDetail(
        "b",
        ratings({
          club: { name: "Delta" },
          drivers: [{ key: "z", display: "Zed", position: 1, rating: 1700, races: 8 }],
        }),
        null,
      ),
    ]);
    assert.deepEqual(
      list.map((d) => [d.position, d.display, d.club_name]),
      [
        [1, "Zed", "Delta"],
        [2, "Ally", "Basement Raceway"],
      ],
    );
  });

  it("writes the website's data files", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-site-"));
    fs.mkdirSync(path.join(root, "clubs", "basement-1"), { recursive: true });
    fs.writeFileSync(path.join(root, "clubs", "basement-1", "ratings.json"), JSON.stringify(ratings()));
    fs.mkdirSync(path.join(root, "clubs", "races-only"), { recursive: true });
    const { clubs } = buildSite(root);
    assert.equal(clubs, 1);
    const site = JSON.parse(fs.readFileSync(path.join(root, "docs", "data", "site.json"), "utf8"));
    assert.equal(site.totals.drivers, 2);
    assert.equal(typeof site.totals.races_30d, "number");
    assert.ok(fs.existsSync(path.join(root, "docs", "data", "clubs", "basement-1.json")));
    assert.ok(fs.existsSync(path.join(root, "docs", "data", "combined.json")));
  });
});

// ---------- race data (#1328) ----------
const U_ALLY = "AAAAAAAA-1111-4111-8111-111111111111";
const U_BOB = "bbbbbbbb-2222-4222-8222-222222222222";
const withIds = () =>
  ratings({
    drivers: [
      { key: "a", display: "Ally", position: 1, rating: 1600, races: 9, uids: [U_ALLY.toLowerCase()], history: [] },
      { key: "b", display: "Bobby", position: 2, rating: 1500, races: 3, history: [] },
    ],
  });
const entry = (uid, nickname, rank, stats, car) => ({ uid, name: nickname + " Full", nickname, rank, kind: "driver", stats, car });
const race = (fp, t, over = {}) => ({
  fingerprint: fp,
  timestamp: t,
  race_name: "Club Night " + fp,
  stats_version: 1,
  track: { name: "Oval", lane_lengths_ft: [50, 50] },
  entries: [
    entry(U_ALLY, "Ally", 1, { laps: 40, time_ms: 160000, best_ms: 3900, laps_led: 30, consistency: 98, reaction_ms: 200, lane_laps: [20, 20], lane_best_ms: [3900, 3950] }, { uid: "car-1", name: "Audi R8", class: "GT3" }),
    entry(U_BOB, "Bobby", 2, { laps: 38, time_ms: 160000, best_ms: 4100, laps_led: 8, consistency: 96, reaction_ms: 300, lane_laps: [19, 19], lane_best_ms: [4150, 4100] }, { uid: "car-2", name: "Porsche 962C" }),
  ],
  ...over,
});

describe("race data", () => {
  it("finds a race's driver by global id first, then by nickname", () => {
    const match = driverMatcher(withIds());
    assert.equal(match({ uid: U_ALLY, nickname: "Someone else" }).key, "a", "ids match whatever their case");
    assert.equal(match({ uid: U_BOB, nickname: "bobby " }).key, "b", "an older snapshot without ids: by nickname");
    assert.equal(match({ uid: "nobody", nickname: "Zed" }), null);
  });

  it("has nothing to show without race data", () => {
    assert.equal(raceData([], withIds()), null);
    assert.equal(raceData([race("r1", 1, { stats_version: undefined })], withIds()), null, "races from an older app");
  });

  it("adds up the club's laps, records and cars", () => {
    const { summary } = raceData([race("r1", 1), race("r2", 2)], withIds());
    assert.equal(summary.races, 2);
    assert.equal(summary.laps, 156);
    assert.equal(summary.time_ms, 640000);
    assert.deepEqual(
      { ms: summary.fastest.ms, key: summary.fastest.key, car: summary.fastest.car, track: summary.fastest.track },
      { ms: 3900, key: "a", car: "Audi R8", track: "Oval" },
    );
    assert.deepEqual(summary.tracks[0].lanes.map((l) => [l.lane, l.ms, l.key]), [[0, 3900, "a"], [1, 3950, "a"]]);
    assert.deepEqual(summary.cars.map((c) => [c.name, c.races]), [["Audi R8", 2], ["Porsche 962C", 2]]);
    assert.equal(summary.most_laps[0].key, "a");
    assert.equal(summary.reaction.length, 0, "only drivers with 3 races or more");
    const three = raceData([race("r1", 1), race("r2", 2), race("r3", 3)], withIds()).summary;
    assert.deepEqual(three.reaction.map((x) => [x.key, x.value]), [["a", 200], ["b", 300]], "the quickest starter first");
    assert.deepEqual(three.consistency.map((x) => x.key), ["a", "b"], "the steadiest first");
    assert.equal(summary.races_with_laps, 0);
    assert.equal(summary.recent[0].fp, "r2", "newest race first");
    assert.deepEqual(summary.recent[0].podium.map((p) => p.display), ["Ally", "Bobby"]);
  });

  it("works out each driver's numbers", () => {
    const { drivers } = raceData([race("r1", 1), race("r2", 2)], withIds());
    const a = drivers.a;
    assert.equal(a.races, 2);
    assert.equal(a.laps, 80);
    assert.equal(a.laps_led, 60);
    assert.equal(a.consistency, 98);
    assert.equal(a.reaction_ms, 200);
    assert.deepEqual(a.best, { ms: 3900, date: 1, track: "Oval", car: "Audi R8" });
    assert.deepEqual(a.lanes.Oval.map((l) => [l.laps, l.best_ms]), [[40, 3900], [40, 3950]]);
    assert.deepEqual(a.cars.map((c) => [c.name, c.races]), [["Audi R8", 2]]);
    assert.equal(a.best_series.length, 2);
    assert.equal(a.lap_spread, null, "no lap times sent");
    assert.equal(drivers.b.races, 2, "matched by nickname");
  });

  it("makes a race page from the lap times, leaving out drift laps", () => {
    const heats = [{ heat: 1, lanes: [{ lane: 0, uid: U_ALLY.toLowerCase(), laps_ms: [4600, 4000, 4100, 9000], drift: [3] }, { lane: 1, uid: U_BOB, laps_ms: [4200, 4300] }] }];
    const { summary, drivers, raceFiles } = raceData([race("r1", 1, { stats_version: 2, heats })], withIds());
    assert.equal(summary.races_with_laps, 1);
    assert.equal(summary.recent[0].has_laps, true);
    assert.equal(raceFiles.length, 1);
    const page = raceFiles[0].data;
    assert.deepEqual(page.heats[0].lanes.map((l) => [l.key, l.display, l.laps_ms.length]), [["a", "Ally", 4], ["b", "Bobby", 2]]);
    assert.deepEqual(page.entries.map((e) => [e.rank, e.key, e.best_ms]), [[1, "a", 3900], [2, "b", 4100]]);
    assert.equal(drivers.a.lap_spread.reduce((n, x) => n + x, 0), 2, "the standing start and the drift lap aren't counted");
    assert.equal(drivers.a.lap_spread[1], 1, "4100 is 2.5% off the best");
  });

  it("puts the club's fastest lap on its card", () => {
    const d = clubDetail("basement-1", withIds(), null);
    d.race_data = raceData([race("r1", 1)], withIds()).summary;
    assert.deepEqual(clubSummary(d).fastest_lap, { ms: 3900, display: "Ally", track: "Oval", car: "Audi R8" });
    assert.equal(clubSummary(clubDetail("basement-1", withIds(), null)).fastest_lap, null);
  });

  it("writes a race page only for races with lap times", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "rcai-site-"));
    const dir = path.join(root, "clubs", "basement-1");
    fs.mkdirSync(path.join(dir, "races"), { recursive: true });
    fs.writeFileSync(path.join(dir, "ratings.json"), JSON.stringify(withIds()));
    const heats = [{ heat: 1, lanes: [{ lane: 0, uid: U_ALLY, laps_ms: [4000] }] }];
    fs.writeFileSync(path.join(dir, "races", "1_r1.json"), JSON.stringify(race("r1", 1)));
    fs.writeFileSync(path.join(dir, "races", "2_r2.json"), JSON.stringify(race("r2", 2, { stats_version: 2, heats })));
    buildSite(root);
    const club = JSON.parse(fs.readFileSync(path.join(root, "docs", "data", "clubs", "basement-1.json"), "utf8"));
    assert.equal(club.race_data.races, 2);
    assert.equal(club.driver_stats.a.races, 2);
    const raceDir = path.join(root, "docs", "data", "races", "basement-1");
    assert.deepEqual(fs.readdirSync(raceDir), ["r2.json"]);
  });
});

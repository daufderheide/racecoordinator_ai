// node --test "cloud/elo-sync-hub/github-repo-template/scripts/*.test.mjs"
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { buildSite, clubDetail, clubSummary, combinedList } from "./build_site.mjs";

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

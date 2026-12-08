// Builds the community rankings website's data from the snapshots clubs send (#1252).
//
// Each club's Race Coordinator AI sends clubs/<id>/ratings.json: its ratings exactly as the app
// shows them. This script only reshapes them for the website (docs/data); it never recalculates.
//
// Usage: node scripts/build_site.mjs [repo root]
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] || ".");
const DATA_DIR = path.join(ROOT, "docs", "data");
const COMBINED_MAX = 200;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** One club's page data, or null when it hasn't sent ratings. */
export function clubDetail(id, ratings, meta) {
  if (!ratings || !Array.isArray(ratings.drivers)) return null;
  const club = { ...(meta || {}), ...(ratings.club || {}) };
  const races = Array.isArray(ratings.recent_races) ? ratings.recent_races : [];
  const tracks = [...new Set(races.map((r) => r.track).filter(Boolean))];
  const leaderboard = [...ratings.drivers]
    .sort((a, b) => (a.position || 0) - (b.position || 0) || b.rating - a.rating)
    .map((d, i) => ({
      position: d.position || i + 1,
      key: d.key,
      display: d.display,
      rating: d.rating,
      change: d.change || 0,
      races: d.races || 0,
      wins: d.wins || 0,
      podiums: d.podiums || 0,
      provisional: Boolean(d.provisional),
      last_raced: d.last_raced || 0,
      history: Array.isArray(d.history) ? d.history : [],
    }));
  return {
    id,
    name: club.name || id,
    location: club.location || "",
    tracks,
    updated_at: ratings.received_at || ratings.generated_at || 0,
    race_count: ratings.race_count || 0,
    driver_count: leaderboard.length,
    leaderboard,
    recent_races: races,
  };
}

/** The home page's club card. */
export function clubSummary(detail) {
  const lastRace = Math.max(
    0,
    ...detail.recent_races.map((r) => r.date || 0),
    ...detail.leaderboard.map((d) => d.last_raced || 0),
  );
  const leader = detail.leaderboard[0];
  // Races per week for the last 12 weeks (a race = a moment someone's rating changed).
  const moments = [...new Set(detail.leaderboard.flatMap((d) => d.history.map((p) => p[0])))];
  const WEEK = 7 * 86400000;
  const end = lastRace || Date.now();
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const from = end - (12 - i) * WEEK;
    return [from, moments.filter((t) => t > from && t <= from + WEEK).length];
  });
  return {
    id: detail.id,
    name: detail.name,
    location: detail.location,
    tracks: detail.tracks.length,
    drivers: detail.driver_count,
    races: detail.race_count,
    last_race_at: lastRace,
    leader: leader ? { display: leader.display, rating: leader.rating } : null,
    top3: detail.leaderboard.slice(0, 3).map((d) => ({ display: d.display, rating: d.rating })),
    weeks,
    races_30d: moments.filter((t) => t > Date.now() - 30 * 86400000).length,
  };
}

/** The All drivers list: settled drivers of every club, best rating first. */
export function combinedList(details) {
  return details
    .flatMap((c) =>
      c.leaderboard
        .filter((d) => !d.provisional)
        .map((d) => ({
          club_id: c.id,
          club_name: c.name,
          key: d.key,
          display: d.display,
          rating: d.rating,
          races: d.races,
          wins: d.wins,
        })),
    )
    .sort((a, b) => b.rating - a.rating)
    .slice(0, COMBINED_MAX)
    .map((d, i) => ({ position: i + 1, ...d }));
}

export function buildSite(root = ROOT) {
  const clubsDir = path.join(root, "clubs");
  const dataDir = path.join(root, "docs", "data");
  const details = [];
  if (fs.existsSync(clubsDir)) {
    for (const entry of fs.readdirSync(clubsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(clubsDir, entry.name);
      const detail = clubDetail(
        entry.name,
        readJson(path.join(dir, "ratings.json")),
        readJson(path.join(dir, "club.json")),
      );
      if (detail) details.push(detail);
    }
  }
  fs.mkdirSync(path.join(dataDir, "clubs"), { recursive: true });
  for (const d of details) {
    fs.writeFileSync(path.join(dataDir, "clubs", `${d.id}.json`), JSON.stringify(d));
  }
  const clubs = details.map(clubSummary).sort((a, b) => b.last_race_at - a.last_race_at);
  const now = Date.now();
  fs.writeFileSync(
    path.join(dataDir, "site.json"),
    JSON.stringify({
      generated_at: now,
      totals: {
        clubs: clubs.length,
        drivers: clubs.reduce((n, c) => n + c.drivers, 0),
        races: clubs.reduce((n, c) => n + c.races, 0),
        races_30d: clubs.reduce((n, c) => n + c.races_30d, 0),
      },
      clubs,
    }),
  );
  fs.writeFileSync(
    path.join(dataDir, "combined.json"),
    JSON.stringify({ generated_at: now, drivers: combinedList(details) }),
  );
  return { clubs: clubs.length };
}

if (process.argv[1] && path.basename(process.argv[1]) === "build_site.mjs") {
  const { clubs } = buildSite(ROOT);
  console.log(`Built the rankings site data for ${clubs} club(s) in ${DATA_DIR}`);
}

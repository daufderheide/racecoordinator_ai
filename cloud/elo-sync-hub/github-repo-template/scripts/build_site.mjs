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

// ---------- race data (#1328) ----------
// Clubs on RC AI 1.x+ send race files with totals, format, track and cars (stats_version 1), and
// every lap time when the club switched it on (stats_version 2). This works out the club's and each
// driver's numbers from them. Drivers are matched to the website's drivers by their global ids
// (the ratings snapshot lists each driver's ids), or by nickname for older snapshots.

const RACE_LIST_MAX = 30;

/** Every synced race of a club, oldest first. */
export function readRaces(racesDir) {
  if (!fs.existsSync(racesDir)) return [];
  return fs
    .readdirSync(racesDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => readJson(path.join(racesDir, f)))
    .filter((r) => r && Array.isArray(r.entries))
    .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
}

/** A lookup from a race entry to the website driver it belongs to: by global id, then nickname. */
export function driverMatcher(ratings) {
  const byUid = new Map();
  const byName = new Map();
  for (const d of (ratings && ratings.drivers) || []) {
    for (const uid of d.uids || []) byUid.set(String(uid).toLowerCase(), d);
    byName.set(String(d.display || "").trim().toLowerCase(), d);
  }
  return (entry) =>
    (entry.uid && byUid.get(String(entry.uid).toLowerCase())) ||
    byName.get(String(entry.nickname || entry.name || "").trim().toLowerCase()) ||
    null;
}

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const better = (a, b) => (a == null ? b : b == null ? a : Math.min(a, b));

/**
 * The club's race data and each driver's, from its race files. Returns
 * { summary, drivers: { [key]: stats }, raceFiles: [{ fp, data }] }, or null without race data.
 */
export function raceData(races, ratings) {
  const withStats = races.filter((r) => (r.stats_version || 0) >= 1);
  if (!withStats.length) return null;
  const match = driverMatcher(ratings);
  const drivers = {};
  const cars = new Map();
  const tracks = new Map();
  let laps = 0;
  let timeMs = 0;
  let fastest = null;
  const raceFiles = [];
  const list = [];

  for (const r of withStats) {
    const track = (r.track && r.track.name) || "";
    const t = tracks.get(track) || { track, lanes: [], races: 0, best: null };
    t.races++;
    tracks.set(track, t);
    const entries = r.entries.map((e) => ({ e, d: match(e) }));
    let raceBest = null;
    for (const { e, d } of entries) {
      const s = e.stats || {};
      laps += s.laps || 0;
      timeMs += s.time_ms || 0;
      if (s.best_ms && (!raceBest || s.best_ms < raceBest.ms)) raceBest = { ms: s.best_ms, display: d ? d.display : e.nickname || e.name };
      if (s.best_ms && (!fastest || s.best_ms < fastest.ms)) {
        fastest = { ms: s.best_ms, key: d && d.key, display: d ? d.display : e.nickname || e.name, car: e.car && e.car.name, track, date: r.timestamp };
      }
      if (s.best_ms && (!t.best || s.best_ms < t.best.ms)) t.best = { ms: s.best_ms, key: d && d.key, display: d ? d.display : e.nickname || e.name, date: r.timestamp };
      (s.lane_best_ms || []).forEach((ms, lane) => {
        if (!ms) return;
        const cur = t.lanes[lane];
        if (!cur || ms < cur.ms) t.lanes[lane] = { lane, ms, key: d && d.key, display: d ? d.display : e.nickname || e.name, date: r.timestamp };
      });
      if (e.car && e.car.name) {
        const ck = e.car.uid || e.car.name;
        const c = cars.get(ck) || { name: e.car.name, brand: e.car.brand || "", class: e.car.class || "", races: 0, laps: 0, best_ms: null, best_display: "" };
        c.races++;
        c.laps += s.laps || 0;
        if (s.best_ms && (c.best_ms == null || s.best_ms < c.best_ms)) {
          c.best_ms = s.best_ms;
          c.best_display = d ? d.display : e.nickname || e.name;
        }
        cars.set(ck, c);
      }
      if (!d) continue;
      const ds = (drivers[d.key] ||= {
        races: 0, laps: 0, time_ms: 0, best: null, laps_led: 0, false_starts: 0,
        _consistency: [], _reaction: [], lanes: {}, cars: {}, best_series: [], consistency_series: [], lap_spread: null,
      });
      ds.races++;
      ds.laps += s.laps || 0;
      ds.time_ms += s.time_ms || 0;
      ds.laps_led += s.laps_led || 0;
      ds.false_starts += s.false_starts || 0;
      if (s.consistency != null) {
        ds._consistency.push(s.consistency);
        ds.consistency_series.push([r.timestamp, s.consistency]);
      }
      if (s.reaction_ms) ds._reaction.push(s.reaction_ms);
      if (s.best_ms) {
        ds.best_series.push([r.timestamp, s.best_ms, track]);
        if (!ds.best || s.best_ms < ds.best.ms) ds.best = { ms: s.best_ms, date: r.timestamp, track, car: e.car && e.car.name };
      }
      const lanes = (ds.lanes[track] ||= []);
      (s.lane_laps || []).forEach((n, lane) => {
        lanes[lane] = lanes[lane] || { lane, laps: 0, best_ms: null };
        lanes[lane].laps += n || 0;
        lanes[lane].best_ms = better(lanes[lane].best_ms, (s.lane_best_ms || [])[lane] || null);
      });
      if (e.car && e.car.name) {
        const c = (ds.cars[e.car.uid || e.car.name] ||= { name: e.car.name, class: e.car.class || "", races: 0, best_ms: null });
        c.races++;
        c.best_ms = better(c.best_ms, s.best_ms || null);
      }
    }
    const hasLaps = Array.isArray(r.heats) && r.heats.length > 0;
    list.push({
      fp: r.fingerprint,
      name: r.race_name || "",
      date: r.timestamp,
      track,
      drivers: r.entries.length,
      has_laps: hasLaps,
      podium: entries.filter(({ e }) => e.rank <= 3).sort((a, b) => a.e.rank - b.e.rank).map(({ e, d }) => ({ key: d && d.key, display: d ? d.display : e.nickname || e.name })),
      fastest: raceBest,
    });
    if (hasLaps) {
      const uidToEntry = new Map(entries.map((x) => [String(x.e.uid || "").toLowerCase(), x]));
      const all = [];
      raceFiles.push({
        fp: r.fingerprint,
        data: {
          name: r.race_name || "",
          date: r.timestamp,
          track,
          format: r.format || null,
          lane_lengths_ft: (r.track && r.track.lane_lengths_ft) || [],
          entries: entries
            .sort((a, b) => a.e.rank - b.e.rank)
            .map(({ e, d }) => ({ rank: e.rank, key: d && d.key, display: d ? d.display : e.nickname || e.name, car: e.car && e.car.name, ...(e.stats || {}) })),
          heats: r.heats.map((h) => ({
            heat: h.heat,
            lanes: (h.lanes || []).map((l) => {
              const x = uidToEntry.get(String(l.uid || "").toLowerCase());
              const drift = new Set(l.drift || []);
              // Without the standing-start lap and drift laps; crashes stay in, in the 20%+ bar.
              all.push({ x, laps: (l.laps_ms || []).filter((_, i) => i > 0 && !drift.has(i)) });
              return { lane: l.lane, key: x && x.d && x.d.key, display: x ? (x.d ? x.d.display : x.e.nickname || x.e.name) : "", laps_ms: l.laps_ms || [], drift: l.drift || [] };
            }),
          })),
        },
      });
      // How far each driver's laps are from their best, for the lap-spread chart.
      for (const { x, laps: ls } of all) {
        if (!x || !x.d || !drivers[x.d.key] || !ls.length) continue;
        const ds = drivers[x.d.key];
        const best = Math.min(...ls);
        ds.lap_spread ||= new Array(11).fill(0);
        for (const lt of ls) ds.lap_spread[Math.min(10, Math.floor(((lt - best) / best) * 100 / 2))]++;
      }
    }
  }

  for (const ds of Object.values(drivers)) {
    ds.consistency = ds._consistency.length ? Math.round(avg(ds._consistency) * 10) / 10 : null;
    ds.reaction_ms = ds._reaction.length ? Math.round(avg(ds._reaction)) : null;
    ds.cars = Object.values(ds.cars).sort((a, b) => b.races - a.races);
    for (const track of Object.keys(ds.lanes)) ds.lanes[track] = ds.lanes[track].filter(Boolean);
    delete ds._consistency;
    delete ds._reaction;
  }
  const rows = Object.entries(drivers).map(([key, ds]) => {
    const d = ((ratings && ratings.drivers) || []).find((x) => x.key === key);
    return { key, display: d ? d.display : key, ...ds };
  });
  const top = (fn, n = 8, min = 1) =>
    rows.filter((r) => r.races >= min && fn(r) != null).sort((a, b) => fn(b) - fn(a)).slice(0, n).map((r) => ({ key: r.key, display: r.display, value: fn(r) }));
  const summary = {
    races: withStats.length,
    races_with_laps: withStats.filter((r) => Array.isArray(r.heats) && r.heats.length).length,
    laps: Math.round(laps),
    time_ms: timeMs,
    fastest,
    tracks: [...tracks.values()].map((t) => ({ ...t, lanes: t.lanes.filter(Boolean) })).sort((a, b) => b.races - a.races),
    cars: [...cars.values()].sort((a, b) => b.races - a.races || a.name.localeCompare(b.name)),
    most_laps: top((r) => r.laps),
    laps_led: top((r) => r.laps_led),
    consistency: top((r) => r.consistency, 8, 3),
    reaction: top((r) => (r.reaction_ms ? -r.reaction_ms : null), 8, 3).map((x) => ({ ...x, value: -x.value })),
    recent: list.slice(-RACE_LIST_MAX).reverse(),
  };
  return { summary, drivers, raceFiles };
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
    fastest_lap: fastestLap(detail),
  };
}

/** The club's fastest lap ever, for its card on the home page (#1328); null without race data. */
function fastestLap(detail) {
  const f = detail.race_data && detail.race_data.fastest;
  if (!f) return null;
  const d = f.key && detail.leaderboard.find((x) => x.key === f.key);
  return { ms: f.ms, display: d ? d.display : f.display, track: f.track || null, car: f.car || null };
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
      const ratings = readJson(path.join(dir, "ratings.json"));
      const detail = clubDetail(entry.name, ratings, readJson(path.join(dir, "club.json")));
      if (!detail) continue;
      const rd = raceData(readRaces(path.join(dir, "races")), ratings);
      if (rd) {
        detail.race_data = rd.summary;
        detail.driver_stats = rd.drivers;
        const raceDir = path.join(dataDir, "races", entry.name);
        fs.mkdirSync(raceDir, { recursive: true });
        for (const f of rd.raceFiles) fs.writeFileSync(path.join(raceDir, `${f.fp}.json`), JSON.stringify(f.data));
      }
      details.push(detail);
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

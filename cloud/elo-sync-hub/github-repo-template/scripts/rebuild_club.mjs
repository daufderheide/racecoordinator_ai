import fs from "node:fs";
import path from "node:path";

const CLUBS_DIR = path.resolve("clubs");
const DOCS_DATA_DIR = path.resolve("docs", "data");

function canonicalKey(kind, name, nickname) {
  const n = String(name || "").trim().toLowerCase();
  const k = String(nickname || name || "").trim().toLowerCase();
  return `${kind}:${n}|${k}`;
}

function expectedScore(a, b) {
  return 1.0 / (1.0 + Math.pow(10, (b - a) / 400.0));
}

function matchScore(rankA, rankB) {
  if (rankA === rankB) return 0.5;
  return rankA < rankB ? 1.0 : 0.0;
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

function rebuildClub(clubId) {
  const clubRoot = path.join(CLUBS_DIR, clubId);
  // Clubs that only share their ratings (community rankings) have no races to rebuild.
  if (!fs.existsSync(path.join(clubRoot, "races")) && !fs.existsSync(path.join(clubRoot, "drivers.json"))) {
    return false;
  }
  const configPath = path.join(clubRoot, "config.json");
  const config = fs.existsSync(configPath)
    ? JSON.parse(fs.readFileSync(configPath, "utf8"))
    : {};
  const settings = {
    k_factor: Number(config.k_factor) || 32,
    start_rating: Number(config.start_rating) || 1500,
    provisional_races: config.provisional_races ?? 5,
    provisional_multiplier: Number(config.provisional_multiplier) || 2,
    reset_at: Number(config.reset_at) || 0,
  };

  const driversPath = path.join(clubRoot, "drivers.json");
  const driverMap = fs.existsSync(driversPath)
    ? JSON.parse(fs.readFileSync(driversPath, "utf8"))
    : {};

  const racesDir = path.join(clubRoot, "races");
  const races = [];
  if (fs.existsSync(racesDir)) {
    for (const file of fs.readdirSync(racesDir)) {
      if (!file.endsWith(".json")) continue;
      try {
        const rec = JSON.parse(fs.readFileSync(path.join(racesDir, file), "utf8"));
        if (rec && Array.isArray(rec.entries) && rec.entries.length >= 2) {
          races.push(rec);
        }
      } catch {
        // Skip invalid race file
      }
    }
  }

  races.sort((a, b) => {
    const dt = (a.timestamp || 0) - (b.timestamp || 0);
    if (dt !== 0) return dt;
    return String(a.fingerprint || "").localeCompare(String(b.fingerprint || ""));
  });

  const seenFingerprints = new Set();
  const uniqueRaces = [];
  for (const r of races) {
    if (r.fingerprint && seenFingerprints.has(r.fingerprint)) continue;
    if (r.fingerprint) seenFingerprints.add(r.fingerprint);
    uniqueRaces.push(r);
  }

  const ratings = new Map();
  for (const race of uniqueRaces) {
    if (race.excluded) continue;
    if (settings.reset_at > 0 && race.timestamp < settings.reset_at) continue;

    const byGroup = new Map();
    for (const e of race.entries) {
      if (!e || e.rank <= 0 || e.kind === "team") continue;
      const grp = config.groups_mode === "overall" ? 0 : e.group || 0;
      if (!byGroup.has(grp)) byGroup.set(grp, []);
      byGroup.get(grp).push(e);
    }

    for (const part of byGroup.values()) {
      if (part.length < 2) continue;
      const bestRank = Math.min(...part.map((x) => x.rank));
      const before = part.map((e) => {
        const k = canonicalKey("driver", e.name, e.nickname);
        if (!ratings.has(k)) {
          ratings.set(k, {
            key: k,
            name: e.name,
            nickname: e.nickname || e.name,
            rating: settings.start_rating,
            races: 0,
            wins: 0,
            last_change: 0,
            last_raced: 0,
          });
        }
        return ratings.get(k).rating;
      });

      const kPerOpp = settings.k_factor / (part.length - 1);
      for (let i = 0; i < part.length; i++) {
        let delta = 0;
        for (let j = 0; j < part.length; j++) {
          if (i === j) continue;
          delta += kPerOpp * (matchScore(part[i].rank, part[j].rank) - expectedScore(before[i], before[j]));
        }
        const entry = part[i];
        const state = ratings.get(canonicalKey("driver", entry.name, entry.nickname));
        const mult = state.races < settings.provisional_races ? settings.provisional_multiplier : 1;
        state.last_change = delta * mult;
        state.rating += state.last_change;
        state.races += 1;
        if (entry.rank === bestRank) state.wins += 1;
        if ((race.timestamp || 0) >= state.last_raced) {
          state.last_raced = race.timestamp || 0;
        }
      }
    }
  }

  const rankings = Array.from(ratings.values())
    .map((r) => ({ ...r, rating: round1(r.rating), last_change: round1(r.last_change) }))
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name))
    .map((r, idx) => ({ position: idx + 1, ...r }));

  const rankingsPayload = {
    club_id: clubId,
    updated_at: Date.now(),
    settings,
    race_count: uniqueRaces.length,
    rankings,
  };

  const snapshotPayload = {
    schema_version: 1,
    exported_at: Date.now(),
    club_id: clubId,
    source_track_id: "hub",
    source_track_name: config.name || clubId,
    drivers: Object.values(driverMap),
    races: uniqueRaces,
  };

  fs.writeFileSync(path.join(clubRoot, "rankings.json"), JSON.stringify(rankingsPayload, null, 2));
  fs.writeFileSync(path.join(clubRoot, "snapshot.json"), JSON.stringify(snapshotPayload));

  const publicClubDir = path.join(DOCS_DATA_DIR, clubId);
  fs.mkdirSync(publicClubDir, { recursive: true });
  fs.writeFileSync(path.join(publicClubDir, "rankings.json"), JSON.stringify(rankingsPayload, null, 2));
}

if (fs.existsSync(CLUBS_DIR)) {
  fs.mkdirSync(DOCS_DATA_DIR, { recursive: true });
  const clubIds = [];
  for (const entry of fs.readdirSync(CLUBS_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && rebuildClub(entry.name) !== false) {
      clubIds.push(entry.name);
    }
  }
  fs.writeFileSync(path.join(DOCS_DATA_DIR, "clubs.json"), JSON.stringify({ clubs: clubIds }, null, 2));
}

// Writes made-up clubs as Race Coordinator AI sends them, for trying the rankings website locally:
//   clubs/<id>/club.json, clubs/<id>/ratings.json (the ratings snapshot) and
//   clubs/<id>/races/<ts>_<fp>.json (synced races with the race data from #1328: format, track,
//   per-driver totals, cars and, for clubs that switched it on, every lap time).
//   node scripts/dev/make-sample-data.mjs <repo root>
//   node scripts/build_site.mjs <repo root>
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] || ".");
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const hex = (n) => Array.from({ length: n }, () => Math.floor(rand() * 16).toString(16)).join("");
const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-8${hex(3)}-${hex(12)}`;

const NICKS = [
  "Bank Farter", "Turbo", "Slick", "Gearhead", "The Rocket", "Mo", "Sparky", "Lefty", "Ace", "Ziggy",
  "Pitstop", "Nitro", "Blue Thunder", "Kip", "Doc", "Flash", "Magnet", "Sideways", "Q", "Buzz",
  "Tiny", "Viper", "Wheelie", "Chicane", "Hairpin", "Baron", "Juice", "Dash", "Pinky", "Rook",
];
const CARS = [
  { name: "Porsche 911 RSR", brand: "Carrera", class: "GT3", scale: "1/32", motor: "Carrera 21k" },
  { name: "Ferrari 488 GT3", brand: "Scalextric", class: "GT3", scale: "1/32", motor: "Mabuchi S" },
  { name: "BMW M4 GT3", brand: "Slot.it", class: "GT3", scale: "1/32", motor: "Flat-6 21.5k" },
  { name: "Ford GT40", brand: "NSR", class: "Classic", scale: "1/32", motor: "King 21k" },
  { name: "Lancia LC2", brand: "Slot.it", class: "Group C", scale: "1/32", motor: "Boxer 2" },
  { name: "Porsche 962C", brand: "Slot.it", class: "Group C", scale: "1/32", motor: "V12/2" },
  { name: "Mini Cooper", brand: "Scalextric", class: "Touring", scale: "1/32", motor: "Mabuchi S" },
  { name: "Audi R8 LMS", brand: "Carrera", class: "GT3", scale: "1/24", motor: "Carrera 21k" },
].map((c) => ({ uid: uuid(), ...c }));
const CLUBS = [
  { id: "basement-raceway-1a2b", name: "Basement Raceway", location: "Ohio, USA", lanes: 4, laps: true,
    tracks: [{ name: "The Heights", len: [62.4, 63.1, 62.9, 63.5], base: 5.2 }, { name: "Oval 4", len: [41.0, 41.6, 42.1, 42.5], base: 3.9 }] },
  { id: "delta-slot-club-3c4d", name: "Delta Slot Club", location: "Utrecht, NL", lanes: 4, laps: false,
    tracks: [{ name: "Delta Ring", len: [88.2, 88.9, 89.4, 90.1], base: 6.8 }] },
  { id: "northside-raceway-5e6f", name: "Northside Raceway", location: "Leeds, UK", lanes: 4, laps: true,
    tracks: [{ name: "Northside GP", len: [75.5, 76.0, 76.4, 77.0], base: 6.1 }, { name: "Kidney Bean", len: [38.0, 38.5, 39.1, 39.6], base: 3.6 }] },
  { id: "hilltop-hobby-7a8b", name: "Hilltop Hobby Track", location: "Bavaria, DE", lanes: 6, laps: false,
    tracks: [{ name: "Hilltop 6-Lane", len: [101, 101.8, 102.5, 103.2, 103.9, 104.6], base: 7.4 }] },
];
const RACE_NAMES = ["Club Night", "Endurance 30", "Fuel Race", "Sprint Cup", "Time Based", "Season Round"];

const K = 32;
const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
const DAY = 86400000;
const now = Date.now();
let nick = 0;
let totalRaces = 0;

for (const club of CLUBS) {
  for (const t of club.tracks) t.uid = uuid();
  const size = 9 + Math.floor(rand() * 8);
  const drivers = Array.from({ length: size }, (_, i) => ({
    key: `${club.id.slice(0, 6)}${(i + 1).toString(16).padStart(10, "0")}`,
    uid: uuid(),
    display: NICKS[nick++ % NICKS.length],
    skill: rand(),
    steady: 0.5 + rand() * 0.5,
    react: 0.18 + rand() * 0.35,
    car: pick(CARS),
    rating: 1500,
    races: 0,
    wins: 0,
    podiums: 0,
    change: 0,
    last_raced: 0,
    history: [],
  }));
  const raceCount = 18 + Math.floor(rand() * 30);
  const recent = [];
  const clubDir = path.join(OUT, "clubs", club.id);
  fs.mkdirSync(path.join(clubDir, "races"), { recursive: true });
  for (let r = 0; r < raceCount; r++) {
    const t = now - (raceCount - r) * 3.5 * DAY + Math.floor(rand() * DAY);
    const field = drivers.filter(() => rand() < 0.7).slice(0, club.lanes);
    if (field.length < 3) continue;
    const track = pick(club.tracks);
    // Drivers get a bit quicker over the season, so best laps improve.
    const season = r / raceCount;
    const heats = field.length;
    const heatSec = 120;
    const perf = field.map((d) => {
      if (rand() < 0.08) d.car = pick(CARS);
      const lap = track.base * (1.12 - d.skill * 0.18 - season * 0.03) * (1 + (rand() - 0.5) * 0.02);
      const lanes = [];
      for (let h = 0; h < heats; h++) {
        const laneIdx = (field.indexOf(d) + h) % club.lanes;
        const laps = [];
        let used = 0;
        let i = 0;
        while (used < heatSec && laps.length < 80) {
          const crashy = rand() < 0.04 * (1.4 - d.steady);
          const lt = lap * (1 + laneIdx * 0.004) * (1 + (rand() - 0.5) * 0.08 * (1.6 - d.steady)) + (crashy ? lap * (0.6 + rand()) : 0);
          laps.push(Math.round(lt * 1000));
          used += lt;
          i++;
        }
        lanes.push({ laneIdx, laps, drift: laps.map((l, k) => (l > lap * 1300 ? k : -1)).filter((k) => k >= 0) });
      }
      const all = lanes.flatMap((l) => l.laps);
      const clean = all.filter((l) => l < lap * 1300);
      const sorted = [...clean].sort((a, b) => a - b);
      const avg = clean.reduce((a, b) => a + b, 0) / clean.length;
      const sd = Math.sqrt(clean.reduce((a, b) => a + (b - avg) ** 2, 0) / clean.length);
      const laneBest = Array.from({ length: club.lanes }, (_, li) => {
        const ls = lanes.filter((l) => l.laneIdx === li).flatMap((l) => l.laps).filter((l) => l < lap * 1300);
        return ls.length ? Math.min(...ls) : null;
      });
      const laneLaps = Array.from({ length: club.lanes }, (_, li) =>
        lanes.filter((l) => l.laneIdx === li).reduce((n, l) => n + l.laps.length, 0),
      );
      const falseStarts = rand() < 0.07 ? 1 : 0;
      return { d, lanes, all, sorted, avg, sd, laneBest, laneLaps, falseStarts, totalMs: all.reduce((a, b) => a + b, 0) };
    });
    perf.sort((a, b) => b.all.length - a.all.length || a.totalMs - b.totalMs);
    const order = perf.map((p) => p.d);
    const before = order.map((d) => d.rating);
    const kPer = K / (order.length - 1);
    order.forEach((d, i) => {
      let delta = 0;
      order.forEach((o, j) => {
        if (i !== j) delta += kPer * ((i < j ? 1 : 0) - expected(before[i], before[j]));
      });
      d.change = delta * (d.races < 5 ? 2 : 1);
      d.rating += d.change;
      d.races++;
      if (i === 0) d.wins++;
      if (i < 3) d.podiums++;
      d.last_raced = t;
      d.history.push([t, Math.round(d.rating * 10) / 10]);
    });
    const name = pick(RACE_NAMES);
    recent.push({ name, track: track.name, date: t, drivers: order.length, podium: order.slice(0, 3).map((d) => d.display) });

    const leaderLaps = perf[0].all.length;
    const fp = hex(24);
    const raceFile = {
      fingerprint: fp,
      uid: uuid(),
      club_id: club.id,
      source_track_id: "trk-" + hex(8),
      source_track_name: club.name,
      timestamp: t,
      race_name: name,
      stats_version: club.laps ? 2 : 1,
      format: { finish: "timed", finish_value: heatSec, ranking: "LAP_COUNT", rotation: "RoundRobin", heats, team: false, fuel: name === "Fuel Race", step_up: false, practice: false },
      track: { uid: track.uid, name: track.name, scale: 32, lane_lengths_ft: track.len },
      duration_ms: heats * (heatSec + 25) * 1000,
      yellow_flags: Math.floor(rand() * 3),
      restarts: rand() < 0.2 ? 1 : 0,
      entries: perf.map((p, i) => ({
        rank: i + 1,
        group: 0,
        kind: "driver",
        name: p.d.display,
        nickname: p.d.display,
        uid: p.d.uid,
        stats: {
          laps: p.all.length,
          time_ms: p.totalMs,
          best_ms: p.sorted[0],
          avg_ms: Math.round(p.avg),
          median_ms: p.sorted[Math.floor(p.sorted.length / 2)],
          consistency: Math.round((1 - p.sd / p.avg) * 1000) / 10,
          best5_ms: Math.round(p.sorted.slice(0, 5).reduce((a, b) => a + b, 0) / 5),
          best3_in_row_ms: Math.round(p.sorted.slice(0, 3).reduce((a, b) => a + b, 0)),
          gap_leader: leaderLaps - p.all.length,
          laps_down: leaderLaps - p.all.length,
          laps_led: i === 0 ? Math.floor(leaderLaps * 0.6) : Math.floor(rand() * leaderLaps * 0.2),
          lane_laps: p.laneLaps,
          lane_best_ms: p.laneBest,
          points: Math.max(0, 10 - i * 2),
          false_starts: p.falseStarts,
          reaction_ms: Math.round(p.d.react * 1000 + (rand() - 0.5) * 60),
        },
        car: { ...p.d.car },
      })),
      ...(club.laps
        ? {
            heats: Array.from({ length: heats }, (_, h) => ({
              heat: h + 1,
              group: 0,
              lanes: perf.map((p) => ({
                lane: p.lanes[h].laneIdx,
                uid: p.d.uid,
                laps_ms: p.lanes[h].laps,
                drift: p.lanes[h].drift,
                reaction_ms: Math.round(p.d.react * 1000 + (rand() - 0.5) * 80),
                false_starts: h === 0 ? p.falseStarts : 0,
              })),
            })),
          }
        : {}),
    };
    fs.writeFileSync(path.join(clubDir, "races", `${t}_${fp}.json`), JSON.stringify(raceFile));
    totalRaces++;
  }
  const leaderboard = drivers
    .filter((d) => d.races > 0)
    .sort((a, b) => b.rating - a.rating)
    .map((d, i) => ({
      key: d.key,
      uids: [d.uid],
      display: d.display,
      position: i + 1,
      rating: Math.round(d.rating * 10) / 10,
      change: Math.round(d.change * 10) / 10,
      races: d.races,
      wins: d.wins,
      podiums: d.podiums,
      provisional: d.races < 5,
      last_raced: d.last_raced,
      history: d.history,
    }));
  fs.writeFileSync(
    path.join(clubDir, "club.json"),
    JSON.stringify({ id: club.id, name: club.name, location: club.location, created_at: now }),
  );
  fs.writeFileSync(
    path.join(clubDir, "ratings.json"),
    JSON.stringify({
      schema_version: 1,
      generated_at: now,
      received_at: now,
      club: { id: club.id, name: club.name, location: club.location },
      race_count: recent.length,
      drivers: leaderboard,
      recent_races: recent.slice(-12).reverse(),
    }),
  );
}
console.log("sample clubs written to", path.join(OUT, "clubs"), "races", totalRaces);

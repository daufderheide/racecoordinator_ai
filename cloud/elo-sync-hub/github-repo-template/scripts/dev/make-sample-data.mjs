// Writes made-up clubs as Race Coordinator AI sends them (clubs/<id>/ratings.json and club.json),
// for trying the rankings website locally:
//   node scripts/dev/make-sample-data.mjs <repo root>
//   node scripts/build_site.mjs <repo root>
//   then serve <repo root>/docs, for example: python -m http.server -d <repo root>/docs
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] || ".");
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const NICKS = [
  "Bank Farter", "Turbo", "Slick", "Gearhead", "The Rocket", "Mo", "Sparky", "Lefty", "Ace", "Ziggy",
  "Pitstop", "Nitro", "Blue Thunder", "Kip", "Doc", "Flash", "Magnet", "Sideways", "Q", "Buzz",
  "Tiny", "Viper", "Wheelie", "Chicane", "Hairpin", "Baron", "Juice", "Dash", "Pinky", "Rook",
];
const CLUBS = [
  { id: "basement-raceway-1a2b", name: "Basement Raceway", location: "Ohio, USA", tracks: ["The Heights", "Oval 4"] },
  { id: "delta-slot-club-3c4d", name: "Delta Slot Club", location: "Utrecht, NL", tracks: ["Delta Ring"] },
  { id: "northside-raceway-5e6f", name: "Northside Raceway", location: "Leeds, UK", tracks: ["Northside GP", "Kidney Bean"] },
  { id: "hilltop-hobby-7a8b", name: "Hilltop Hobby Track", location: "Bavaria, DE", tracks: ["Hilltop 6-Lane"] },
];
const RACE_NAMES = ["Club Night", "Endurance 30", "Fuel Race", "Sprint Cup", "Time Based", "Season Round"];

const K = 32;
const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
const DAY = 86400000;
const now = Date.now();
let nick = 0;
let totalRaces = 0;

for (const club of CLUBS) {
  const size = 9 + Math.floor(rand() * 8);
  const drivers = Array.from({ length: size }, (_, i) => ({
    key: `${club.id.slice(0, 6)}${(i + 1).toString(16).padStart(10, "0")}`,
    display: NICKS[nick++ % NICKS.length],
    skill: rand(),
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
  for (let r = 0; r < raceCount; r++) {
    const t = now - (raceCount - r) * 3.5 * DAY + Math.floor(rand() * DAY);
    const field = drivers.filter(() => rand() < 0.7).slice(0, 8);
    if (field.length < 3) continue;
    const order = field
      .map((d) => ({ d, score: d.skill + rand() * 0.6 }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.d);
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
    recent.push({
      name: pick(RACE_NAMES),
      track: pick(club.tracks),
      date: t,
      drivers: order.length,
      podium: order.slice(0, 3).map((d) => d.display),
    });
    totalRaces++;
  }
  const leaderboard = drivers
    .filter((d) => d.races > 0)
    .sort((a, b) => b.rating - a.rating)
    .map((d, i) => ({
      key: d.key,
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
  const clubDir = path.join(OUT, "clubs", club.id);
  fs.mkdirSync(clubDir, { recursive: true });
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

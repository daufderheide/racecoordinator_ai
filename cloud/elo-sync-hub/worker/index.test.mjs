// Tests for the community routes of the hub Worker: node --test "cloud/elo-sync-hub/worker/*.test.mjs"
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

const worker = (await import("./index.js")).default;

/** An in-memory KV namespace. */
function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(k) {
      return store.has(k) ? store.get(k) : null;
    },
    async put(k, v) {
      store.set(k, v);
    },
  };
}

/** A fake GitHub contents API: keeps the files the Worker writes. */
function fakeGithub() {
  const files = new Map();
  globalThis.fetch = async (url, init = {}) => {
    const path = decodeURIComponent(String(url).split("/contents/")[1] || "");
    if (init.method === "PUT") {
      const body = JSON.parse(init.body);
      files.set(path, Buffer.from(body.content, "base64").toString("utf8"));
      return new Response(JSON.stringify({ content: { sha: "s" } }), { status: 200 });
    }
    if (files.has(path)) {
      return new Response(
        JSON.stringify({ sha: "s1", content: Buffer.from(files.get(path)).toString("base64") }),
        { status: 200 },
      );
    }
    // A folder lists the files directly in it, like the GitHub contents API.
    const inFolder = [...files.keys()].filter((k) => k.startsWith(path + "/") && !k.slice(path.length + 1).includes("/"));
    if (path && inFolder.length > 0) {
      return new Response(
        JSON.stringify(inFolder.map((k) => ({ type: "file", name: k.split("/").pop(), path: k }))),
        { status: 200 },
      );
    }
    return new Response("{}", { status: 404 });
  };
  return files;
}

const env = () => ({
  GITHUB_OWNER: "o",
  GITHUB_REPO: "r",
  GITHUB_TOKEN: "t",
  CLUB_KEYS_JSON: JSON.stringify({ "dave-club": ["dave-key"] }),
  SITE_URL: "https://o.github.io/r/",
  CLUBS: memoryKv(),
});

const post = (path, body, headers = {}) =>
  new Request("https://hub.test" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const snapshot = (over = {}) => ({
  schema_version: 1,
  generated_at: 1000,
  race_count: 25,
  club: { name: "Basement Raceway", location: "Ohio" },
  drivers: [
    {
      key: "abc123",
      display: "Ally",
      position: 1,
      rating: 1612.5,
      change: 4.2,
      races: 10,
      wins: 4,
      podiums: 7,
      provisional: false,
      last_raced: 900,
      history: [
        [800, 1600],
        [900, 1612.5],
      ],
      secret: "dropped",
    },
  ],
  recent_races: [{ name: "Club Night", track: "Oval", date: 900, drivers: 4, podium: ["Ally", "B", "C", "D"] }],
  ...over,
});

describe("community hub", () => {
  let files;
  let e;
  beforeEach(() => {
    files = fakeGithub();
    e = env();
  });

  async function register(name = "Basement Raceway") {
    const resp = await worker.fetch(post("/api/register", { name, location: "Ohio" }), e);
    return { status: resp.status, body: await resp.json() };
  }

  it("registers a club with an id, a key and its website address", async () => {
    const { status, body } = await register();
    assert.equal(status, 201);
    assert.match(body.club_id, /^basement-raceway-[0-9a-f]{4}$/);
    assert.equal(body.key.length, 64);
    assert.equal(body.website_url, `https://o.github.io/r/#/club/${body.club_id}`);
    const record = JSON.parse(e.CLUBS.store.get(`club:${body.club_id}`));
    assert.notEqual(record.key_hash, body.key, "only a hash of the key is stored");
    assert.ok(files.has(`clubs/${body.club_id}/club.json`));
  });

  it("needs a club name", async () => {
    const { status } = await register("   ");
    assert.equal(status, 400);
  });

  it("limits registrations per address", async () => {
    for (let i = 0; i < 5; i++) assert.equal((await register()).status, 201);
    assert.equal((await register()).status, 429);
  });

  it("stores a cleaned-up snapshot for the right key only", async () => {
    const { body } = await register();
    const path = `/api/clubs/${body.club_id}/ratings`;
    const wrong = await worker.fetch(post(path, snapshot(), { Authorization: "Bearer nope" }), e);
    assert.equal(wrong.status, 401);

    const ok = await worker.fetch(post(path, snapshot(), { Authorization: `Bearer ${body.key}` }), e);
    assert.equal(ok.status, 200);
    const saved = JSON.parse(files.get(`clubs/${body.club_id}/ratings.json`));
    assert.equal(saved.club.name, "Basement Raceway");
    assert.equal(saved.drivers[0].display, "Ally");
    assert.equal(saved.drivers[0].rating, 1612.5);
    assert.equal(saved.drivers[0].secret, undefined, "unknown fields are dropped");
    assert.equal(saved.drivers[0].uids, undefined, "no global ids, none kept");
    assert.equal(saved.recent_races[0].podium.length, 3);
    assert.equal(saved.race_count, 25);
  });

  it("keeps each driver's global ids, cleaned up", async () => {
    const { body } = await register();
    const snap = snapshot();
    snap.drivers[0].uids = ["11111111-1111-4111-8111-111111111111", "bad id!", "11111111-1111-4111-8111-111111111111"];
    const path = `/api/clubs/${body.club_id}/ratings`;
    await worker.fetch(post(path, snap, { Authorization: `Bearer ${body.key}` }), e);
    const saved = JSON.parse(files.get(`clubs/${body.club_id}/ratings.json`));
    assert.deepEqual(saved.drivers[0].uids, ["11111111-1111-4111-8111-111111111111"]);
  });

  it("rejects something that isn't a snapshot", async () => {
    const { body } = await register();
    const resp = await worker.fetch(
      post(`/api/clubs/${body.club_id}/ratings`, { hello: 1 }, { Authorization: `Bearer ${body.key}` }),
      e,
    );
    assert.equal(resp.status, 400);
  });

  it("refuses a blocked club", async () => {
    const { body } = await register();
    e.BLOCKED_CLUBS = body.club_id;
    const resp = await worker.fetch(
      post(`/api/clubs/${body.club_id}/ratings`, snapshot(), { Authorization: `Bearer ${body.key}` }),
      e,
    );
    assert.equal(resp.status, 401);
  });

  it("looks up a club from its access key for both KV and static keys", async () => {
    const { body } = await register("Basement Raceway");
    const get = (path, headers = {}) =>
      new Request("https://hub.test" + path, { method: "GET", headers });

    const kvResp = await worker.fetch(
      get("/api/lookup", { Authorization: `Bearer ${body.key}` }),
      e,
    );
    assert.equal(kvResp.status, 200);
    const kvJson = await kvResp.json();
    assert.equal(kvJson.club_id, body.club_id);
    assert.equal(kvJson.name, "Basement Raceway");
    assert.equal(kvJson.location, "Ohio");

    const staticResp = await worker.fetch(
      get("/api/lookup?club=Dave%20Club", { Authorization: "Bearer dave-key" }),
      e,
    );
    assert.equal(staticResp.status, 200);
    const staticJson = await staticResp.json();
    assert.equal(staticJson.club_id, "dave-club");

    const badResp = await worker.fetch(
      get("/api/lookup", { Authorization: "Bearer wrong-key" }),
      e,
    );
    assert.equal(badResp.status, 401);
  });

  it("keeps Dave's per-club keys working", async () => {
    const resp = await worker.fetch(
      post("/api/clubs/dave-club/ratings", snapshot(), { Authorization: "Bearer dave-key" }),
      e,
    );
    assert.equal(resp.status, 200);
  });

  it("says when the community part isn't set up", async () => {
    delete e.CLUBS;
    const resp = await worker.fetch(post("/api/register", { name: "X" }), e);
    assert.equal(resp.status, 503);
  });
});

describe("club sync", () => {
  let files;
  let e;
  beforeEach(() => {
    files = fakeGithub();
    e = env();
  });

  const race = (fingerprint, timestamp, entries) => ({
    fingerprint,
    timestamp,
    race_name: "Club Night",
    source_track_name: "Basement",
    entries,
  });
  const entry = (rank, name, nickname, uid) => ({ rank, kind: "driver", name, nickname, ...(uid ? { uid } : {}) });

  async function push(bundle) {
    const resp = await worker.fetch(
      post("/api/clubs/dave-club/sync", bundle, { Authorization: "Bearer dave-key" }),
      e,
    );
    return { status: resp.status, body: await resp.json() };
  }
  const drivers = () => JSON.parse(files.get("clubs/dave-club/drivers.json"));
  const raceFiles = () => [...files.keys()].filter((k) => k.startsWith("clubs/dave-club/races/"));

  it("stores a race with a name clash instead of refusing it", async () => {
    await push({ races: [race("r1", 100, [entry(1, "Dave", "Dave"), entry(2, "Ally", "Ally")])] });
    const { status, body } = await push({
      races: [race("r2", 200, [entry(1, "Dave", "Speedy"), entry(2, "Ally", "Ally")])],
    });
    assert.equal(status, 200, "a clash no longer returns 409");
    assert.equal(body.committed, 1);
    assert.equal(raceFiles().length, 2);
    assert.deepEqual(
      Object.values(drivers()).map((d) => `${d.name}/${d.nickname}`).sort(),
      ["Ally/Ally", "Dave/Dave", "Dave/Speedy"],
    );
    assert.equal(body.notes.length, 1);
    assert.equal(body.notes[0].type, "NAME_COLLISION");
    assert.equal(body.notes[0].existing.nickname, "Dave");
  });

  it("notes a nickname clash too", async () => {
    await push({ races: [race("r1", 100, [entry(1, "David", "Dave"), entry(2, "Ally", "Ally")])] });
    const { status, body } = await push({
      races: [race("r2", 200, [entry(1, "Dave", "Dave"), entry(2, "Ally", "Ally")])],
    });
    assert.equal(status, 200);
    assert.deepEqual(
      body.notes.map((n) => n.type),
      ["NICKNAME_COLLISION"],
    );
  });

  it("keeps an old payload without ids working, with one entry per name and nickname", async () => {
    await push({ races: [race("r1", 100, [entry(1, "Dave", "Dave"), entry(2, "Ally", "Ally")])] });
    const { body } = await push({ races: [race("r2", 200, [entry(1, "Ally", "Ally"), entry(2, "Dave", "Dave")])] });
    assert.deepEqual(body.notes, []);
    assert.deepEqual(Object.keys(drivers()).sort(), ["ally|ally", "dave|dave"]);
  });

  it("keeps two drivers with the same name apart when their ids differ", async () => {
    await push({
      races: [race("r1", 100, [entry(1, "Dave", "Dave", "uid-a"), entry(2, "Dave", "Dave", "uid-b")])],
    });
    assert.deepEqual(Object.keys(drivers()).sort(), ["uid:uid-a", "uid:uid-b"]);
    assert.equal(drivers()["uid:uid-a"].uid, "uid-a");
  });

  it("renames a driver from the sending PC's driver list, not from old race entries", async () => {
    await push({ races: [race("r1", 100, [entry(1, "Dav", "Dav", "uid-a"), entry(2, "Ally", "Ally")])] });
    await push({
      drivers: [{ name: "Dave", nickname: "Dave", uid: "uid-a" }],
      races: [race("r0", 50, [entry(1, "Dav", "Dav", "uid-a"), entry(2, "Ally", "Ally")])],
    });
    assert.equal(drivers()["uid:uid-a"].name, "Dave", "the current name wins over the name in an older race");
    assert.equal(Object.keys(drivers()).length, 2, "a rename doesn't add a second driver");
  });

  it("ignores an id that isn't one and falls back to the name", async () => {
    await push({ races: [race("r1", 100, [entry(1, "Dave", "Dave", "../../x"), entry(2, "Ally", "Ally")])] });
    assert.deepEqual(Object.keys(drivers()).sort(), ["ally|ally", "dave|dave"]);
  });

  it("sends every stored driver back in the snapshot", async () => {
    await push({ races: [race("r1", 100, [entry(1, "Dave", "Dave"), entry(2, "Ally", "Ally")])] });
    await push({ races: [race("r2", 200, [entry(1, "Dave", "Speedy"), entry(2, "Ally", "Ally")])] });
    const resp = await worker.fetch(
      new Request("https://hub.test/api/clubs/dave-club/snapshot", { headers: { Authorization: "Bearer dave-key" } }),
      e,
    );
    assert.equal(resp.status, 200);
    const snap = await resp.json();
    assert.equal(snap.drivers.length, 3);
  });
});

describe("same person answers (#1328)", () => {
  let files;
  let e;
  beforeEach(() => {
    files = fakeGithub();
    e = env();
  });

  const A = "11111111-1111-4111-8111-111111111111";
  const B = "22222222-2222-4222-8222-222222222222";
  const C = "33333333-3333-4333-8333-333333333333";
  const answer = (a, b, verdict, at) => ({ a, b, verdict, at });

  async function push(bundle) {
    const resp = await worker.fetch(
      post("/api/clubs/dave-club/sync", bundle, { Authorization: "Bearer dave-key" }),
      e,
    );
    return resp.status;
  }
  async function snapshot() {
    const resp = await worker.fetch(
      new Request("https://hub.test/api/clubs/dave-club/snapshot", { headers: { Authorization: "Bearer dave-key" } }),
      e,
    );
    return resp.json();
  }
  const stored = () => JSON.parse(files.get("clubs/dave-club/people.json")).decisions;

  it("keeps answers sent without races and sends them back", async () => {
    assert.equal(await push({ races: [], decisions: [answer(B, A, "same", 100)] }), 200);
    assert.deepEqual(Object.keys(stored()), [`${A}|${B}`], "stored once per pair, in a fixed order");
    const snap = await snapshot();
    assert.deepEqual(snap.decisions, [{ a: A, b: B, verdict: "same", at: 100 }]);
  });

  it("lets only a newer answer replace an older one", async () => {
    await push({ decisions: [answer(A, B, "same", 200)] });
    await push({ decisions: [answer(B, A, "different", 100)] });
    assert.equal(stored()[`${A}|${B}`].verdict, "same", "an older answer doesn't win");
    await push({ decisions: [answer(A, B, "different", 300)] });
    assert.equal(stored()[`${A}|${B}`].verdict, "different", "a newer answer does");
  });

  it("ignores answers that aren't real ones", async () => {
    await push({
      decisions: [answer(A, A, "same", 1), answer("x", B, "same", 1), answer(A, C, "same", -5), answer(A, C, "maybe", 7)],
    });
    assert.deepEqual(Object.keys(stored()), [`${A}|${C}`]);
    assert.equal(stored()[`${A}|${C}`].verdict, "different", "anything but same means different");
  });

  it("doesn't write the file when nothing changed", async () => {
    await push({ decisions: [answer(A, B, "same", 100)] });
    files.delete("clubs/dave-club/people.json");
    files.set("clubs/dave-club/people.json", JSON.stringify({ decisions: { [`${A}|${B}`]: answer(A, B, "same", 100) } }));
    const before = files.get("clubs/dave-club/people.json");
    await push({ decisions: [answer(A, B, "same", 100)] });
    assert.equal(files.get("clubs/dave-club/people.json"), before);
  });

  it("adds the answers to a built snapshot too", async () => {
    files.set(
      "clubs/dave-club/snapshot.json",
      JSON.stringify({ schema_version: 1, club_id: "dave-club", drivers: [], races: [{ fingerprint: "f1" }] }),
    );
    await push({ decisions: [answer(A, B, "same", 100)] });
    const snap = await snapshot();
    assert.equal(snap.races.length, 1, "the built snapshot is kept");
    assert.equal(snap.decisions.length, 1);
  });

  it("sends an empty list when there are no answers yet", async () => {
    assert.deepEqual((await snapshot()).decisions, []);
  });
});

describe("race data and lap times (#1328)", () => {
  let files;
  let e;
  beforeEach(() => {
    files = fakeGithub();
    e = env();
  });

  const entries = [
    { rank: 1, kind: "driver", name: "Ally", nickname: "Ally", stats: { laps: 40, best_ms: 4812 } },
    { rank: 2, kind: "driver", name: "Bob", nickname: "Bob" },
  ];
  const race = (over = {}) => ({ fingerprint: "fp1", timestamp: 100, race_name: "Club Night", entries, ...over });
  const heats = [{ heat: 1, lanes: [{ lane: 0, laps_ms: [5120, 4980, 4812] }] }];

  async function push(r) {
    const resp = await worker.fetch(
      post("/api/clubs/dave-club/sync", { races: [r] }, { Authorization: "Bearer dave-key" }),
      e,
    );
    return resp.json();
  }
  async function snapshot() {
    const resp = await worker.fetch(
      new Request("https://hub.test/api/clubs/dave-club/snapshot", { headers: { Authorization: "Bearer dave-key" } }),
      e,
    );
    return resp.json();
  }
  const stored = () => JSON.parse(files.get("clubs/dave-club/races/100_fp1.json"));

  it("stores the lap times for the website", async () => {
    await push(race({ stats_version: 2, heats }));
    assert.deepEqual(stored().heats, heats);
    assert.equal(stored().entries[0].stats.best_ms, 4812);
  });

  it("leaves the lap times out of what PCs download, from the race files", async () => {
    await push(race({ stats_version: 2, heats }));
    const snap = await snapshot();
    assert.equal(snap.races.length, 1);
    assert.equal(snap.races[0].heats, undefined, "no lap times for the PCs");
    assert.equal(snap.races[0].entries[0].stats.best_ms, 4812, "the totals stay");
  });

  it("leaves the lap times out of a built snapshot too", async () => {
    files.set(
      "clubs/dave-club/snapshot.json",
      JSON.stringify({ schema_version: 1, drivers: [], races: [race({ stats_version: 2, heats })] }),
    );
    const snap = await snapshot();
    assert.equal(snap.races[0].heats, undefined);
    assert.equal(snap.races[0].stats_version, 2);
  });

  it("replaces a stored race only with a copy that has more race data", async () => {
    await push(race());
    let res = await push(race({ race_name: "renamed" }));
    assert.equal(res.skipped, 1, "the same data again is skipped");
    assert.equal(stored().race_name, "Club Night");

    res = await push(race({ stats_version: 1 }));
    assert.equal(res.committed, 1, "totals added to an old race");
    res = await push(race({ stats_version: 2, heats }));
    assert.equal(res.committed, 1, "lap times added");
    assert.deepEqual(stored().heats, heats);

    res = await push(race({ stats_version: 1 }));
    assert.equal(res.skipped, 1, "less data never replaces more");
    assert.deepEqual(stored().heats, heats);
  });
});

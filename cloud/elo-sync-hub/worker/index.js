/**
 * Race Coordinator AI - Club ELO Sync Hub (Cloudflare Worker)
 *
 * Acts as an authenticated multi-club write/read relay in front of a GitHub repository.
 * Track computers never hold GitHub credentials or run git CLI; they authenticate with
 * per-club/track keys (`CLUB_KEYS_JSON` secret) and exchange lightweight `.rcelo.json` bundles.
 *
 * Community rankings: clubs register themselves (POST /api/register) and send their ratings as
 * Race Coordinator AI shows them (POST /api/clubs/<id>/ratings). Needs the CLUBS KV namespace.
 */

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Track-Id",
      ...extraHeaders,
    },
  });
}

function sanitizeSlug(value) {
  const clean = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "default-club";
}

function canonicalPersonKey(name, nickname) {
  const n = String(name || "").trim().toLowerCase();
  const k = String(nickname || name || "").trim().toLowerCase();
  return `${n}|${k}`;
}

/** A driver's global id as the app sends it, or "" when there is none or it isn't one. */
function cleanUid(value) {
  const uid = String(value || "").trim();
  return /^[A-Za-z0-9:_-]{1,80}$/.test(uid) ? uid : "";
}

/** A note when only the name or only the nickname matches another known driver, else null. */
function nameClash(driverIndex, nameToKey, nickToKey, key, name, nickname) {
  const byName = nameToKey.get(name.toLowerCase());
  if (byName && byName !== key) {
    const other = driverIndex[byName];
    if (String(other.nickname || "").toLowerCase() !== nickname.toLowerCase()) {
      return { type: "NAME_COLLISION", name, nickname, existing: other };
    }
  }
  const byNick = nickToKey.get(nickname.toLowerCase());
  if (byNick && byNick !== key) {
    const other = driverIndex[byNick];
    if (String(other.name || "").toLowerCase() !== name.toLowerCase()) {
      return { type: "NICKNAME_COLLISION", name, nickname, existing: other };
    }
  }
  return null;
}

// Race data (#1328): lap times are stored for the website, but PCs never download them (every PC
// pulls all the club's races on each sync), so the snapshot leaves them out.
function withoutLapTimes(races) {
  return Array.isArray(races) ? races.map(({ heats, ...race }) => race) : [];
}

/** True when an incoming race carries more race data than the stored copy. */
function hasMoreData(incoming, storedText) {
  let stored = {};
  try {
    stored = JSON.parse(storedText);
  } catch {
    return true;
  }
  return (Number(incoming?.stats_version) || 0) > (Number(stored?.stats_version) || 0);
}

// "Same person?" answers (#1328): one per pair of driver ids, the newest one wins. The hub keeps
// them in clubs/<id>/people.json and sends them back with the snapshot, so every PC learns them.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_DECISIONS_PER_PUSH = 5000;

/** A clean answer, or null when it isn't one. */
function cleanDecision(d) {
  const x = String(d?.a || "").trim().toLowerCase();
  const y = String(d?.b || "").trim().toLowerCase();
  const at = Number(d?.at);
  if (!UUID_RE.test(x) || !UUID_RE.test(y) || x === y || !Number.isFinite(at) || at < 0) return null;
  const pc = String(d?.installation_id || "").trim().toLowerCase();
  return {
    a: x < y ? x : y,
    b: x < y ? y : x,
    verdict: String(d?.verdict || "").toLowerCase() === "same" ? "same" : "different",
    at,
    ...(UUID_RE.test(pc) ? { installation_id: pc } : {}),
  };
}

/** Merges answers into the stored ones (keyed "a|b"); an answer only replaces an older one. */
function mergeDecisions(stored, incoming) {
  let changed = false;
  for (const raw of incoming.slice(0, MAX_DECISIONS_PER_PUSH)) {
    const d = cleanDecision(raw);
    if (!d) continue;
    const key = `${d.a}|${d.b}`;
    if (!stored[key] || d.at > stored[key].at) {
      stored[key] = d;
      changed = true;
    }
  }
  return changed;
}

async function loadDecisions(env, clubId) {
  const file = await getRepoFile(env, `clubs/${clubId}/people.json`);
  let decisions = {};
  if (file) {
    try {
      decisions = JSON.parse(file.text).decisions || {};
    } catch {
      decisions = {};
    }
  }
  return { file, decisions };
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64) {
  const binary = atob(b64.replace(/\n/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function githubRequest(env, method, apiPath, bodyObj = null) {
  const url = `https://api.github.com/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}${apiPath}`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "rcai-elo-sync-worker",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (bodyObj !== null) {
    headers["Content-Type"] = "application/json";
  }
  return fetch(url, {
    method,
    headers,
    body: bodyObj !== null ? JSON.stringify(bodyObj) : undefined,
  });
}

async function getRepoFile(env, filePath) {
  const resp = await githubRequest(env, "GET", `/contents/${filePath}`);
  if (resp.status === 404) {
    return null;
  }
  if (!resp.ok) {
    throw new Error(`GitHub GET ${filePath} failed (${resp.status})`);
  }
  const data = await resp.json();
  return {
    sha: data.sha,
    text: decodeBase64Utf8(data.content || ""),
  };
}

async function putRepoFile(env, filePath, contentText, message, sha = undefined) {
  const payload = {
    message,
    content: encodeBase64Utf8(contentText),
  };
  if (sha) {
    payload.sha = sha;
  }
  const resp = await githubRequest(env, "PUT", `/contents/${filePath}`, payload);
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`GitHub PUT ${filePath} failed (${resp.status}): ${errText}`);
  }
  return resp.json();
}

function authorizeClub(request, env, clubId) {
  let clubKeys = {};
  try {
    clubKeys = JSON.parse(env.CLUB_KEYS_JSON || "{}");
  } catch {
    return false;
  }
  const allowed = clubKeys[clubId];
  if (!allowed) return false;

  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : auth.trim();
  if (!token) return false;

  if (Array.isArray(allowed)) {
    return allowed.includes(token);
  }
  if (typeof allowed === "object") {
    const trackId = request.headers.get("X-Track-Id") || "";
    if (trackId && allowed[trackId] === token) return true;
    return Object.values(allowed).includes(token);
  }
  return allowed === token;
}

async function handleSyncPush(request, env, clubId) {
  let incoming;
  try {
    incoming = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const races = Array.isArray(incoming?.races) ? incoming.races : [];
  const drivers = Array.isArray(incoming?.drivers) ? incoming.drivers : [];

  // The club's list of drivers seen so far. The hub never decides who is who: a name clash is
  // stored and noted, and the apps sort it out (#1328). So an upload is never refused over names.
  const driversPath = `clubs/${clubId}/drivers.json`;
  const existingDriversFile = await getRepoFile(env, driversPath);
  const driverIndex = existingDriversFile ? JSON.parse(existingDriversFile.text) : {};
  const nameToKey = new Map();
  const nickToKey = new Map();
  for (const [k, d] of Object.entries(driverIndex)) {
    nameToKey.set(String(d.name || "").trim().toLowerCase(), k);
    nickToKey.set(String(d.nickname || "").trim().toLowerCase(), k);
  }

  // The bundle's driver list holds the sending PC's current names; race entries hold the names
  // as they were at the time of the race, so only the former may rename a known driver.
  const candidateDrivers = drivers.map((p) => ({ person: p, current: true }));
  for (const r of races) {
    for (const e of r.entries || []) {
      if (e.kind === "team") {
        for (const m of e.team_members || []) candidateDrivers.push({ person: m, current: false });
      } else {
        candidateDrivers.push({
          person: { name: e.name, nickname: e.nickname, uid: e.uid, home_track: r.source_track_name || "" },
          current: false,
        });
      }
    }
  }

  const notes = [];
  let driversUpdated = false;
  for (const { person: p, current } of candidateDrivers) {
    const name = String(p?.name || "").trim();
    const nickname = String(p?.nickname || name).trim();
    if (!name) continue;
    const uid = cleanUid(p?.uid);
    const key = uid ? `uid:${uid}` : canonicalPersonKey(name, nickname);
    const known = driverIndex[key];
    if (!known) {
      const clash = nameClash(driverIndex, nameToKey, nickToKey, key, name, nickname);
      if (clash) notes.push(clash);
      driverIndex[key] = {
        name,
        nickname,
        home_track: String(p?.home_track || "").trim(),
        ...(uid ? { uid } : {}),
      };
      nameToKey.set(name.toLowerCase(), key);
      nickToKey.set(nickname.toLowerCase(), key);
      driversUpdated = true;
    } else if (uid && current && (known.name !== name || known.nickname !== nickname)) {
      driverIndex[key] = { ...known, name, nickname };
      nameToKey.set(name.toLowerCase(), key);
      nickToKey.set(nickname.toLowerCase(), key);
      driversUpdated = true;
    }
  }

  if (driversUpdated || !existingDriversFile) {
    await putRepoFile(
      env,
      driversPath,
      JSON.stringify(driverIndex, null, 2),
      `[${clubId}] update driver registry`,
      existingDriversFile?.sha,
    );
  }

  const incomingDecisions = Array.isArray(incoming?.decisions) ? incoming.decisions : [];
  if (incomingDecisions.length > 0) {
    const { file, decisions } = await loadDecisions(env, clubId);
    if (mergeDecisions(decisions, incomingDecisions)) {
      await putRepoFile(
        env,
        `clubs/${clubId}/people.json`,
        JSON.stringify({ decisions }, null, 2),
        `[${clubId}] update "same person" answers`,
        file?.sha,
      );
    }
  }

  let committed = 0;
  let skipped = 0;
  for (const race of races) {
    if (!race || !Array.isArray(race.entries) || race.entries.length < 2 || !race.timestamp) {
      skipped++;
      continue;
    }
    const fp = String(race.fingerprint || "").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!fp) {
      skipped++;
      continue;
    }
    const ts = Number(race.timestamp) || 0;
    const racePath = `clubs/${clubId}/races/${ts}_${fp}.json`;
    const existing = await getRepoFile(env, racePath);
    // A race already stored is only replaced by a copy with more race data (#1328: a higher
    // stats_version, e.g. lap times added), so nothing is uploaded twice for no reason.
    if (existing && !hasMoreData(race, existing.text)) {
      skipped++;
      continue;
    }
    await putRepoFile(
      env,
      racePath,
      JSON.stringify({ ...race, club_id: clubId, fingerprint: fp }, null, 2),
      `[${clubId}] race ${race.race_name || fp} (${race.source_track_name || "track"})`,
      existing?.sha,
    );
    committed++;
  }

  return jsonResponse({ ok: true, club_id: clubId, committed, skipped, notes });
}

async function handleSnapshotPull(env, clubId) {
  const snapshotPath = `clubs/${clubId}/snapshot.json`;
  const snapshotFile = await getRepoFile(env, snapshotPath);
  const { decisions } = await loadDecisions(env, clubId);
  if (snapshotFile) {
    const snapshot = JSON.parse(snapshotFile.text);
    snapshot.decisions = Object.values(decisions);
    snapshot.races = withoutLapTimes(snapshot.races);
    return jsonResponse(snapshot);
  }

  // Fallback before first Action build: assemble directly from drivers.json + races directory
  const driversFile = await getRepoFile(env, `clubs/${clubId}/drivers.json`);
  const driverMap = driversFile ? JSON.parse(driversFile.text) : {};
  const listResp = await githubRequest(env, "GET", `/contents/clubs/${clubId}/races`);
  const races = [];
  if (listResp.ok) {
    const entries = await listResp.json();
    if (Array.isArray(entries)) {
      for (const item of entries) {
        if (item.type === "file" && item.name.endsWith(".json")) {
          const rf = await getRepoFile(env, item.path);
          if (rf) races.push(JSON.parse(rf.text));
        }
      }
    }
  }
  return jsonResponse({
    schema_version: 1,
    exported_at: Date.now(),
    club_id: clubId,
    source_track_id: "hub",
    source_track_name: clubId,
    drivers: Object.values(driverMap),
    races: withoutLapTimes(races),
    decisions: Object.values(decisions),
  });
}

// ---------------------------------------------------------------------------------------------
// Community rankings (#1252): clubs register themselves and send their ratings as the app shows
// them. Needs a KV namespace bound as CLUBS, and SITE_URL (the rankings website) as a variable.
// ---------------------------------------------------------------------------------------------

const COMMUNITY_LIMITS = {
  maxBodyBytes: 1_500_000,
  maxDrivers: 2000,
  maxHistoryPoints: 5000,
  maxRecentRaces: 20,
  maxText: 60,
  registrationsPerHourPerIp: 5,
  uploadsPerHourPerClub: 60,
};

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanText(value, max = COMMUNITY_LIMITS.maxText) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function bearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  return (auth.startsWith("Bearer ") ? auth.slice(7) : auth).trim();
}

/** Counts a request in an hourly window; false once the limit is reached. */
async function underRateLimit(env, bucket, limit) {
  const hour = Math.floor(Date.now() / 3_600_000);
  const key = `rl:${bucket}:${hour}`;
  const count = Number((await env.CLUBS.get(key)) || "0");
  if (count >= limit) return false;
  await env.CLUBS.put(key, String(count + 1), { expirationTtl: 7200 });
  return true;
}

async function getCommunityClub(env, clubId) {
  if (!env.CLUBS) return null;
  const raw = await env.CLUBS.get(`club:${clubId}`);
  return raw ? JSON.parse(raw) : null;
}

/** A registered community club with a matching key that isn't blocked. */
async function authorizeCommunity(request, env, clubId) {
  const club = await getCommunityClub(env, clubId);
  if (!club || club.blocked) return false;
  const blocked = String(env.BLOCKED_CLUBS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (blocked.includes(clubId)) return false;
  const token = bearerToken(request);
  return Boolean(token) && (await sha256Hex(token)) === club.key_hash;
}

/** Dave's per-club keys (CLUB_KEYS_JSON) or a registered community club. */
async function authorizeAny(request, env, clubId) {
  return authorizeClub(request, env, clubId) || (await authorizeCommunity(request, env, clubId));
}

function siteUrlFor(env, clubId) {
  const base = String(env.SITE_URL || "").replace(/\/+$/, "");
  return base ? `${base}/#/club/${encodeURIComponent(clubId)}` : "";
}

async function handleRegister(request, env) {
  if (!env.CLUBS) {
    return jsonResponse({ error: "Community rankings aren't set up on this hub" }, 503);
  }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await underRateLimit(env, `reg:${ip}`, COMMUNITY_LIMITS.registrationsPerHourPerIp))) {
    return jsonResponse({ error: "Too many registrations, try again later" }, 429);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }
  const name = cleanText(body?.name);
  const location = cleanText(body?.location);
  if (!name) {
    return jsonResponse({ error: "A club name is required" }, 400);
  }

  let clubId = "";
  for (let attempt = 0; attempt < 5 && !clubId; attempt++) {
    const candidate = `${sanitizeSlug(name).slice(0, 40)}-${randomHex(2)}`;
    if (!(await getCommunityClub(env, candidate))) clubId = candidate;
  }
  if (!clubId) {
    return jsonResponse({ error: "Couldn't create a club id, try again" }, 500);
  }

  const key = randomHex(32);
  const keyHash = await sha256Hex(key);
  const record = {
    name,
    location,
    key_hash: keyHash,
    created_at: Date.now(),
    blocked: false,
  };
  await env.CLUBS.put(`club:${clubId}`, JSON.stringify(record));
  await env.CLUBS.put(`token:${keyHash}`, clubId);
  await putRepoFile(
    env,
    `clubs/${clubId}/club.json`,
    JSON.stringify({ id: clubId, name, location, created_at: record.created_at }, null, 2),
    `chore(elo): register club ${clubId}`,
  );
  return jsonResponse({ club_id: clubId, key, website_url: siteUrlFor(env, clubId) }, 201);
}

function isClubBlocked(env, clubId) {
  const blocked = String(env.BLOCKED_CLUBS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return blocked.includes(clubId);
}

function findClubIdsByStaticKey(env, token) {
  let clubKeys = {};
  try {
    clubKeys = JSON.parse(env.CLUB_KEYS_JSON || "{}");
  } catch {
    return [];
  }
  const matches = [];
  for (const [cid, allowed] of Object.entries(clubKeys)) {
    if (!allowed) continue;
    if (Array.isArray(allowed) && allowed.includes(token)) {
      matches.push(cid);
    } else if (typeof allowed === "object" && Object.values(allowed).includes(token)) {
      matches.push(cid);
    } else if (allowed === token) {
      matches.push(cid);
    }
  }
  return matches;
}

async function handleLookup(request, env) {
  const token = bearerToken(request);
  if (!token) {
    return jsonResponse({ error: "Access key is required" }, 401);
  }
  if (env.CLUBS) {
    const keyHash = await sha256Hex(token);
    const clubId = await env.CLUBS.get(`token:${keyHash}`);
    if (clubId && !isClubBlocked(env, clubId)) {
      const club = await getCommunityClub(env, clubId);
      if (club && !club.blocked) {
        return jsonResponse({
          club_id: clubId,
          name: club.name || clubId,
          location: club.location || "",
          website_url: siteUrlFor(env, clubId),
        });
      }
    }
  }
  const matches = findClubIdsByStaticKey(env, token).filter((cid) => !isClubBlocked(env, cid));
  if (matches.length > 0) {
    const hint = new URL(request.url).searchParams.get("club") || "";
    const slugHint = hint ? sanitizeSlug(hint) : "";
    const chosen = slugHint && matches.includes(slugHint) ? slugHint : matches[0];
    return jsonResponse({
      club_id: chosen,
      name: hint || chosen,
      location: "",
      website_url: siteUrlFor(env, chosen),
    });
  }
  return jsonResponse({ error: "Unauthorized club or track key" }, 401);
}

function finite(n, min, max) {
  const v = Number(n);
  return Number.isFinite(v) && v >= min && v <= max ? v : null;
}

/** Keeps only the fields the website shows, with sane values; null when it isn't a snapshot. */
function cleanSnapshot(input) {
  if (!input || input.schema_version !== 1 || !Array.isArray(input.drivers)) return null;
  if (input.drivers.length > COMMUNITY_LIMITS.maxDrivers) return null;
  const drivers = [];
  for (const d of input.drivers) {
    const rating = finite(d?.rating, 0, 10000);
    const display = cleanText(d?.display, 40);
    const key = cleanText(d?.key, 32).replace(/[^a-z0-9]/gi, "");
    if (rating === null || !display || !key) continue;
    const history = Array.isArray(d.history)
      ? d.history
          .slice(-COMMUNITY_LIMITS.maxHistoryPoints)
          .map((p) => [finite(p?.[0], 0, 1e14), finite(p?.[1], 0, 10000)])
          .filter((p) => p[0] !== null && p[1] !== null)
      : [];
    // The driver's global ids (#1328): the website finds their laps in the race files by them.
    const uids = Array.isArray(d.uids) ? [...new Set(d.uids.slice(0, 20).map(cleanUid).filter(Boolean))] : [];
    drivers.push({
      key,
      display,
      position: finite(d.position, 1, 100000) ?? drivers.length + 1,
      rating,
      change: finite(d.change, -10000, 10000) ?? 0,
      races: finite(d.races, 0, 1e7) ?? 0,
      wins: finite(d.wins, 0, 1e7) ?? 0,
      podiums: finite(d.podiums, 0, 1e7) ?? 0,
      provisional: Boolean(d.provisional),
      last_raced: finite(d.last_raced, 0, 1e14) ?? 0,
      history,
      ...(uids.length ? { uids } : {}),
    });
  }
  const races = Array.isArray(input.recent_races)
    ? input.recent_races.slice(0, COMMUNITY_LIMITS.maxRecentRaces).map((r) => ({
        name: cleanText(r?.name),
        track: cleanText(r?.track),
        date: finite(r?.date, 0, 1e14) ?? 0,
        drivers: finite(r?.drivers, 0, 1000) ?? 0,
        podium: Array.isArray(r?.podium) ? r.podium.slice(0, 3).map((p) => cleanText(p, 40)) : [],
      }))
    : [];
  return {
    schema_version: 1,
    generated_at: finite(input.generated_at, 0, 1e14) ?? Date.now(),
    received_at: Date.now(),
    race_count: finite(input.race_count, 0, 1e7) ?? 0,
    drivers,
    recent_races: races,
  };
}

async function handleRatingsUpload(request, env, clubId) {
  const length = Number(request.headers.get("Content-Length") || "0");
  if (length > COMMUNITY_LIMITS.maxBodyBytes) {
    return jsonResponse({ error: "Snapshot too large" }, 413);
  }
  if (env.CLUBS && !(await underRateLimit(env, `up:${clubId}`, COMMUNITY_LIMITS.uploadsPerHourPerClub))) {
    return jsonResponse({ error: "Too many uploads, try again later" }, 429);
  }
  const text = await request.text();
  if (text.length > COMMUNITY_LIMITS.maxBodyBytes) {
    return jsonResponse({ error: "Snapshot too large" }, 413);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }
  const snapshot = cleanSnapshot(parsed);
  if (!snapshot) {
    return jsonResponse({ error: "Not a ratings snapshot" }, 400);
  }
  const club = await getCommunityClub(env, clubId);
  snapshot.club = {
    id: clubId,
    name: cleanText(club?.name || parsed?.club?.name || clubId),
    location: cleanText(club?.location || parsed?.club?.location || ""),
  };
  // A club can rename itself from the app; keep the hub's record in step.
  const sentName = cleanText(parsed?.club?.name);
  const sentLocation = cleanText(parsed?.club?.location);
  if (club && sentName && (sentName !== club.name || sentLocation !== club.location)) {
    club.name = sentName;
    club.location = sentLocation;
    await env.CLUBS.put(`club:${clubId}`, JSON.stringify(club));
    snapshot.club.name = sentName;
    snapshot.club.location = sentLocation;
  }
  const path = `clubs/${clubId}/ratings.json`;
  const existing = await getRepoFile(env, path);
  await putRepoFile(
    env,
    path,
    JSON.stringify(snapshot),
    `chore(elo): ratings for ${clubId}`,
    existing?.sha,
  );
  return jsonResponse({ ok: true, drivers: snapshot.drivers.length, website_url: siteUrlFor(env, clubId) });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return jsonResponse({ ok: true }, 204);
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/register" && request.method === "POST") {
      try {
        return await handleRegister(request, env);
      } catch (err) {
        return jsonResponse({ error: err.message || "Hub error" }, 500);
      }
    }
    if (url.pathname === "/api/lookup" && request.method === "GET") {
      try {
        return await handleLookup(request, env);
      } catch (err) {
        return jsonResponse({ error: err.message || "Hub error" }, 500);
      }
    }
    const match = url.pathname.match(/^\/api\/clubs\/([^/]+)\/(sync|upload-bundle|snapshot|ratings)$/);
    if (!match) {
      return jsonResponse({ error: "Not found" }, 404);
    }

    const clubId = sanitizeSlug(match[1]);
    const action = match[2];
    if (!(await authorizeAny(request, env, clubId))) {
      return jsonResponse({ error: "Unauthorized club or track key" }, 401);
    }

    try {
      if (action === "ratings" && request.method === "POST") {
        return await handleRatingsUpload(request, env, clubId);
      }
      if ((action === "sync" || action === "upload-bundle") && request.method === "POST") {
        return await handleSyncPush(request, env, clubId);
      }
      if (action === "snapshot" && request.method === "GET") {
        return await handleSnapshotPull(env, clubId);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    } catch (err) {
      return jsonResponse({ error: err.message || "Hub error" }, 500);
    }
  },
};

/**
 * Race Coordinator AI - Club ELO Sync Hub (Cloudflare Worker)
 *
 * Acts as an authenticated multi-club write/read relay in front of a GitHub repository.
 * Track computers never hold GitHub credentials or run git CLI; they authenticate with
 * per-club/track keys (`CLUB_KEYS_JSON` secret) and exchange lightweight `.rcelo.json` bundles.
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

  // Load existing club drivers index to preserve global (name, nickname) uniqueness per club
  const driversPath = `clubs/${clubId}/drivers.json`;
  const existingDriversFile = await getRepoFile(env, driversPath);
  const driverIndex = existingDriversFile ? JSON.parse(existingDriversFile.text) : {};
  const nameToKey = new Map();
  const nickToKey = new Map();
  for (const [k, d] of Object.entries(driverIndex)) {
    nameToKey.set(String(d.name || "").trim().toLowerCase(), k);
    nickToKey.set(String(d.nickname || "").trim().toLowerCase(), k);
  }

  const conflicts = [];
  let driversUpdated = false;
  const candidateDrivers = [...drivers];
  for (const r of races) {
    for (const e of r.entries || []) {
      if (e.kind === "team") {
        for (const m of e.team_members || []) candidateDrivers.push(m);
      } else {
        candidateDrivers.push({ name: e.name, nickname: e.nickname, home_track: r.source_track_name || "" });
      }
    }
  }

  for (const p of candidateDrivers) {
    const name = String(p?.name || "").trim();
    const nickname = String(p?.nickname || name).trim();
    if (!name) continue;
    const key = canonicalPersonKey(name, nickname);
    if (!driverIndex[key]) {
      const existingByName = nameToKey.get(name.toLowerCase());
      const existingByNick = nickToKey.get(nickname.toLowerCase());
      if (existingByName && existingByName !== key) {
        conflicts.push({ type: "NAME_COLLISION", name, nickname, existing: driverIndex[existingByName] });
      } else if (existingByNick && existingByNick !== key) {
        conflicts.push({ type: "NICKNAME_COLLISION", name, nickname, existing: driverIndex[existingByNick] });
      } else {
        driverIndex[key] = { name, nickname, home_track: String(p?.home_track || "").trim() };
        nameToKey.set(name.toLowerCase(), key);
        nickToKey.set(nickname.toLowerCase(), key);
        driversUpdated = true;
      }
    }
  }

  if (conflicts.length > 0) {
    return jsonResponse(
      { error: "Driver name/nickname collision inside club", conflicts },
      409,
    );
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
    if (existing) {
      skipped++;
      continue;
    }
    await putRepoFile(
      env,
      racePath,
      JSON.stringify({ ...race, club_id: clubId, fingerprint: fp }, null, 2),
      `[${clubId}] race ${race.race_name || fp} (${race.source_track_name || "track"})`,
    );
    committed++;
  }

  return jsonResponse({ ok: true, club_id: clubId, committed, skipped });
}

async function handleSnapshotPull(env, clubId) {
  const snapshotPath = `clubs/${clubId}/snapshot.json`;
  const snapshotFile = await getRepoFile(env, snapshotPath);
  if (snapshotFile) {
    return new Response(snapshotFile.text, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    });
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
    races,
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return jsonResponse({ ok: true }, 204);
    }

    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/clubs\/([^/]+)\/(sync|upload-bundle|snapshot)$/);
    if (!match) {
      return jsonResponse({ error: "Not found" }, 404);
    }

    const clubId = sanitizeSlug(match[1]);
    const action = match[2];
    if (!authorizeClub(request, env, clubId)) {
      return jsonResponse({ error: "Unauthorized club or track key" }, 401);
    }

    try {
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

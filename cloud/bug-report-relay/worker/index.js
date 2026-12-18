/**
 * Race Coordinator AI - Bug Report Relay (Cloudflare Worker + R2)
 *
 * Accepts sanitized bug reports (title, description, scrubbed logs, and screenshots) from
 * Race Coordinator AI installations, stores binary screenshots and full scrubbed logs in R2,
 * and creates a public GitHub issue in `daufderheide/racecoordinator_ai` without requiring
 * track computers or users to have GitHub credentials.
 */

const LIMITS = {
  maxRequestBytes: 14 * 1024 * 1024, // 14 MB JSON body
  maxTitleLength: 256,
  maxBodyLength: 25_000,
  maxLogsLength: 512 * 1024, // 512 KB scrubbed text
  maxInlineLogsLength: 24_000, // Keep issue body well under GitHub's 65,536-char limit
  maxScreenshots: 5,
  maxScreenshotBytes: 4 * 1024 * 1024, // 4 MB decoded per image
  reportsPerHourPerIp: 5,
};

const ALLOWED_IMAGE_TYPES = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_FILENAME_RE = /^[A-Za-z0-9._-]{1,100}$/;
const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,36}[a-zA-Z0-9])?$/;

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      ...extraHeaders,
    },
  });
}

function decodeBase64ToUint8Array(base64) {
  const cleaned = String(base64 || "")
    .replace(/^data:[^;]+;base64,/, "")
    .replace(/\s+/g, "");
  if (!cleaned) {
    return new Uint8Array(0);
  }
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hashIp(ip) {
  const data = new TextEncoder().encode(ip || "unknown");
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function checkRateLimit(env, ip) {
  if (!env.RATE_LIMIT) {
    return true;
  }
  const hourBucket = Math.floor(Date.now() / 3_600_000);
  const ipHash = await hashIp(ip);
  const key = `rl:${hourBucket}:${ipHash}`;
  const current = Number((await env.RATE_LIMIT.get(key)) || "0");
  if (current >= LIMITS.reportsPerHourPerIp) {
    return false;
  }
  await env.RATE_LIMIT.put(key, String(current + 1), { expirationTtl: 7200 });
  return true;
}

function tailForInlineMarkdown(logs, maxChars) {
  if (!logs || logs.length <= maxChars) {
    return { text: logs, truncated: false };
  }
  const sliced = logs.slice(-maxChars);
  const firstNewline = sliced.indexOf("\n");
  const cleanTail = firstNewline >= 0 ? sliced.slice(firstNewline + 1) : sliced;
  return { text: cleanTail, truncated: true };
}

function escapeFence(text) {
  // Prevent triple-backtick log lines from breaking out of the Markdown code fence
  return String(text || "").replace(/```/g, "``\u200b`");
}

function buildIssueMarkdown({
  userBody,
  githubUsername,
  screenshotUrls,
  logs,
  includeLogs,
  logAttachmentUrl,
}) {
  const sections = [];
  if (githubUsername) {
    sections.push(`**Reported by:** @${githubUsername}`);
  }
  sections.push(userBody.trim());

  if (screenshotUrls.length > 0) {
    const lines = screenshotUrls.map(
      (item, idx) => `![${item.alt || `Screenshot ${idx + 1}`}](${item.url})`,
    );
    sections.push(`### Screenshots\n\n${lines.join("\n\n")}`);
  }

  if (includeLogs && logs && logs.trim()) {
    const logLines = [];
    if (logAttachmentUrl) {
      logLines.push(`[Download full scrubbed log](${logAttachmentUrl})\n`);
    }
    const { text: inlineLogs, truncated } = tailForInlineMarkdown(
      logs.trim(),
      LIMITS.maxInlineLogsLength,
    );
    const summaryLabel = truncated
      ? "Scrubbed Diagnostic Logs (most recent entries)"
      : "Scrubbed Diagnostic Logs";
    logLines.push(
      `<details>\n<summary>${summaryLabel}</summary>\n\n\`\`\`text\n${escapeFence(inlineLogs)}\n\`\`\`\n\n</details>`,
    );
    sections.push(`### Diagnostic Logs\n\n${logLines.join("\n")}`);
  } else if (!includeLogs) {
    sections.push(`### Diagnostic Logs\n\n_User opted out of attaching logs._`);
  }

  return sections.join("\n\n---\n\n");
}

async function handleSubmitReport(request, env, origin) {
  const contentLength = Number(request.headers.get("Content-Length") || "0");
  if (contentLength > LIMITS.maxRequestBytes) {
    return jsonResponse({ error: "Report payload is too large" }, 413);
  }

  if (!env.GITHUB_TOKEN) {
    return jsonResponse({ error: "Relay is missing GITHUB_TOKEN configuration" }, 500);
  }

  const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await checkRateLimit(env, clientIp))) {
    return jsonResponse(
      { error: "Too many bug reports submitted recently. Please try again later." },
      429,
    );
  }

  const rawText = await request.text();
  if (rawText.length > LIMITS.maxRequestBytes) {
    return jsonResponse({ error: "Report payload is too large" }, 413);
  }

  let payload;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const title = String(payload?.title || "").trim().slice(0, LIMITS.maxTitleLength);
  const userBody = String(payload?.body || "").trim().slice(0, LIMITS.maxBodyLength);
  const rawGithubUsername = String(payload?.githubUsername || "")
    .trim()
    .replace(/^@+/, "");
  if (rawGithubUsername && !GITHUB_USERNAME_RE.test(rawGithubUsername)) {
    return jsonResponse({ error: "Invalid GitHub username format" }, 400);
  }
  if (!title) {
    return jsonResponse({ error: "Bug report title is required" }, 400);
  }
  if (!userBody) {
    return jsonResponse({ error: "Bug report description is required" }, 400);
  }

  const includeLogs = payload?.includeLogs !== false;
  let logs = typeof payload?.logs === "string" ? payload.logs : "";
  if (logs.length > LIMITS.maxLogsLength) {
    logs = logs.slice(-LIMITS.maxLogsLength);
  }

  const screenshotsInput = Array.isArray(payload?.screenshots) ? payload.screenshots : [];
  if (screenshotsInput.length > LIMITS.maxScreenshots) {
    return jsonResponse(
      { error: `Maximum ${LIMITS.maxScreenshots} screenshots allowed` },
      400,
    );
  }

  const reportId = crypto.randomUUID();
  const screenshotUrls = [];

  if (screenshotsInput.length > 0 && !env.ATTACHMENTS) {
    return jsonResponse(
      { error: "Screenshot storage (R2 ATTACHMENTS) is not configured on this relay" },
      500,
    );
  }

  for (let i = 0; i < screenshotsInput.length; i++) {
    const item = screenshotsInput[i];
    const contentType = String(item?.contentType || "").toLowerCase();
    const ext = ALLOWED_IMAGE_TYPES.get(contentType);
    if (!ext) {
      return jsonResponse({ error: `Unsupported screenshot type: ${contentType}` }, 400);
    }

    let bytes;
    try {
      bytes = decodeBase64ToUint8Array(item?.dataBase64);
    } catch {
      return jsonResponse({ error: `Invalid base64 image data at index ${i}` }, 400);
    }

    if (bytes.byteLength === 0 || bytes.byteLength > LIMITS.maxScreenshotBytes) {
      return jsonResponse(
        { error: `Screenshot ${i + 1} must be between 1 byte and 4 MB` },
        400,
      );
    }

    const filename = `screenshot-${i + 1}.${ext}`;
    const objectKey = `reports/${reportId}/${filename}`;
    await env.ATTACHMENTS.put(objectKey, bytes, {
      httpMetadata: { contentType },
    });

    screenshotUrls.push({
      alt: `Screenshot ${i + 1}`,
      url: `${origin}/attachments/${reportId}/${filename}`,
    });
  }

  let logAttachmentUrl = "";
  if (includeLogs && logs.trim() && env.ATTACHMENTS) {
    const logFilename = "racecoordinator-scrubbed.log";
    const logKey = `reports/${reportId}/${logFilename}`;
    await env.ATTACHMENTS.put(logKey, new TextEncoder().encode(logs), {
      httpMetadata: { contentType: "text/plain; charset=utf-8" },
    });
    logAttachmentUrl = `${origin}/attachments/${reportId}/${logFilename}`;
  }

  const issueBody = buildIssueMarkdown({
    userBody,
    githubUsername: rawGithubUsername,
    screenshotUrls,
    logs,
    includeLogs,
    logAttachmentUrl,
  });

  const owner = env.GITHUB_OWNER || "daufderheide";
  const repo = env.GITHUB_REPO || "racecoordinator_ai";
  const issuePayload = {
    title,
    body: issueBody,
  };
  if (env.ISSUE_LABEL && String(env.ISSUE_LABEL).trim()) {
    issuePayload.labels = [String(env.ISSUE_LABEL).trim()];
  }

  const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "RaceCoordinatorAI-BugReporter",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify(issuePayload),
  });

  if (!ghRes.ok) {
    const errText = await ghRes.text();
    return jsonResponse(
      { error: `GitHub API error (${ghRes.status}): ${errText.slice(0, 300)}` },
      502,
    );
  }

  const created = await ghRes.json();
  return jsonResponse(
    {
      ok: true,
      issueNumber: created.number,
      issueUrl: created.html_url,
      reportId,
    },
    201,
  );
}

async function handleLookupGithubUser(env, usernameInput) {
  const username = String(usernameInput || "")
    .trim()
    .replace(/^@+/, "");
  if (!username || !GITHUB_USERNAME_RE.test(username)) {
    return jsonResponse({ exists: false, error: "Invalid GitHub username" }, 400);
  }

  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RaceCoordinatorAI-BugReporter",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  const ghRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
    method: "GET",
    headers,
  });
  if (ghRes.status === 404) {
    return jsonResponse({ exists: false, error: "GitHub user not found" }, 404);
  }
  if (!ghRes.ok) {
    return jsonResponse({ exists: false, error: `GitHub API error (${ghRes.status})` }, 502);
  }

  const user = await ghRes.json();
  return jsonResponse({
    exists: true,
    login: user.login || username,
    name: user.name || "",
    avatarUrl: user.avatar_url || "",
  });
}

async function handleGetAttachment(env, reportId, filename) {
  if (!env.ATTACHMENTS) {
    return new Response("Storage not configured", { status: 500 });
  }
  if (!UUID_RE.test(reportId) || !SAFE_FILENAME_RE.test(filename)) {
    return new Response("Invalid attachment path", { status: 400 });
  }

  const objectKey = `reports/${reportId}/${filename}`;
  const obj = await env.ATTACHMENTS.get(objectKey);
  if (!obj) {
    return new Response("Not found", { status: 404 });
  }

  const contentType = obj.httpMetadata?.contentType || "application/octet-stream";
  return new Response(obj.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return jsonResponse({ ok: true }, 204);
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/github-user" && request.method === "GET") {
      try {
        return await handleLookupGithubUser(env, url.searchParams.get("username"));
      } catch (err) {
        return jsonResponse({ exists: false, error: err?.message || "Lookup error" }, 500);
      }
    }

    if (url.pathname === "/api/report" && request.method === "POST") {
      try {
        return await handleSubmitReport(request, env, url.origin);
      } catch (err) {
        return jsonResponse({ error: err?.message || "Relay error" }, 500);
      }
    }

    const attachmentMatch = url.pathname.match(/^\/attachments\/([^/]+)\/([^/]+)$/);
    if (attachmentMatch && request.method === "GET") {
      try {
        return await handleGetAttachment(env, attachmentMatch[1], attachmentMatch[2]);
      } catch (err) {
        return new Response(err?.message || "Storage error", { status: 500 });
      }
    }

    return jsonResponse({ error: "Not found" }, 404);
  },
};

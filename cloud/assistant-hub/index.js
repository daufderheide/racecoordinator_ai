/**
 * Race Coordinator AI — Community Assistant Relay (Cloudflare Worker)
 *
 * Uses Cloudflare Workers AI free tier with per-installation daily rate limiting
 * so RC AI users get zero-setup conversational help and config suggestions.
 */

const WORKER_VERSION = "2026-12-16.2";
const DEFAULT_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
const DEFAULT_EMBED_MODEL = "@cf/baai/bge-m3";
const DEFAULT_DAILY_LIMIT = 25;
const DEFAULT_EMBED_DAILY_LIMIT = 150;
const MAX_EMBED_BATCH_SIZE = 64;

const VALID_ROUTES = [
  "/raceday-setup",
  "/race-editor",
  "/track-editor",
  "/driver-editor",
  "/team-editor",
  "/car-editor",
  "/event-editor",
  "/season-editor",
  "/layout-editor",
  "/asset-manager",
  "/database-manager",
  "/elo-explorer",
];

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, X-RCAI-Installation-Id, X-RCAI-Dev-Token, X-RCAI-Embed-Token",
      ...extraHeaders,
    },
  });
}

function todayKey(clientKey, prefix = "rl") {
  const day = new Date().toISOString().slice(0, 10);
  return `${prefix}:${day}:${clientKey}`;
}

export function extractJsonFromModelOutput(rawText) {
  if (!rawText) return null;
  if (typeof rawText === "object") {
    return rawText;
  }
  if (typeof rawText !== "string") {
    return null;
  }
  const stripped = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<thought>[\s\S]*?<\/thought>/gi, "")
    .replace(/<\|thought\|>[\s\S]*?(?:<\|\/thought\|>|<\|thought\|>)/gi, "")
    .trim();
  const trimmed = stripped || rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
    if (fence) {
      try {
        return JSON.parse(fence[1].trim());
      } catch {
        // continue
      }
    }
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function textFromCandidate(candidate) {
  if (typeof candidate === "string") {
    return candidate;
  }
  if (Array.isArray(candidate)) {
    return candidate
      .map((part) =>
        typeof part === "string"
          ? part
          : typeof part?.text === "string"
            ? part.text
            : "",
      )
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

export function extractStructuredAiReply(aiResult) {
  if (!aiResult) {
    return { parsed: null, rawText: "" };
  }

  // Workers AI may return:
  // 1) aiResult.response as an already-parsed object ({ answer, ... }) or string
  // 2) OpenAI-compatible aiResult.choices[0].message.content (string or parts array)
  // 3) Top-level { answer, ... } directly
  const msg = aiResult.choices?.[0]?.message;
  let candidate = null;
  if (aiResult.response !== undefined && aiResult.response !== null && aiResult.response !== "") {
    candidate = aiResult.response;
  } else if (msg?.content !== undefined && msg?.content !== null && msg?.content !== "") {
    candidate = msg.content;
  } else if (typeof aiResult.answer === "string") {
    candidate = aiResult;
  } else if (typeof aiResult === "string") {
    candidate = aiResult;
  }

  const candidateText = textFromCandidate(candidate);
  const parsed = extractJsonFromModelOutput(
    candidateText ? candidateText : candidate,
  );
  if (parsed && typeof parsed.answer === "string") {
    return { parsed, rawText: parsed.answer };
  }

  if (candidateText) {
    return { parsed: null, rawText: candidateText };
  }

  const reasoningFallback =
    typeof msg?.reasoning_content === "string"
      ? msg.reasoning_content
      : typeof msg?.reasoning === "string"
        ? msg.reasoning
        : typeof aiResult.reasoning === "string"
          ? aiResult.reasoning
          : "";
  const reasoningParsed = extractJsonFromModelOutput(reasoningFallback);
  if (reasoningParsed && typeof reasoningParsed.answer === "string") {
    return { parsed: reasoningParsed, rawText: reasoningParsed.answer };
  }

  return { parsed: null, rawText: "" };
}

function timingSafeEqualStrings(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function matchHeaderTokenList(providedValue, rawList) {
  const tokens = String(rawList || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length === 0) return false;
  const provided = String(providedValue || "").trim();
  if (!provided) return false;
  let matched = false;
  for (const token of tokens) {
    if (timingSafeEqualStrings(provided, token)) {
      matched = true;
    }
  }
  return matched;
}

export function hasDevBypassAccess(request, env) {
  const rawList = [env?.DEV_BYPASS_TOKENS, env?.DEV_BYPASS_TOKEN]
    .filter((v) => typeof v === "string" && v.trim())
    .join(",");
  return matchHeaderTokenList(request?.headers?.get("X-RCAI-Dev-Token"), rawList);
}

export function hasEmbedAdminAccess(request, env) {
  return (
    hasDevBypassAccess(request, env) ||
    matchHeaderTokenList(
      request?.headers?.get("X-RCAI-Embed-Token"),
      env?.EMBED_ADMIN_TOKEN,
    )
  );
}

export function resolveDailyLimit(env, clientKey) {
  const defaultLimit = Number(env.DAILY_LIMIT || DEFAULT_DAILY_LIMIT);
  const elevated = String(env.ELEVATED_INSTALLATIONS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (elevated.includes(clientKey)) {
    const rawElevated = String(env.ELEVATED_DAILY_LIMIT ?? "250").trim().toLowerCase();
    if (rawElevated === "unlimited" || rawElevated === "0") {
      return 0;
    }
    const elevatedLimit = Number(rawElevated);
    if (Number.isFinite(elevatedLimit) && elevatedLimit > 0) {
      return elevatedLimit;
    }
  }
  return defaultLimit;
}

export async function readQuotaStatus(request, env, clientKey) {
  if (hasDevBypassAccess(request, env)) {
    return { unlimited: true, remaining: null, limit: null };
  }
  const limit = resolveDailyLimit(env, clientKey);
  if (!env.ASSISTANT_LIMITS || !Number.isFinite(limit) || limit <= 0) {
    return { unlimited: true, remaining: null, limit: null };
  }
  const currentRaw = await env.ASSISTANT_LIMITS.get(todayKey(clientKey));
  const current = currentRaw ? Number(currentRaw) : 0;
  return {
    unlimited: false,
    remaining: Math.max(0, limit - current),
    limit,
  };
}

export async function checkAndIncrementQuota(
  env,
  clientKey,
  {
    prefix = "rl",
    overrideLimit = null,
  } = {},
) {
  const limit =
    overrideLimit !== null
      ? overrideLimit
      : resolveDailyLimit(env, clientKey);
  if (!env.ASSISTANT_LIMITS || !Number.isFinite(limit) || limit <= 0) {
    return { allowed: true, unlimited: true, remaining: null, limit: null };
  }
  const key = todayKey(clientKey, prefix);
  const currentRaw = await env.ASSISTANT_LIMITS.get(key);
  const current = currentRaw ? Number(currentRaw) : 0;
  if (current >= limit) {
    return { allowed: false, unlimited: false, remaining: 0, limit };
  }
  await env.ASSISTANT_LIMITS.put(key, String(current + 1), {
    expirationTtl: 86400 * 2,
  });
  return {
    allowed: true,
    unlimited: false,
    remaining: Math.max(0, limit - current - 1),
    limit,
  };
}

export function buildSystemPrompt(payload) {
  const version = payload.appVersion || "unknown";
  const page = payload.page || "unknown";
  const locale = payload.locale || "en";
  return [
    "You are the embedded AI Assistant for Race Coordinator AI (slot car race management).",
    `User app version: ${version}. Current UI page: ${page}. Preferred response language: ${locale}.`,
    "Rely primarily on the provided RC AI Help Center & KB snippets. Community or issue snippets have lower priority if they conflict with RC AI docs.",
    "Never invent settings, menu paths, or features that are not in the provided context or current editor schema.",
    `Valid app routes for navigateTo: ${VALID_ROUTES.join(", ")}.`,
    "Return ONLY valid JSON with this exact shape:",
    "{",
    '  "answer": "Clear, helpful response in the user\'s language.",',
    '  "createNew": false,',
    '  "proposedChanges": [ { "path": "field.path", "value": <newValue>, "reason": "short why" } ],',
    '  "helpStepIds": [],',
    '  "navigateTo": null',
    "}",
    "Rules:",
    "- Write a helpful, natural explanation of what the settings do in 'answer' in the preferred response language — NEVER repeat or echo the user's question.",
    "- Set 'createNew': true ONLY when the user explicitly asks to create a brand new entity (in any language, e.g., new race, track, driver, team, car, event, or season); otherwise false. Keep field 'path' values and enum string constants exact (do not translate schema identifiers or enums; translate only 'answer' and 'reason').",
    "- Only emit proposedChanges when allowedFields is non-empty for the current page (race-editor, track-editor, driver-editor, team-editor, car-editor, event-editor, season-editor, or ui-editor) and the user asks you to configure, create, or change settings, using ONLY allowed schema paths.",
    "- Only include { \"path\": \"name\", ... } when the user gives an explicit name (e.g. a race named \"Assistant\") or asks to rename. Words that describe the kind of race, like \"practice session\", are not a name.",
    "- Use the \"RC AI page map\" snippet to know which page does what. If the request belongs to a different page than the current one, emit NO proposedChanges, say which page to open, and set navigateTo to that page.",
    "- When the user mentions driver groups (e.g. \"maximum of two groups\"), set BOTH \"group_options.enabled\": true AND \"group_options.max_groups\" to the requested number, plus any requested flags (group_options.balance, group_options.allow_empty_lanes, group_options.min_advancing).",
    "- Never set practice to true unless the user explicitly asks for a practice or qualifying session.",
    "- Average lap scoring belongs on overall_scoring.ranking_method ('AVERAGE_LAP'), not heat_scoring.heat_ranking.",
    "- For lap races (e.g. '20 lap race'), set heat_scoring.finish_method='Lap' and heat_scoring.finish_value=20. Only use 'Timed' (seconds) for timed heat durations (e.g. '3 minute' = 180). Filter fast false hits with min_lap_time.",
    "- Omit proposedChanges entries whose value already matches currentState (unless creating a new item).",
    "- Follow matching Curated Recipe snippets when applicable.",
    `- Only set navigateTo to one of the valid routes above if the user needs to go to a DIFFERENT page from '${page}' that is backed by context snippets; never emit navigateTo for top toolbar buttons (such as Report a Bug, Edit, Help). Otherwise set navigateTo to null.`,
    "- Never suggest clicking 'Report a Bug' to reset settings or restore deleted defaults. Reset to Factory Defaults lives in Database Manager ('/database-manager'), and recreating deleted default layouts uses Add Layout (+) in Layout Editor ('/layout-editor').",
    "- Populate helpStepIds with up to 3 matching target 'id' values from uiTargets (preferring specific setting IDs over broad section IDs) when explaining or changing settings on the current page.",
  ].join("\n");
}

export async function handleRequest(request, env) {
  if (request.method === "OPTIONS") {
    return jsonResponse({}, 204);
  }

  const url = new URL(request.url);
  if (
    request.method === "GET" &&
    (url.pathname === "/" || url.pathname === "/health")
  ) {
    return jsonResponse({
      status: "ok",
      service: "rcai-assistant-hub",
      version: WORKER_VERSION,
      model: env.AI_MODEL || DEFAULT_MODEL,
      embedModel: env.EMBED_MODEL || DEFAULT_EMBED_MODEL,
    });
  }

  if (request.method === "GET" && url.pathname === "/api/assistant/quota") {
    const installId =
      request.headers.get("X-RCAI-Installation-Id") ||
      request.headers.get("CF-Connecting-IP") ||
      "anonymous";
    const status = await readQuotaStatus(request, env, installId);
    return jsonResponse({
      status: "ok",
      online: true,
      unlimited: status.unlimited,
      remaining: status.remaining,
      limit: status.limit,
    });
  }

  if (request.method === "POST" && url.pathname === "/api/assistant/embed") {
    return handleEmbedRequest(request, env);
  }

  if (request.method !== "POST" || url.pathname !== "/api/assistant/ask") {
    return jsonResponse({ error: "Not found" }, 404);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const question =
    typeof payload?.question === "string" ? payload.question.trim() : "";
  if (!question || question.length > 1500) {
    return jsonResponse({ error: "question is required (1-1500 chars)" }, 400);
  }

  const installId =
    request.headers.get("X-RCAI-Installation-Id") ||
    payload.installationId ||
    request.headers.get("CF-Connecting-IP") ||
    "anonymous";

  const blocked = String(env.BLOCKED_INSTALLATIONS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (blocked.includes(installId)) {
    return jsonResponse({ error: "Installation blocked" }, 403);
  }

  const quota = hasDevBypassAccess(request, env)
    ? { allowed: true, unlimited: true, remaining: null, limit: null }
    : await checkAndIncrementQuota(env, installId);
  if (!quota.allowed) {
    return jsonResponse(
      {
        error: "DAILY_QUOTA_EXCEEDED",
        message:
          "Daily community AI limit reached. Local Help search & recipes remain available, or configure a personal Gemini/Groq key in Assistant Settings.",
        remaining: 0,
        dailyLimit: quota.limit ?? null,
      },
      429,
    );
  }

  if (!env.AI || typeof env.AI.run !== "function") {
    return jsonResponse({ error: "Workers AI binding not configured" }, 503);
  }

  const systemPrompt = buildSystemPrompt(payload);
  const contextText = JSON.stringify({
    currentState: payload.editorState || null,
    allowedFields: payload.allowedFields || [],
    uiTargets: Array.isArray(payload.uiTargets)
      ? payload.uiTargets.slice(0, 60)
      : [],
    knowledgeSnippets: (payload.snippets || []).slice(0, 8),
  });

  const model = env.AI_MODEL || DEFAULT_MODEL;
  const runOptions = {
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Context:\n${contextText}\n\nUser Question:\n${question}`,
      },
    ],
    max_tokens: 1200,
    temperature: 0.2,
  };
  if (/gemma-4|qwen3/i.test(model)) {
    runOptions.chat_template_kwargs = { enable_thinking: false };
  }
  const aiResult = await env.AI.run(model, runOptions);

  const { parsed, rawText } = extractStructuredAiReply(aiResult);
  if (parsed) {
    const nav =
      typeof parsed.navigateTo === "string" &&
      VALID_ROUTES.includes(parsed.navigateTo) &&
      parsed.navigateTo !== `/${payload.page}`
        ? parsed.navigateTo
        : null;
    return jsonResponse({
      answer: parsed.answer,
      createNew: parsed.createNew === true,
      proposedChanges: Array.isArray(parsed.proposedChanges)
        ? parsed.proposedChanges
        : [],
      helpStepIds: Array.isArray(parsed.helpStepIds) ? parsed.helpStepIds : [],
      navigateTo: nav,
      remainingQuota: quota.remaining,
      dailyLimit: quota.limit ?? null,
      quotaUnlimited: Boolean(quota.unlimited),
    });
  }

  const fallbackBody = {
    answer: rawText || "Sorry, I could not generate a structured response.",
    createNew: false,
    proposedChanges: [],
    helpStepIds: [],
    navigateTo: null,
    remainingQuota: quota.remaining,
    dailyLimit: quota.limit ?? null,
    quotaUnlimited: Boolean(quota.unlimited),
  };
  if (
    !rawText &&
    hasDevBypassAccess(request, env) &&
    url.searchParams.get("debug") === "1"
  ) {
    fallbackBody.debugRaw = JSON.stringify(aiResult).slice(0, 600);
  }
  return jsonResponse(fallbackBody);
}

function extractEmbeddingVectors(embedResult) {
  if (!embedResult) return [];
  if (Array.isArray(embedResult.data)) {
    if (embedResult.data.length === 0) return [];
    if (Array.isArray(embedResult.data[0])) {
      return embedResult.data;
    }
    if (typeof embedResult.data[0] === "number") {
      return [embedResult.data];
    }
    if (Array.isArray(embedResult.data[0]?.embedding)) {
      return embedResult.data.map((d) => d.embedding);
    }
  }
  if (Array.isArray(embedResult.embeddings)) {
    return embedResult.embeddings;
  }
  return [];
}

async function handleEmbedRequest(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const installId =
    request.headers.get("X-RCAI-Installation-Id") ||
    payload?.installationId ||
    request.headers.get("CF-Connecting-IP") ||
    "anonymous";
  const blocked = String(env.BLOCKED_INSTALLATIONS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (blocked.includes(installId)) {
    return jsonResponse({ error: "Installation blocked" }, 403);
  }

  const isAdmin = hasEmbedAdminAccess(request, env);
  const isBatch = Array.isArray(payload?.texts);
  if (isBatch) {
    if (!isAdmin) {
      return jsonResponse(
        { error: "Batch embeddings require valid admin token" },
        403,
      );
    }
    const texts = payload.texts
      .map((t) => (typeof t === "string" ? t.trim() : ""))
      .filter((t) => t.length > 0 && t.length <= 4000);
    if (texts.length === 0 || texts.length > MAX_EMBED_BATCH_SIZE) {
      return jsonResponse(
        {
          error: `texts must contain 1-${MAX_EMBED_BATCH_SIZE} non-empty strings (<=4000 chars each)`,
        },
        400,
      );
    }
    if (!env.AI || typeof env.AI.run !== "function") {
      return jsonResponse({ error: "Workers AI binding not configured" }, 503);
    }
    const embedModel = env.EMBED_MODEL || DEFAULT_EMBED_MODEL;
    const raw = await env.AI.run(embedModel, { text: texts });
    const vectors = extractEmbeddingVectors(raw);
    return jsonResponse({
      model: embedModel,
      vectors,
      dimensions: vectors[0]?.length || 0,
    });
  }

  const text = typeof payload?.text === "string" ? payload.text.trim() : "";
  if (!text || text.length > 1500) {
    return jsonResponse({ error: "text is required (1-1500 chars)" }, 400);
  }
  const embedLimit = Number(env.EMBED_DAILY_LIMIT || DEFAULT_EMBED_DAILY_LIMIT);
  const quota = isAdmin
    ? { allowed: true, unlimited: true, remaining: null, limit: null }
    : await checkAndIncrementQuota(env, installId, {
        prefix: "eb",
        overrideLimit: embedLimit,
      });
  if (!quota.allowed) {
    return jsonResponse(
      {
        error: "DAILY_EMBED_QUOTA_EXCEEDED",
        message: "Daily query embedding limit reached; falling back to keyword search.",
        remaining: 0,
        dailyLimit: quota.limit ?? null,
      },
      429,
    );
  }
  if (!env.AI || typeof env.AI.run !== "function") {
    return jsonResponse({ error: "Workers AI binding not configured" }, 503);
  }

  const embedModel = env.EMBED_MODEL || DEFAULT_EMBED_MODEL;
  const raw = await env.AI.run(embedModel, { text: [text] });
  const vectors = extractEmbeddingVectors(raw);
  const vector = vectors[0] || [];
  return jsonResponse({
    model: embedModel,
    vector,
    dimensions: vector.length,
    remainingQuota: quota.remaining,
    dailyLimit: quota.limit ?? null,
    quotaUnlimited: Boolean(quota.unlimited),
  });
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (err) {
      return jsonResponse(
        { error: "WORKER_ERROR", message: err?.message || "Unexpected error" },
        500,
      );
    }
  },
};

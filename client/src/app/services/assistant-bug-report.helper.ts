import {
  AssistantMessage,
  AssistantSettingsView,
  AssistantStatus,
  AssistantUiTarget,
} from "@app/services/assistant.service";
import { BugReportPrefill } from "@app/services/bug-report.service";

export interface AssistantReproSnapshot {
  page: string;
  locale: string;
  appVersion: string;
  providerMode: string;
  configuredModel?: string | null;
  kbSource?: string;
  kbAppVersion?: string;
  kbGeneratedAt?: string;
  chunkCount?: number;
  recipeCount?: number;
  uiTargetIds?: string[];
  allowedFieldPaths?: string[];
  rawProposedChangesCount?: number;
  editorStateSummary?: string;
}

const MAX_EDITOR_STATE_CHARS = 2400;
const MAX_STRING_FIELD_CHARS = 220;

function sanitizeValue(value: unknown, key?: string): unknown {
  if (key && /(api.?key|secret|token|password|base64)/i.test(key)) {
    return "<redacted>";
  }
  if (typeof value === "string") {
    if (value.length > MAX_STRING_FIELD_CHARS) {
      return `${value.slice(0, MAX_STRING_FIELD_CHARS)}... [truncated, ${value.length} chars]`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    const capped = value.slice(0, 20).map((item) => sanitizeValue(item));
    if (value.length > 20) {
      capped.push(`... (${value.length - 20} more items)`);
    }
    return capped;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = sanitizeValue(v, k);
    }
    return out;
  }
  return value;
}

/** Serializes a bounded, secret-free JSON summary of editor state for GitHub bug reports. */
export function sanitizeEditorStateSummary(
  state: Record<string, any> | null,
): string | undefined {
  if (!state) return undefined;
  try {
    const json = JSON.stringify(sanitizeValue(state), null, 2);
    if (!json) return undefined;
    if (json.length <= MAX_EDITOR_STATE_CHARS) return json;
    return `${json.slice(0, MAX_EDITOR_STATE_CHARS)}\n... [truncated, ${json.length} chars total]`;
  } catch {
    return undefined;
  }
}

/** Captures page, KB, provider, schema, and editor state at ask time. */
export function buildAssistantReproSnapshot(params: {
  page: string;
  locale: string;
  appVersion: string;
  status: AssistantStatus | null;
  settings: AssistantSettingsView | null;
  uiTargets: AssistantUiTarget[];
  allowedFieldPaths: string[];
  editorState: Record<string, any> | null;
  rawProposedChangesCount: number;
}): AssistantReproSnapshot {
  return {
    page: params.page,
    locale: params.locale,
    appVersion: params.appVersion,
    providerMode:
      params.settings?.providerMode || params.status?.providerMode || "HYBRID",
    configuredModel: params.settings?.model || null,
    kbSource: params.status?.kbSource,
    kbAppVersion: params.status?.kbAppVersion,
    kbGeneratedAt: params.status?.kbGeneratedAt,
    chunkCount: params.status?.chunkCount,
    recipeCount: params.status?.recipeCount,
    uiTargetIds: params.uiTargets.map((t) => t.id),
    allowedFieldPaths: params.allowedFieldPaths,
    rawProposedChangesCount: params.rawProposedChangesCount,
    editorStateSummary: sanitizeEditorStateSummary(params.editorState),
  };
}

function summarizeQuestionForTitle(question: string): string {
  const compact = (question || "").replace(/\s+/g, " ").trim();
  if (!compact) return "Unhelpful AI Assistant response";
  if (compact.length <= 64) return compact;
  return `${compact.slice(0, 61)}...`;
}

/** Formats a complete GitHub bug report prefill from an unhelpful Assistant message. */
export function buildAssistantBugReportPrefill(
  msg: AssistantMessage,
  browserOsSummary: string,
  pageDisplayName?: string,
): BugReportPrefill {
  const snap = msg.reproSnapshot;
  const page = snap?.page || "unknown";
  const locale = snap?.locale || "en";
  const question = (msg.query || "").trim() || "(unavailable)";
  const shortQ = summarizeQuestionForTitle(question);
  const title = `[AI Assistant (${page})] ${shortQ}`;

  const citationsText = msg.citations?.length
    ? msg.citations
        .map(
          (c) =>
            `- [${c.sourceScope || c.sourceName}] ${c.title}${c.url ? ` (${c.url})` : ""}`,
        )
        .join("\n")
    : "- none";

  const recipesText = msg.matchedRecipes?.length
    ? msg.matchedRecipes.map((r) => `- \`${r.id}\`: ${r.title}`).join("\n")
    : "- none";

  const changesJson = msg.proposedChanges?.length
    ? JSON.stringify(msg.proposedChanges, null, 2)
    : "[]";

  const helpStepIdsJson = JSON.stringify(msg.helpStepIds || []);
  const kbSummary = snap?.kbSource
    ? `${snap.kbSource} (v${snap.kbAppVersion || "?"}, ${snap.chunkCount ?? "?"} docs, ${snap.recipeCount ?? "?"} presets, generated ${snap.kbGeneratedAt || "?"})`
    : "unknown";

  const lines = [
    "### What happened?",
    "I rated this AI Assistant response as **Not useful**. Please review why this answer or action was inaccurate.",
    "",
    "**Optional note on what I expected instead:**",
    "",
    "### Steps to reproduce",
    `1. Set language to \`${locale}\` and open \`/${page}\`.`,
    "2. Open the **AI Assistant** drawer (`#assistant-btn`).",
    `3. Ask the exact question below and compare the answer, UI highlights, navigation, and proposed changes.`,
    "",
    "### Exact Prompt",
    "```text",
    question,
    "```",
    "",
    "### Assistant Response Returned",
    `- Mode Used: \`${msg.modeUsed || "unknown"}\` (Provider setting: \`${snap?.providerMode || "unknown"}\`, Model override: \`${snap?.configuredModel || "default"}\`)`,
    `- Fallback Reason: ${msg.fallbackReason || "none"}`,
    `- Knowledge Base: ${kbSummary}`,
    "",
    "```markdown",
    (msg.text || "").trim() || "(empty)",
    "```",
    "",
    "### Structured Output",
    `- \`createNew\`: \`${Boolean(msg.createNew)}\``,
    `- \`fullTour\`: \`${Boolean(msg.fullTour)}\``,
    `- \`navigateTo\`: \`${msg.navigateTo ?? "null"}\``,
    `- \`helpStepIds\`: \`${helpStepIdsJson}\``,
    `- Filtered \`proposedChanges\` (${msg.proposedChanges?.length || 0} shown, ${snap?.rawProposedChangesCount ?? msg.proposedChanges?.length ?? 0} raw):`,
    "```json",
    changesJson,
    "```",
    "",
    "**Matched Recipes:**",
    recipesText,
    "",
    "**Citations Shown:**",
    citationsText,
    "",
  ];

  if (snap?.editorStateSummary) {
    lines.push(
      "### Editor / Page State Snapshot (at ask time)",
      `<details><summary>Sanitized state & UI targets (${snap.uiTargetIds?.length || 0} targets, ${snap.allowedFieldPaths?.length || 0} editable fields)</summary>`,
      "",
      `- \`uiTargets\`: \`${JSON.stringify(snap.uiTargetIds || [])}\``,
      `- \`allowedFields\`: \`${JSON.stringify(snap.allowedFieldPaths || [])}\``,
      "```json",
      snap.editorStateSummary,
      "```",
      "</details>",
      "",
    );
  }

  lines.push(
    "### Environment",
    `- Page: ${pageDisplayName || page} (\`/${page}\`)`,
    `- Client Version: ${snap?.appVersion || "unknown"}`,
    "- Server Version: pending",
    `- Browser / OS: ${browserOsSummary || "Unknown Browser"}`,
  );

  return {
    title,
    body: lines.join("\n"),
    pageName: `AI Assistant (${pageDisplayName || page})`,
    includeLogs: true,
  };
}

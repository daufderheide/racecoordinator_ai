import { AssistantUiTarget } from "@app/services/assistant.service";

const CORE_LABEL_STRIP_PREFIXES = new Set([
  "new",
  "add",
  "create",
  "manage",
  "select",
  "open",
]);

const MATCH_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "can",
  "do",
  "does",
  "for",
  "how",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "the",
  "to",
  "use",
  "what",
  "when",
  "where",
  "which",
  "why",
  "with",
  "work",
]);

function stemTargetToken(token: string): string {
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) {
    return token.slice(0, -1);
  }
  return token;
}

export function normalizeTargetMatchText(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(stemTargetToken)
    .join(" ");
}

export function tokenizeTargetMatchText(normalized: string): Set<string> {
  return new Set(
    normalized
      .split(/\s+/)
      .filter((part) => part.length > 1 && !MATCH_STOP_WORDS.has(part)),
  );
}

export function isBugReportQueryText(qNorm: string): boolean {
  return /\b(bug|report|issue|problem|error|crash|broken|defect|glitch|feedback|fehler|melde|informar|signaler|problème|segnal|errore|fout|melden|erro|relatar)\b/u.test(
    qNorm,
  );
}

export function isAssistantConfigQueryText(qNorm: string): boolean {
  return /\b(ollama|gemini|groq|api\s*key|apikey|provider\s*mode|daily\s*(quota|limit)|assistant\s*settings|refresh\s*kb|knowledge\s*base|community\s*(relay|hub)|workers\s*ai|dev\s*bypass)\b/u.test(
    qNorm,
  );
}

export function collapseDominatedContainerTargets<
  T extends { id: string; sectionId?: string },
>(kept: T[], targets: AssistantUiTarget[]): T[] {
  if (kept.length <= 1) return kept;
  const targetById = new Map(targets.map((t) => [t.id, t]));
  const dominatedContainers = new Set<string>();
  for (const item of kept) {
    let cur = item.sectionId;
    let hops = 0;
    while (cur && hops < 4) {
      if (cur !== item.id) {
        dominatedContainers.add(cur);
      }
      const parent = targetById.get(cur);
      if (!parent || parent.sectionId === cur) break;
      cur = parent.sectionId;
      hops++;
    }
  }
  const collapsed = kept.filter((s) => !dominatedContainers.has(s.id));
  return collapsed.length > 0 ? collapsed : kept;
}

function hasKeywordPhraseMatch(
  keywords: string | undefined,
  qNorm: string,
  qTokens: Set<string>,
): boolean {
  if (!keywords || !keywords.trim()) return false;
  for (const rawSegment of keywords.split(/[,;|]+/)) {
    const segNorm = normalizeTargetMatchText(rawSegment);
    if (!segNorm) continue;
    const segTokens = tokenizeTargetMatchText(segNorm);
    if (
      segTokens.size >= 2 &&
      (qNorm.includes(segNorm) ||
        Array.from(segTokens).every((tok) => qTokens.has(tok)))
    ) {
      return true;
    }
  }
  return false;
}

function isStrippedActionLabelMatch(
  labelNorm: string,
  qNorm: string,
  qTokens: Set<string>,
): boolean {
  const spaceIdx = labelNorm.indexOf(" ");
  if (spaceIdx <= 0) return false;
  const prefix = labelNorm.slice(0, spaceIdx);
  if (!CORE_LABEL_STRIP_PREFIXES.has(prefix)) return false;
  const corePhrase = labelNorm.slice(spaceIdx + 1).trim();
  const coreTokens = tokenizeTargetMatchText(corePhrase);
  return (
    coreTokens.size >= 2 &&
    (qNorm.includes(corePhrase) ||
      Array.from(coreTokens).every((tok) => qTokens.has(tok)))
  );
}

export function scoreAssistantUiTarget(
  t: AssistantUiTarget,
  qNorm: string,
  aNorm: string,
  qTokens: Set<string>,
  aTokens: Set<string>,
): number {
  const labelNorm = normalizeTargetMatchText(t.label);
  const labelTokens = tokenizeTargetMatchText(labelNorm);
  const extraTokens = tokenizeTargetMatchText(
    normalizeTargetMatchText(`${t.keywords || ""} ${t.path || ""}`),
  );
  let qScore = 0;
  let aScore = 0;
  let hasQuestionMatch = qTokens.size === 0;
  if (labelNorm) {
    const isMultiWordMatch =
      labelTokens.size >= 2 &&
      (qNorm.includes(labelNorm) ||
        Array.from(labelTokens).every((tok) => qTokens.has(tok)));
    const isShortSingleWordMatch =
      labelTokens.size === 1 && qTokens.size <= 3 && qNorm.includes(labelNorm);
    if (isMultiWordMatch || isShortSingleWordMatch) {
      qScore += 20 + labelTokens.size * 2;
      hasQuestionMatch = true;
    } else if (isStrippedActionLabelMatch(labelNorm, qNorm, qTokens)) {
      qScore += 18 + labelTokens.size * 2;
      hasQuestionMatch = true;
    } else if (
      (labelTokens.size >= 2 && aNorm.includes(labelNorm)) ||
      (labelTokens.size === 1 &&
        Array.from(labelTokens).every((tok) => aTokens.has(tok)))
    ) {
      aScore += 8 + labelTokens.size * 2;
    }
  }
  for (const tok of labelTokens) {
    if (qTokens.has(tok)) {
      qScore += 5;
      hasQuestionMatch = true;
    } else if (aTokens.has(tok)) {
      aScore += 2;
    }
  }
  for (const tok of extraTokens) {
    if (!labelTokens.has(tok)) {
      if (qTokens.has(tok)) {
        qScore += 2;
        hasQuestionMatch = true;
      } else if (aTokens.has(tok)) {
        aScore += 0.5;
      }
    }
  }
  if (qNorm && hasKeywordPhraseMatch(t.keywords, qNorm, qTokens)) {
    qScore += 14;
    hasQuestionMatch = true;
  }
  let score = hasQuestionMatch ? qScore + aScore : 0;
  if (t.sectionId && t.id === t.sectionId && score > 0) {
    score -= 2;
  }
  return score;
}

export function matchLocalUiTargetIds(
  targets: AssistantUiTarget[],
  query: string,
  answerText: string,
): string[] {
  const qNorm = normalizeTargetMatchText(query);
  if (isAssistantConfigQueryText(qNorm)) {
    return targets.some((t) => t.id === "assistant-settings-btn")
      ? ["assistant-settings-btn"]
      : [];
  }
  const aNorm = normalizeTargetMatchText(answerText);
  const qTokens = tokenizeTargetMatchText(qNorm);
  const aTokens = tokenizeTargetMatchText(aNorm);
  const allowBugBtn = isBugReportQueryText(qNorm);

  let bestScore = 0;
  const scored: { id: string; sectionId?: string; score: number }[] = [];
  for (const t of targets) {
    if (t.id === "report-bug-btn" && !allowBugBtn) {
      continue;
    }
    const score = scoreAssistantUiTarget(t, qNorm, aNorm, qTokens, aTokens);
    if (score >= 6) {
      scored.push({ id: t.id, sectionId: t.sectionId, score });
      if (score > bestScore) bestScore = score;
    }
  }

  if (scored.length === 0) return [];
  scored.sort((a, b) => b.score - a.score);
  const minScore = Math.max(6, bestScore * 0.65);
  const kept = collapseDominatedContainerTargets(
    scored.filter((s) => s.score >= minScore),
    targets,
  );
  return Array.from(new Set(kept.map((s) => s.id))).slice(0, 3);
}

export interface InlineSpan {
  kind: "text" | "bold" | "italic" | "code";
  text: string;
}

export type MarkdownBlock =
  | { kind: "heading"; spans: InlineSpan[] }
  | { kind: "paragraph"; spans: InlineSpan[] }
  | { kind: "list"; ordered: boolean; items: InlineSpan[][] }
  | { kind: "hr" };

const INLINE_TOKEN_RE = /(`[^`]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

/** Splits a single line of text into safe inline formatting spans (`bold`, `italic`, `code`). */
export function parseInlineSpans(text: string): InlineSpan[] {
  if (!text) return [];
  const spans: InlineSpan[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(INLINE_TOKEN_RE.source, "g");
  while ((match = re.exec(text)) !== null) {
    if (match.index > cursor) {
      spans.push({ kind: "text", text: text.slice(cursor, match.index) });
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      spans.push({ kind: "code", text: token.slice(1, -1) });
    } else if (
      token.startsWith("**") &&
      token.endsWith("**") &&
      token.length >= 4
    ) {
      spans.push({ kind: "bold", text: token.slice(2, -2) });
    } else if (
      token.startsWith("*") &&
      token.endsWith("*") &&
      token.length >= 2
    ) {
      spans.push({ kind: "italic", text: token.slice(1, -1) });
    } else {
      spans.push({ kind: "text", text: token });
    }
    cursor = match.index + token.length;
  }
  if (cursor < text.length) {
    spans.push({ kind: "text", text: text.slice(cursor) });
  }
  return spans;
}

/**
 * Parses lightweight Markdown text (headings, bullets, numbered lists, rules, paragraphs)
 * into structured blocks so Angular can render them natively without innerHTML.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  if (!markdown) return [];
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: InlineSpan[][] | null = null;
  let listOrdered = false;

  const flushParagraph = (): void => {
    if (paragraphLines.length === 0) return;
    blocks.push({
      kind: "paragraph",
      spans: parseInlineSpans(paragraphLines.join(" ")),
    });
    paragraphLines = [];
  };

  const flushList = (): void => {
    if (!listItems || listItems.length === 0) {
      listItems = null;
      return;
    }
    blocks.push({ kind: "list", ordered: listOrdered, items: listItems });
    listItems = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^(?:-{3,}|\*{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ kind: "hr" });
      continue;
    }

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        kind: "heading",
        spans: parseInlineSpans(headingMatch[1].trim()),
      });
      continue;
    }

    if (/^\*\*[^*\n]+\*\*$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({
        kind: "heading",
        spans: [{ kind: "bold", text: trimmed.slice(2, -2) }],
      });
      continue;
    }

    const bulletMatch = /^(?:[-*]|\u2022)\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      if (listItems && listOrdered) flushList();
      if (!listItems) {
        listItems = [];
        listOrdered = false;
      }
      listItems.push(parseInlineSpans(bulletMatch[1].trim()));
      continue;
    }

    const orderedMatch = /^\d+[.)]\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      flushParagraph();
      if (listItems && !listOrdered) flushList();
      if (!listItems) {
        listItems = [];
        listOrdered = true;
      }
      listItems.push(parseInlineSpans(orderedMatch[1].trim()));
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();
  return blocks;
}

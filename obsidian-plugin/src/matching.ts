export const MAX_QUERY_LENGTH = 1000;

// Keep identifiers such as Wi-Fi, v1.2.3, C++ and C# intact. Read combining
// marks before normalizing so highlighting retains the original UTF-16 offsets.
const WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:[.\-‐‑][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*(?:\+\+|#)?/gu;

function folded(word: string): string {
  return word.normalize("NFC").toLowerCase().replace(/[‐‑]/gu, "-");
}

/** Fixed Unicode word boundaries; user input is never compiled as a regex. */
export function queryTerms(query: string): Set<string> {
  return indexedTerms(query.slice(0, MAX_QUERY_LENGTH));
}

export function indexedTerms(text: string): Set<string> {
  return new Set((text.match(WORD) ?? []).map(folded));
}

export interface TextPart { text: string; matched: boolean }

export function highlightParts(text: string, query: string): TextPart[] {
  const terms = queryTerms(query);
  const parts: TextPart[] = [];
  let offset = 0;
  for (const word of text.matchAll(WORD)) {
    if (!terms.has(folded(word[0]))) continue;
    const start = word.index;
    if (start > offset) parts.push({ text: text.slice(offset, start), matched: false });
    parts.push({ text: word[0], matched: true });
    offset = start + word[0].length;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset), matched: false });
  return parts;
}

/** Match the same visible Markdown text that the result card displays. */
export function passageText(text: string): string {
  return text
    .replace(/^\[[^\r\n]*\]\r?\n/, "")
    .slice(0, 8000)
    .replace(/^\s*(`{3,}|~{3,})[^\r\n]*/gm, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_match: string, target: string, alias: string | undefined) => alias ?? target)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+\[[ xX]\]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

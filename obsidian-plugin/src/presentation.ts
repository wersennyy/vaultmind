import type { SearchResult } from "./ranking.ts";
import { highlightParts } from "./matching.ts";

/** A short text-only preview. Never render note Markdown as HTML. */
export function resultPreview(text: string, limit = 360, query = ""): string {
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) throw new RangeError("Invalid preview size.");
  const plain = text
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
  let offset = 0;
  for (const part of highlightParts(plain, query)) {
    if (part.matched) break;
    offset += part.text.length;
  }
  // Keep the first exact-word match in view, with surrounding context.
  let start = offset < plain.length && offset > limit - 40 ? Math.max(0, offset - Math.floor(limit / 3)) : 0;
  if (start > 0 && /[\uDC00-\uDFFF]/u.test(plain[start])) start--;
  let end = Math.min(plain.length, start + limit);
  if (end < plain.length && /[\uDC00-\uDFFF]/u.test(plain[end])) end--;
  return `${start ? "…" : ""}${plain.slice(start, end).trim()}${end < plain.length ? "…" : ""}`;
}

/** Results arrive ranked; keep only the best passage for each note. */
export function distinctNotes(results: SearchResult[], limit = 5): SearchResult[] {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("Result limit must be a positive integer.");
  }
  const seen = new Set<string>();
  const selected: SearchResult[] = [];
  for (const result of results) {
    if (seen.has(result.path)) continue;
    seen.add(result.path);
    selected.push(result);
    if (selected.length >= limit) break;
  }
  return selected;
}

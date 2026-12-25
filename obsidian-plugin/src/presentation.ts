import type { SearchResult } from "./ranking.ts";

/** A short text-only preview. Never render note Markdown as HTML. */
export function resultPreview(text: string, limit = 260): string {
  const plain = text
    .replace(/^\[[^\r\n]*\]\r?\n/, "")
    .replace(/^\s*(`{3,}|~{3,})[^\r\n]*/gm, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_match: string, target: string, alias: string | undefined) => alias ?? target)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+\[[ xX]\]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > limit ? `${plain.slice(0, limit).trimEnd()}…` : plain;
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

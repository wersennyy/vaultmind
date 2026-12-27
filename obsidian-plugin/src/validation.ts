import type { StoredIndex } from "./indexer.ts";

export function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function isNotePath(value: unknown): value is string {
  return typeof value === "string"
    && value.length > 0
    && !hasControlCharacters(value)
    && !/[\\:#?]/.test(value)
    && !value.startsWith("/")
    && !value.split("/").some((part) => !part || part === "." || part === ".." || part.startsWith("."))
    && value.toLowerCase().endsWith(".md");
}

export function isStoredIndex(value: unknown): value is StoredIndex {
  if (!value || typeof value !== "object") return false;
  const index = value as Partial<StoredIndex>;
  if (index.schema !== 1 || typeof index.modelId !== "string"
    || typeof index.modelRevision !== "string" || typeof index.updatedAt !== "string"
    || !Array.isArray(index.chunks)) return false;

  let dimension: number | undefined;
  const ids = new Set<string>();
  return index.chunks.every((chunk) => {
    if (!chunk || typeof chunk.id !== "string" || ids.has(chunk.id)
      || !isNotePath(chunk.path) || typeof chunk.title !== "string"
      || typeof chunk.section !== "string" || typeof chunk.text !== "string"
      || (chunk.hasHeading !== undefined && typeof chunk.hasHeading !== "boolean")
      || (chunk.line !== undefined && (!Number.isSafeInteger(chunk.line) || chunk.line < 0))
      || !Array.isArray(chunk.embedding) || !chunk.embedding.length
      || !chunk.embedding.every(Number.isFinite)) return false;
    ids.add(chunk.id);
    dimension ??= chunk.embedding.length;
    return chunk.embedding.length === dimension;
  });
}

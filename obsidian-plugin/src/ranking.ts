import type { NoteChunk } from "./chunker.ts";

export interface SearchResult extends NoteChunk {
  score: number;
}

export function rankChunks(
  chunks: NoteChunk[],
  queryVector: number[],
  limit = 5,
  query = "",
): SearchResult[] {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Количество результатов должно быть целым числом больше нуля.");
  }

  if (!queryVector.length || !queryVector.every(Number.isFinite)) {
    throw new Error("Поисковый вектор должен содержать конечные числа.");
  }
  const ranked = chunks
    .filter((chunk) => chunk.embedding?.length === queryVector.length
      && chunk.embedding.every(Number.isFinite))
    .map((chunk) => ({
      ...chunk,
      score: chunk.embedding!.reduce(
        (sum, value, index) => sum + value * queryVector[index],
        0,
      ),
    }))
    .sort((left, right) => right.score - left.score);
  const terms = [...new Set(query.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])];
  if (!terms.length) return ranked.slice(0, limit);

  // Add exact-word evidence without drowning out multilingual semantic matches.
  // Scores remain ranking values, not confidence percentages.
  const words = (value: string) => new Set(value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
  return ranked.map((result) => {
    const title = words(result.title);
    const section = words(result.section);
    const body = words(result.text.replace(/^\[[^\r\n]*\]\r?\n/, ""));
    const lexical = terms.reduce((sum, term) => sum +
      (title.has(term) ? 1 : section.has(term) ? 0.6 : body.has(term) ? 0.3 : 0), 0) / terms.length;
    return { ...result, score: result.score + 0.25 * lexical };
  }).sort((left, right) => right.score - left.score).slice(0, limit);
}

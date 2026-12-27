import type { NoteChunk } from "./chunker.ts";
import { indexedTerms, queryTerms } from "./matching.ts";

export interface SearchResult extends NoteChunk {
  score: number;
  matchedTerms?: string[];
  exactWord?: boolean;
}

export function rankChunks(
  chunks: NoteChunk[],
  queryVector: number[] | null,
  limit = 5,
  query = "",
): SearchResult[] {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Количество результатов должно быть целым числом больше нуля.");
  }

  const terms = [...queryTerms(query)];
  const exact = terms.length === 1;
  if (queryVector && (!queryVector.length || !queryVector.every(Number.isFinite))) {
    throw new Error("Поисковый вектор должен содержать конечные числа.");
  }
  if (!exact && !queryVector) throw new Error("Missing query vector.");

  const results: SearchResult[] = [];
  for (const chunk of chunks) {
    const vector = chunk.embedding;
    if (!vector?.length || (queryVector && vector.length !== queryVector.length) || !vector.every(Number.isFinite)) continue;

    const title = indexedTerms(chunk.title);
    const section = indexedTerms(chunk.section);
    // The first line is generated for the model. Match the indexed fields directly.
    const body = indexedTerms(chunk.text.replace(/^\[[^\r\n]*\]\r?\n/, ""));
    const matchedTerms = terms.filter((term) => title.has(term) || section.has(term) || body.has(term));
    if (exact && !matchedTerms.length) continue;

    const lexical = matchedTerms.reduce((sum, term) => sum +
      (title.has(term) ? 1 : section.has(term) ? 0.6 : 0.3), 0) / Math.max(1, terms.length);
    if (exact) {
      results.push({ ...chunk, matchedTerms, score: lexical, exactWord: true });
    } else if (queryVector) {
      const similarity = vector.reduce((sum, value, index) => sum + value * queryVector[index], 0);
      results.push({ ...chunk, matchedTerms, score: similarity + 0.25 * lexical });
    }
  }
  return results.sort((left, right) => right.score - left.score).slice(0, limit);
}

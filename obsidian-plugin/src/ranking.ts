import type { NoteChunk } from "./chunker.ts";
import { indexedTerms, passageText, queryTerms } from "./matching.ts";

// The pinned MiniLM model returns unit vectors. Reject weak semantic neighbors
// before applying keyword boosts. Exercise this cutoff with scripts/smoke-model.mjs.
const MIN_SEMANTIC_SIMILARITY = 0.52;
const MIN_PARTIAL_SIMILARITY = 0.42;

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
  if (!terms.length && (query.length || queryVector === null)) return [];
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
    const authored = chunk.hasHeading ?? (chunk.section !== "Основное" && chunk.section !== "Введение");
    const section = indexedTerms(authored ? chunk.section : "");
    // The first line is generated for the model. Match the indexed fields directly.
    const body = indexedTerms(passageText(chunk.text));
    const matchedTerms = terms.filter((term) => title.has(term) || section.has(term) || body.has(term));
    if (exact && !matchedTerms.length) continue;

    const lexical = matchedTerms.reduce((sum, term) => sum +
      (title.has(term) ? 1 : section.has(term) ? 0.6 : 0.3), 0) / Math.max(1, terms.length);
    if (exact) {
      results.push({ ...chunk, matchedTerms, score: lexical, exactWord: true });
    } else if (queryVector) {
      const similarity = vector.reduce((sum, value, index) => sum + value * queryVector[index], 0);
      const allWords = terms.length > 0 && matchedTerms.length === terms.length;
      const supported = matchedTerms.some((term) => term.length >= 4);
      const minimum = supported ? MIN_PARTIAL_SIMILARITY : MIN_SEMANTIC_SIMILARITY;
      if (!Number.isFinite(similarity)) continue;
      if (terms.length && !allWords && similarity < minimum) continue;
      results.push({ ...chunk, matchedTerms, score: similarity + 0.25 * lexical });
    }
  }
  return results.sort((left, right) => right.score - left.score).slice(0, limit);
}

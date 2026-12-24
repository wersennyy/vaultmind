import type { NoteChunk } from "./chunker.ts";

export interface SearchResult extends NoteChunk {
  score: number;
}

export function rankChunks(
  chunks: NoteChunk[],
  queryVector: number[],
  limit = 5,
): SearchResult[] {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Количество результатов должно быть целым числом больше нуля.");
  }

  return chunks
    .filter((chunk) => chunk.embedding?.length === queryVector.length)
    .map((chunk) => ({
      ...chunk,
      score: chunk.embedding!.reduce(
        (sum, value, index) => sum + value * queryVector[index],
        0,
      ),
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

import { pipeline } from "@huggingface/transformers";
import { App } from "obsidian";
import { chunkMarkdown, NoteChunk } from "./chunker";
import { rankChunks, SearchResult } from "./ranking";

export const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const MODEL_REVISION = "2c4055b";
const EMBEDDING_BATCH_SIZE = 16;

interface TensorResult {
  data: ArrayLike<number>;
  dims: number[];
}

type FeatureExtractor = (
  text: string | string[],
  options?: { pooling?: "mean"; normalize?: boolean },
) => Promise<TensorResult>;

export interface StoredIndex {
  schema: 1;
  modelId: string;
  modelRevision: string;
  updatedAt: string;
  chunks: NoteChunk[];
}

export type { SearchResult } from "./ranking";

let extractorPromise: Promise<FeatureExtractor> | undefined;

async function getExtractor(): Promise<FeatureExtractor> {
  if (!extractorPromise) {
    extractorPromise = pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8",
      revision: MODEL_REVISION,
    }) as unknown as Promise<FeatureExtractor>;
  }
  try {
    return await extractorPromise;
  } catch (error) {
    extractorPromise = undefined;
    throw error;
  }
}

async function embedBatch(
  extractor: FeatureExtractor,
  texts: string[],
): Promise<number[][]> {
  const tensor = await extractor(texts, { pooling: "mean", normalize: true });
  const vectorSize = tensor.dims.at(-1) ?? 0;
  if (vectorSize < 1 || tensor.data.length !== texts.length * vectorSize) {
    throw new Error("Модель вернула эмбеддинги неожиданного размера.");
  }

  const values = Array.from(tensor.data);
  return texts.map((_, index) => {
    const start = index * vectorSize;
    return values.slice(start, start + vectorSize);
  });
}

export async function buildIndex(
  app: App,
  onProgress?: (done: number, total: number) => void,
): Promise<StoredIndex> {
  const configPrefix = `${app.vault.configDir}/`;
  const files = app.vault
    .getMarkdownFiles()
    .filter((file) => !file.path.startsWith(configPrefix))
    .sort((left, right) => left.path.localeCompare(right.path));

  const chunks: NoteChunk[] = [];
  for (const file of files) {
    const content = await app.vault.cachedRead(file);
    chunks.push(...chunkMarkdown(file.path, content));
  }

  if (chunks.length === 0) {
    return {
      schema: 1,
      modelId: MODEL_ID,
      modelRevision: MODEL_REVISION,
      updatedAt: new Date().toISOString(),
      chunks: [],
    };
  }

  const extractor = await getExtractor();
  for (let start = 0; start < chunks.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = chunks.slice(start, start + EMBEDDING_BATCH_SIZE);
    const embeddings = await embedBatch(
      extractor,
      batch.map((chunk) => chunk.text),
    );
    batch.forEach((chunk, index) => {
      chunk.embedding = embeddings[index];
    });
    onProgress?.(Math.min(start + batch.length, chunks.length), chunks.length);
  }

  return {
    schema: 1,
    modelId: MODEL_ID,
    modelRevision: MODEL_REVISION,
    updatedAt: new Date().toISOString(),
    chunks,
  };
}

export async function searchIndex(
  index: StoredIndex,
  query: string,
  limit = 5,
): Promise<SearchResult[]> {
  const extractor = await getExtractor();
  const [queryVector] = await embedBatch(extractor, [query]);

  return rankChunks(index.chunks, queryVector, limit);
}

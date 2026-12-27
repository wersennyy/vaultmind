import { env, pipeline } from "@huggingface/transformers";
import { App } from "obsidian";
import { chunkMarkdown, NoteChunk } from "./chunker";
import { rankChunks, SearchResult } from "./ranking";
import { isIndexablePath } from "./index-plan";
import { MAX_QUERY_LENGTH, indexedTerms, phraseHints, queryTerms } from "./matching";

export const MODEL_ID = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const MODEL_REVISION = "2c4055b";
const EMBEDDING_BATCH_SIZE = 16;

// Electron exposes Node globals: forbid filesystem probing by the model loader.
env.allowLocalModels = false;
env.useFS = false;
env.useFSCache = false;

// Select the non-JSEP, non-Asyncify WASM build. The Asyncify/WebGPU factories
// contain generated JavaScript functions; this text-only plugin does not need them.
export const WASM_RUNTIME_VERSION = "1.31.0-dev.20260914-8d85527a0";
if (env.backends?.onnx?.wasm) {
  const base = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${WASM_RUNTIME_VERSION}/dist/`;
  env.backends.onnx.wasm.wasmPaths = {
    mjs: `${base}ort-wasm-simd-threaded.mjs`,
    wasm: `${base}ort-wasm-simd-threaded.wasm`,
  };
  // Avoid creating a persistent pool of inference workers on small devices.
  env.backends.onnx.wasm.numThreads = 1;
}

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
let inferenceTail: Promise<unknown> = Promise.resolve();

export interface IndexOptions {
  previous?: StoredIndex | null;
  changedPaths?: ReadonlySet<string>;
  excludedFolders?: string[];
  signal?: AbortSignal;
  onStage?: (stage: "reading" | "model" | "embedding") => void;
}

function checkCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error("Index update cancelled.");
    error.name = "AbortError";
    throw error;
  }
}

async function getExtractor(): Promise<FeatureExtractor> {
  if (!extractorPromise) {
    extractorPromise = pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8",
      device: "wasm",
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
  // ONNX sessions may not support concurrent runs. Searches and updates share a queue.
  const task = inferenceTail.then(() => extractor(texts, { pooling: "mean", normalize: true }));
  inferenceTail = task.catch(() => undefined);
  const tensor = await task;
  const vectorSize = tensor.dims.at(-1) ?? 0;
  if (vectorSize < 1 || tensor.data.length !== texts.length * vectorSize) {
    throw new Error("Модель вернула эмбеддинги неожиданного размера.");
  }

  const values = Array.from(tensor.data);
  if (!values.every(Number.isFinite)) {
    throw new Error("Модель вернула некорректные числовые данные.");
  }
  return texts.map((_, index) => {
    const start = index * vectorSize;
    return values.slice(start, start + vectorSize);
  });
}

export async function buildIndex(
  app: App,
  onProgress?: (done: number, total: number) => void,
  options: IndexOptions = {},
): Promise<StoredIndex> {
  checkCancelled(options.signal);
  options.onStage?.("reading");
  const files = app.vault
    .getMarkdownFiles()
    .filter((file) => isIndexablePath(file.path, app.vault.configDir, options.excludedFolders ?? []))
    .sort((left, right) => left.path.localeCompare(right.path));

  const chunks: NoteChunk[] = [];
  const previous = options.previous?.modelId === MODEL_ID
    && options.previous.modelRevision === MODEL_REVISION ? options.previous : null;
  const byPath = new Map<string, NoteChunk[]>();
  const reusable = new Map<string, NoteChunk>();
  for (const chunk of previous?.chunks ?? []) {
    const group = byPath.get(chunk.path) ?? [];
    group.push(chunk);
    byPath.set(chunk.path, group);
    reusable.set(chunk.id, chunk);
  }
  for (const file of files) {
    checkCancelled(options.signal);
    // Obsidian mutates file.path on rename, including during an awaited read.
    const path = file.path;
    if (!isIndexablePath(path, app.vault.configDir, options.excludedFolders ?? [])) continue;
    if (previous && options.changedPaths && !options.changedPaths.has(path)) {
      chunks.push(...(byPath.get(file.path) ?? []));
      continue;
    }
    const content = await app.vault.cachedRead(file);
    checkCancelled(options.signal);
    if (file.path !== path) throw new Error("File moved during indexing.");
    for (const chunk of chunkMarkdown(path, content)) {
      const old = reusable.get(chunk.id);
      // Reuse only an exact passage match from the same model revision.
      if (old?.text === chunk.text) chunk.embedding = old.embedding;
      chunks.push(chunk);
    }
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

  const pending = chunks.filter((chunk) => !chunk.embedding);
  if (pending.length) options.onStage?.("model");
  const extractor = pending.length ? await getExtractor() : null;
  checkCancelled(options.signal);
  if (pending.length) options.onStage?.("embedding");
  for (let start = 0; start < pending.length; start += EMBEDDING_BATCH_SIZE) {
    checkCancelled(options.signal);
    const batch = pending.slice(start, start + EMBEDDING_BATCH_SIZE);
    const embeddings = await embedBatch(
      extractor!,
      batch.map((chunk) => chunk.text),
    );
    checkCancelled(options.signal);
    batch.forEach((chunk, index) => {
      chunk.embedding = embeddings[index];
    });
    onProgress?.(Math.min(start + batch.length, pending.length), pending.length);
    // Let the host draw progress and handle Cancel between synchronous WASM batches.
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    checkCancelled(options.signal);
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
  if (!query.trim() || query.length > MAX_QUERY_LENGTH) throw new Error("Invalid query length.");
  const terms = queryTerms(query);
  if (!terms.size) return [];
  if (terms.size === 1) return rankChunks(index.chunks, null, limit, query);
  const extractor = await getExtractor();
  const [queryVector] = await embedBatch(extractor, [query]);

  const results = rankChunks(index.chunks, queryVector, limit, query);
  if (results.length) return results;

  const hints = phraseHints(terms);
  if (!hints.length) return [];
  const clarification = hints.join(", ");
  const expanded = `${query} (${clarification})`;
  if (expanded.length > MAX_QUERY_LENGTH) return [];
  const [expandedVector] = await embedBatch(extractor, [expanded]);
  return rankChunks(index.chunks, expandedVector, limit, query, indexedTerms(clarification));
}

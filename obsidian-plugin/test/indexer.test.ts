import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Exercise the real indexer with a fake local model: no model download or note data leaves the test.
async function loadIndexer(invalidOutput = false) {
  const state = { loads: [] as unknown[][], texts: [] as string[][],
    env: { backends: { onnx: { wasm: {} as Record<string, any> } } } as Record<string, any> };
  const output = await build({
    entryPoints: [fileURLToPath(new URL("../src/indexer.ts", import.meta.url))],
    bundle: true, platform: "node", format: "cjs", write: false,
    plugins: [{ name: "fake-local-model", setup(builder) {
      builder.onResolve({ filter: /^@huggingface\/transformers$/ }, () => ({ path: "model", namespace: "fake" }));
      builder.onLoad({ filter: /.*/, namespace: "fake" }, () => ({ contents: `
        export const env = globalThis.state.env;
        export async function pipeline(...args) {
          globalThis.state.loads.push(args);
          return async (texts) => {
            globalThis.state.texts.push(texts);
            return { dims: [texts.length, 2], data: texts.flatMap(() => [${invalidOutput ? "NaN" : "1"}, 0]) };
          };
        }` }));
    } }],
  });
  const module = { exports: {} as Record<string, (...args: any[]) => any> };
  vm.runInNewContext(output.outputFiles[0].text, { module, exports: module.exports,
    require: createRequire(import.meta.url), state, window: { setTimeout } });
  return { api: module.exports, state };
}

test("whole-word search on a saved index skips model loading even when inference would fail", async () => {
  const { api, state } = await loadIndexer(true);
  const index = { chunks: [
    { title: "Техника", path: "Техника.md", section: "Сервис", text: "Ноутбук АСУС.", embedding: [1, 0] },
    { title: "Дела", path: "Дела.md", section: "Дом", text: "Список покупок", embedding: [1, 0] },
  ] };
  const results = await api.searchIndex(index, "асус");
  assert.equal(results.length, 1);
  assert.equal(results[0].path, "Техника.md");
  assert.equal((await api.searchIndex(index, "пегасус")).length, 0);
  assert.equal(state.loads.length, 0);
  assert.equal(state.texts.length, 0);
});

test("phrase expansion runs only on an empty first pass and requires visible support", async () => {
  const { api, state } = await loadIndexer();
  const chunk = { title: "Техника", path: "Техника.md", section: "Дом", text: "Пароль Wi-Fi", embedding: [0.47, 0.88] };
  const index = { chunks: [chunk] };
  const hits = await api.searchIndex(index, "настройка вайфая");
  assert.equal(hits.length, 1);
  assert.deepEqual(Array.from(hits[0].matchedTerms), []);
  assert.equal(state.texts.length, 2);
  assert.match(state.texts[1][0], /Wi-Fi/);
  state.texts.length = 0;
  assert.equal((await api.searchIndex(index, "пароль Wi-Fi")).length, 1);
  assert.equal(state.texts.length, 1);
  assert.equal((await api.searchIndex(index, "как настроить асус")).length, 0);
  assert.equal(state.texts.length, 2);
  assert.equal((await api.searchIndex(index, "вайфай")).length, 0);
  assert.equal(state.texts.length, 2);
  const filtered = { chunks: [{ ...chunk, title: "Работа", text: "Только рабочие вопросы", embedding: [0.35, 0.94] }] };
  assert.equal((await api.searchIndex(filtered, "настройка вайфая")).length, 0);
  assert.equal(state.texts.length, 4);
  const long = "x".repeat(990) + " laptop";
  assert.equal((await api.searchIndex(index, long)).length, 0);
  assert.equal(state.texts.length, 5);
});

test("indexes only eligible vault notes and uses a local WASM model", async () => {
  const { api, state } = await loadIndexer();
  const read: string[] = [];
  const app = { vault: { configDir: ".obsidian",
    getMarkdownFiles: () => [{ path: "Note.md" }, { path: ".obsidian/private.md" }, { path: "../outside.md" }],
    cachedRead: async (file: { path: string }) => { read.push(file.path); return "# Topic\n\nSynthetic note"; },
  } };
  const index = await api.buildIndex(app);
  assert.deepEqual(read, ["Note.md"]);
  assert.equal(index.chunks.length, 1);
  assert.equal(state.env.allowLocalModels, false);
  assert.equal(state.env.useFS, false);
  assert.equal(state.env.backends.onnx.wasm.numThreads, 1);
  assert.match(state.env.backends.onnx.wasm.wasmPaths.mjs, /\/ort-wasm-simd-threaded\.mjs$/);
  assert.doesNotMatch(state.env.backends.onnx.wasm.wasmPaths.mjs, /asyncify|jsep/);
  const [task, model, options] = state.loads[0] as [string, string, { device: string }];
  assert.equal(task, "feature-extraction");
  assert.equal(model, "Xenova/paraphrase-multilingual-MiniLM-L12-v2");
  assert.equal(options.device, "wasm");
  const results = await api.searchIndex(index, "Synthetic question");
  assert.equal(results[0].path, "Note.md");
  assert.equal(state.loads.length, 1);
});

test("empty vault avoids model loading and invalid model output is rejected", async () => {
  const { api, state } = await loadIndexer(true);
  const empty = { vault: { configDir: ".obsidian", getMarkdownFiles: () => [] } };
  assert.equal((await api.buildIndex(empty)).chunks.length, 0);
  assert.equal(state.loads.length, 0);
  const app = { vault: { configDir: ".obsidian", getMarkdownFiles: () => [{ path: "Note.md" }],
    cachedRead: async () => "Synthetic text" } };
  await assert.rejects(() => api.buildIndex(app), /числовые данные/);
});

test("incremental updates read and embed only changed notes, reuse exact passages and remove deleted paths", async () => {
  const { api, state } = await loadIndexer();
  const notes = new Map([["A.md", "# A\n\nFirst"], ["B.md", "# B\n\nSecond"]]);
  const reads: string[] = [];
  const app = { vault: { configDir: ".obsidian",
    getMarkdownFiles: () => [...notes.keys()].map((path) => ({ path })),
    cachedRead: async (file: { path: string }) => { reads.push(file.path); return notes.get(file.path); },
  } };
  const first = await api.buildIndex(app);
  reads.length = 0;
  state.texts.length = 0;
  notes.set("A.md", "# A\n\nUpdated");
  const second = await api.buildIndex(app, undefined, { previous: first, changedPaths: new Set(["A.md"]) });
  assert.deepEqual(reads, ["A.md"]);
  assert.equal(state.texts.flat().length, 1);
  assert.match(state.texts[0][0], /Updated/);
  assert.match(first.chunks[0].text, /First/);
  state.texts.length = 0;
  await api.buildIndex(app, undefined, { previous: second });
  assert.equal(state.texts.length, 0, "manual update should reuse unchanged embeddings");
  notes.delete("A.md");
  const third = await api.buildIndex(app, undefined, { previous: second, changedPaths: new Set(["A.md"]) });
  assert.equal(third.chunks.length, 1);
  assert.equal(third.chunks[0].path, "B.md");
  assert.equal(state.texts.length, 0, "deletions must not load or run the model");
});

test("literal results track saves, renames, exclusions and deletion across incremental rebuilds", async () => {
  const { api, state } = await loadIndexer();
  const notes = new Map([
    ["A.md", "Счёт на АСУС"],
    ["B.md", "Записаться к врачу"],
    ["Private/S.md", "Асус"],
  ]);
  const app = { vault: {
    configDir: ".obsidian",
    getMarkdownFiles: () => [...notes.keys()].map((path) => ({ path })),
    cachedRead: async (file: { path: string }) => notes.get(file.path),
  } };
  const options = { excludedFolders: ["Private"] };
  let saved = await api.buildIndex(app, undefined, options);
  async function check(query: string, paths: string[]) {
    const calls = state.texts.length;
    const results = await api.searchIndex(JSON.parse(JSON.stringify(saved)), query);
    assert.deepEqual(Array.from(results, (hit: { path: string }) => hit.path), paths, query);
    assert.equal(state.texts.length, calls);
  }
  async function refresh(...paths: string[]) {
    saved = await api.buildIndex(app, undefined, { ...options, previous: saved, changedPaths: new Set(paths) });
  }
  await check("асус", ["A.md"]);
  notes.set("A.md", "Счёт на Lenovo");
  await refresh("A.md");
  await check("асус", []);
  await check("lenovo", ["A.md"]);
  notes.set("Асус.md", notes.get("A.md")!);
  notes.delete("A.md");
  await refresh("A.md", "Асус.md");
  await check("асус", ["Асус.md"]);
  notes.delete("Асус.md");
  await refresh("Асус.md");
  await check("асус", []);
  await check("lenovo", []);
  await check("врачу", ["B.md"]);
  assert.ok(!state.texts.flat().some((text) => text.includes("Private/S")));
});

test("exclusions are applied before reading and exclude nested folders, not prefix siblings", async () => {
  const { api } = await loadIndexer();
  const reads: string[] = [];
  const app = { vault: { configDir: ".obsidian",
    getMarkdownFiles: () => ["Private/A.md", "Private/Nested/B.md", "Private-other/C.md"]
      .map((path) => ({ path })),
    cachedRead: async (file: { path: string }) => { reads.push(file.path); return "Synthetic"; },
  } };
  await api.buildIndex(app, undefined, { excludedFolders: ["Private"] });
  assert.deepEqual(reads, ["Private-other/C.md"]);
});

test("cancelled jobs do not mutate a previous index or publish partial embeddings", async () => {
  const { api, state } = await loadIndexer();
  const controller = new AbortController();
  const app = { vault: { configDir: ".obsidian", getMarkdownFiles: () => [{ path: "A.md" }],
    cachedRead: async () => "Synthetic" } };
  controller.abort();
  await assert.rejects(() => api.buildIndex(app, undefined, { signal: controller.signal }), { name: "AbortError" });
  assert.equal(state.loads.length, 0);
  const old = await api.buildIndex(app);
  const before = JSON.stringify(old);
  const during = new AbortController();
  await assert.rejects(() => api.buildIndex({ vault: { ...app.vault, cachedRead: async () => {
      during.abort(); return "Changed";
  } } }, undefined, { previous: old, signal: during.signal }), { name: "AbortError" });
  assert.equal(JSON.stringify(old), before);
});

test("incompatible model revisions never reuse saved vectors", async () => {
  const { api, state } = await loadIndexer();
  const app = { vault: { configDir: ".obsidian", getMarkdownFiles: () => [{ path: "A.md" }], cachedRead: async () => "Same" } };
  const first = await api.buildIndex(app);
  first.modelRevision = "other";
  state.texts.length = 0;
  await api.buildIndex(app, undefined, { previous: first, changedPaths: new Set() });
  assert.equal(state.texts.flat().length, 1);
});

test("invalid search lengths are rejected before the model is loaded", async () => {
  const { api, state } = await loadIndexer();
  for (const query of [" ", "x".repeat(1001)]) {
    await assert.rejects(() => api.searchIndex({ chunks: [] }, query), /query length/);
  }
  assert.equal(state.loads.length, 0);
});

test("a rename into a private folder while a read is pending stops before inference", async () => {
  const { api, state } = await loadIndexer();
  const file = { path: "Public.md" };
  const app = { vault: { configDir: ".obsidian", getMarkdownFiles: () => [file],
    cachedRead: async () => { file.path = "Private/Moved.md"; return "Synthetic excluded excerpt"; },
  } };
  await assert.rejects(() => api.buildIndex(app, undefined, { excludedFolders: ["Private"] }), /moved during indexing/);
  assert.equal(state.texts.length, 0);
  assert.equal(state.loads.length, 0);
});

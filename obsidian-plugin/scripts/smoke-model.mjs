// Opt-in network test. Only synthetic notes/queries are used; no vault is opened.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const runtime = dirname(require.resolve("onnxruntime-web/wasm", {
  paths: [dirname(require.resolve("@huggingface/transformers"))],
}));
const temporary = await mkdtemp(join(tmpdir(), "vaultmind-model-smoke-"));
try {
  const bundle = join(temporary, "model.mjs");
  await build({
    stdin: { contents: "export {buildIndex, searchIndex} from './src/indexer.ts'; export {env} from '@huggingface/transformers';", resolveDir: root },
    bundle: true, format: "esm", platform: "browser", target: "es2022",
    conditions: ["onnxruntime-web-use-extern-wasm"],
    define: { "process.release.name": '"obsidian"', "window.setTimeout": "setTimeout" },
    plugins: [{ name: "wasm-only", setup(builder) {
      builder.onResolve({ filter: /^onnxruntime-web\/webgpu$/ }, (args) =>
        builder.resolve("onnxruntime-web/wasm", { resolveDir: args.resolveDir, kind: args.kind }));
    } }],
    outfile: bundle,
  });
  const { buildIndex, searchIndex, env } = await import(pathToFileURL(bundle).href);
  // Use the installed standard runtime factory/binary in Node. Production uses
  // the same pinned runtime files from jsDelivr in Obsidian's WebView.
  env.backends.onnx.wasm.wasmPaths = {
    mjs: pathToFileURL(join(runtime, "ort-wasm-simd-threaded.mjs")).href,
    wasm: pathToFileURL(join(runtime, "ort-wasm-simd-threaded.wasm")).href,
  };
  const notes = new Map([
    ["Docker.md", "# Containers\n\nDocker packages applications in containers. Use docker compose to start a group of services."],
    ["Study.md", "# Learning\n\nA study plan for mathematics and school exams."],
    ["Travel.md", "# Holidays\n\nA packing list and a weekend trip itinerary."],
  ]);
  const app = { vault: {
    configDir: ".obsidian",
    getMarkdownFiles: () => [...notes.keys()].map((path) => ({ path })),
    cachedRead: async (file) => notes.get(file.path),
  } };
  console.log("Loading the public model. Synthetic notes only; no vault data is read.");
  const index = await buildIndex(app);
  for (const [query, expected] of [
    ["docker", "Docker.md"],
    ["как запускать приложения в контейнерах", "Docker.md"],
    ["подготовка к экзаменам", "Study.md"],
  ]) {
    const results = await searchIndex(index, query, 3);
    assert.equal(results[0]?.path, expected, query);
    console.log(`PASS: ${query} -> ${expected}`);
  }
  console.log("Real WASM inference passed. This is not a live Obsidian or mobile test.");
} finally {
  await rm(temporary, { recursive: true, force: true });
}

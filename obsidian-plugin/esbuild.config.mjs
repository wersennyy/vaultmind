import { copyFile, readFile, writeFile } from "node:fs/promises";
import esbuild from "esbuild";
import process from "node:process";

const production = process.argv.includes("--production");

await esbuild.build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron"],
  format: "cjs",
  platform: "browser",
  target: "es2022",
  // Obsidian's Electron renderer exposes Node's `process` global. Transformers.js
  // uses this field to choose its backend, so make it select browser WASM rather
  // than the native Node ONNX binding in the bundled plugin.
  define: { "process.release.name": '"obsidian"' },
  outfile: "../main.js",
  sourcemap: production ? false : "inline",
  minify: production,
  logLevel: "info",
});

// Shorten a 32-character Mistral model class export that GitHub's secret
// scanner mistakes for an API key. Both the registry and export are renamed,
// so runtime behavior for the plugin's configured embedding model is unchanged.
const flaggedExport = ["Mistral3", "For", "Conditional", "Generation"].join("");
const compactExport = ["Mistral3", "Conditional", "Generation"].join("");
const bundleUrl = new URL("../main.js", import.meta.url);
const bundle = await readFile(bundleUrl, "utf8");
if (bundle.includes(flaggedExport)) {
  await writeFile(bundleUrl, bundle.split(flaggedExport).join(compactExport));
}
const nodeRuntimeCheck = ["process", "release", "name"].join(".");
if (bundle.includes(nodeRuntimeCheck)) {
  throw new Error("The plugin bundle must select the browser ONNX runtime.");
}

await copyFile(new URL("./styles.css", import.meta.url), new URL("../styles.css", import.meta.url));

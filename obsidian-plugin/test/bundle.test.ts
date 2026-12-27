import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const bundle = readFileSync(new URL("../../main.js", import.meta.url), "utf8");

// Test the shipped dependency bundle, not the mock model used in host fixtures.
// A VM is not a WebView: this detects eager Node/Electron dependencies only.
for (const desktop of [false, true]) {
  test(`release bundle loads with ${desktop ? "desktop" : "browser-only"} globals without network or native modules`, () => {
    class Host {}
    const module = { exports: {} as { default?: unknown } };
    const imports: string[] = [];
    let fetches = 0;
    const context: Record<string, unknown> = {
      module, exports: module.exports,
      require: (name: string) => {
        imports.push(name);
        assert.equal(name, "obsidian", "release must not load a native module");
        return { Plugin: Host, Modal: Host, SuggestModal: Host, PluginSettingTab: Host };
      },
      URL, TextEncoder, TextDecoder, AbortController, WebAssembly,
      setTimeout, clearTimeout,
      fetch: () => { fetches++; throw new Error("Bundle evaluation must not start downloads"); },
    };
    if (desktop) context.process = { release: { name: "node" } };
    context.window = context;
    vm.runInNewContext(bundle, context, { timeout: 10_000 });
    assert.equal(typeof module.exports.default, "function");
    assert.ok(imports.includes("obsidian"));
    assert.equal("Buffer" in context, false);
    assert.equal("process" in context, desktop);
    assert.equal(fetches, 0, "even a caught fetch failure counts as an eager download attempt");
  });
}

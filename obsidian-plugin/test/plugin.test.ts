import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Small host fixture for behavioral checks, not a browser/layout substitute.
class Element {
  children: Element[] = [];
  handlers = new Map<string, (event: any) => void>();
  attributes: Record<string, string> = {};
  text = "";
  cls = "";
  value = "";
  disabled = false;
  type = "";
  tag: string;
  doc: { activeElement: Element | null };
  constructor(tag: string, doc: { activeElement: Element | null } = { activeElement: null }) {
    this.tag = tag; this.doc = doc;
  }
  createEl(tag: string, options: any = {}): Element {
    const element = new Element(tag, this.doc);
    element.text = options.text ?? ""; element.cls = options.cls ?? "";
    element.attributes = options.attr ?? {}; element.type = options.type ?? "";
    this.children.push(element); return element;
  }
  createSpan(options?: any): Element { return this.createEl("span", options); }
  createDiv(options?: any): Element { return this.createEl("div", options); }
  empty(): void { this.children = []; }
  addClass(cls: string): void { this.cls += ` ${cls}`; }
  setAttribute(name: string, value: string): void { this.attributes[name] = value; }
  setText(text: string): void { this.text = text; }
  focus(): void { this.doc.activeElement = this; }
  addEventListener(name: string, callback: (event: any) => void): void { this.handlers.set(name, callback); }
  all(): Element[] { return this.children.flatMap((child) => [child, ...child.all()]); }
  querySelectorAll(): Element[] { return this.all().filter((child) => child.tag === "button" && child.cls === "vaultmind-result"); }
}

async function fixture(saved: unknown = null, version = "1.16.0", layoutReady = false) {
  const state: any = { saved, version, settingsTabs: [], rows: [], reads: [], languageReads: 0, saves: [], notices: [], texts: [], timers: new Map(), nextTimer: 0,
    handlers: new Map(), metadata: new Map(), metadataReads: [], cacheHandlers: new Map(), modelHook: null, failSave: false, modals: [], opened: [],
    createElement: (tag: string) => new Element(tag) };
  const output = await build({
    entryPoints: [fileURLToPath(new URL("../src/main.ts", import.meta.url))],
    bundle: true, platform: "node", format: "cjs", write: false,
    plugins: [{ name: "host-and-model", setup(builder) {
      builder.onResolve({ filter: /^(obsidian|@huggingface\/transformers)$/ }, (args) => ({ path: args.path, namespace: "fake" }));
      builder.onLoad({ filter: /.*/, namespace: "fake" }, (args) => ({ contents: args.path === "obsidian" ? `
        const state = globalThis.state;
        export class TAbstractFile { constructor(path) { this.path = path; } }
        export class TFile extends TAbstractFile {}
        state.TFile = TFile;
        export const requireApiVersion = required => {
          const installed = state.version.split('.').map(Number);
          const wanted = required.split('.').map(Number);
          for (let i=0; i<3; i++) { if (installed[i] !== wanted[i]) return installed[i] > wanted[i]; }
          return true;
        };
        export const getLanguage = () => {
          if (!requireApiVersion('1.8.7')) throw new Error('Unsupported language API');
          state.languageReads++; return 'en';
        };
        export const getAllTags = cache => {
          if (Object.hasOwn(cache, 'raw')) return cache.raw;
          const inline=(cache.tags ?? []).map(item=>item.tag);
          const front=cache.frontmatter?.tags ?? [];
          return [...inline, ...front.map(tag=>tag.startsWith('#') ? tag : '#'+tag)];
        };
        export const normalizePath = path => path.normalize();
        export class Notice { constructor(text) { state.notices.push(text); } }
        export class Modal {
          constructor(app) { this.app = app; this.contentEl = state.createElement('div'); this.modalEl = state.createElement('section'); }
          setTitle(text) { this.title = text; }
          open() { state.modals.push(this); this.onOpen(); }
          close() { this.onClose?.(); }
          onClose() {}
        }
        export class SuggestModal extends Modal {
          setPlaceholder(text) { this.placeholder=text; return this; }
          onOpen() {}
        }
        class Control {
          setValue(value) { this.value = value; return this; }
          addOptions(options) { this.options = options; return this; }
          setPlaceholder(value) { this.placeholder = value; return this; }
          setButtonText(value) { this.text = value; return this; }
          setDisabled(value) { this.disabled = value; return this; }
          onChange(callback) { this.change = callback; return this; }
          onClick(callback) { this.click = callback; return this; }
        }
        export class Setting {
          constructor() { this.controls=[]; state.rows.push(this); }
          setName(value) { this.name=value; return this; }
          setDesc(value) { this.desc=value; return this; }
          addControl(callback) { const control=new Control(); this.controls.push(control); callback(control); return this; }
          addDropdown(cb) { return this.addControl(cb); }
          addToggle(cb) { return this.addControl(cb); }
          addTextArea(cb) { return this.addControl(cb); }
          addButton(cb) { return this.addControl(cb); }
        }
        export class PluginSettingTab {
          constructor() { this.containerEl=state.createElement('div'); }
          update() {
            if (!requireApiVersion('1.13.0')) throw new Error('Unsupported settings API');
            state.rows=[];
            for (const row of this.getSettingDefinitions()) {
              const setting=new Setting().setName(row.name).setDesc(row.desc); row.render?.(setting);
            }
          }
        }
        export class Plugin {
          async loadData() { if (state.saved === "simulate-read-error") throw new Error("synthetic private path"); return state.saved; }
          async saveData(data) {
            if (state.failSave) throw new Error('disk full');
            state.saves.push(JSON.parse(JSON.stringify(data)));
          }
          addCommand(command) { state.commands ??= new Map(); state.commands.set(command.id, command); }
          removeCommand(id) { state.commands.delete(id); }
          addSettingTab(tab) { state.settingsTabs.push(tab); } addRibbonIcon() {} registerEvent() {}
        }
      ` : `
        export const env = {};
        export async function pipeline() {
          return async (texts) => {
            globalThis.state.texts.push(texts);
            if (globalThis.state.modelHook) await globalThis.state.modelHook();
            return { dims: [texts.length, 2], data: texts.flatMap(() => [1, 0]) };
          };
        }
      ` }));
    } }],
  });
  const module: any = { exports: {} };
  vm.runInNewContext(output.outputFiles[0].text, { module, exports: module.exports,
    require: createRequire(import.meta.url), state, AbortController, setTimeout,
    window: {
      setTimeout: (callback: () => void, delay: number) => { if (delay === 0) return setTimeout(callback, 0); const id = ++state.nextTimer; state.timers.set(id, callback); return id; },
      clearTimeout: (id: number) => state.timers.delete(id),
    },
  });
  const notes = new Map([["A.md", "# A\n\nOriginal"], ["B.md", "# B\n\nAnother"]]);
  const files = new Map([...notes.keys()].map((path) => [path, new state.TFile(path)]));
  const app = { vault: {
    configDir: ".obsidian",
    getMarkdownFiles: () => [...files.values()],
    getFileByPath: (path: string) => files.get(path),
    cachedRead: async (file: { path: string }) => { state.reads.push(file.path); return notes.get(file.path); },
    on: (event: string, handler: (...args: any[]) => void) => { state.handlers.set(event, handler); return {}; },
  }, metadataCache: {
    getFileCache: (file: {path:string}) => { state.metadataReads.push(file.path); return state.metadata.has(file.path) ? state.metadata.get(file.path) : {}; },
    on: (event: string, handler: () => void) => {
      if (!state.cacheHandlers.has(event)) state.cacheHandlers.set(event, new Set());
      state.cacheHandlers.get(event).add(handler); return {event,handler};
    },
    offref: (ref: any) => state.cacheHandlers.get(ref.event).delete(ref.handler),
  }, workspace: { layoutReady, onLayoutReady: (callback: () => void) => callback(),
    getLeaf: () => ({ openFile: async (file: unknown, options: unknown) => { state.opened.push({ file, options }); } }),
  } };
  const plugin = new module.exports.default();
  plugin.app = app;
  await plugin.onload();
  const edit = (path: string, text: string) => {
    notes.set(path, text);
    if (!files.has(path)) files.set(path, new state.TFile(path));
    state.handlers.get("modify")(files.get(path));
  };
  return { plugin, state, notes, files, edit };
}

test("unreadable saved data stops startup without exposing host error details", async () => {
  await assert.rejects(() => fixture("simulate-read-error"), (error: Error) => {
    assert.match(error.message, /could not read saved settings/i);
    assert.doesNotMatch(error.message, /synthetic private path/);
    return true;
  });
});

test("a missing privacy configuration cannot restore excerpts or start unattended work", async () => {
  const first = await fixture();
  await first.plugin.updateIndex(false);
  for (const settings of [null, undefined, {}, [], { autoUpdate: true }, { excludedFolders: ["/"] }]) {
    const restored = await fixture({ settings, index: first.plugin.index });
    assert.equal(restored.plugin.index, null);
    assert.equal(restored.plugin.settings.privacyResetRequired, true);
    await restored.plugin.updateIndex(true);
    assert.equal(restored.state.reads.length, 0);
    assert.equal(restored.state.texts.length, 0);
    assert.equal(restored.state.saves.length, 0);
  }
});

test("plugin preserves old indexes, saves new preferences, and does no automatic model work by default", async () => {
  const first = await fixture();
  assert.equal(first.state.texts.length, 0);
  await first.plugin.updateIndex(false);
  const legacy = JSON.parse(JSON.stringify(first.plugin.index));
  const restored = await fixture(legacy);
  assert.equal(restored.plugin.index.chunks.length, 2);
  assert.equal(restored.state.texts.length, 0);
  restored.edit("A.md", "Changed");
  assert.equal(restored.state.timers.size, 0);
  restored.plugin.settings.language = "ru";
  await restored.plugin.persist();
  assert.equal(restored.state.saves.at(-1).settings.language, "ru");
  assert.equal(restored.state.saves.at(-1).index.chunks.length, 2);
});

test("events debounce updates; deletions are removed and persisted without model inference", async () => {
  const { plugin, state, files, edit } = await fixture();
  await plugin.updateIndex(false);
  state.texts.length = 0;
  plugin.settings.autoUpdate = true;
  edit("A.md", "First change");
  edit("A.md", "Second change");
  assert.equal(state.timers.size, 1);
  const callback: any = [...state.timers.values()][0];
  state.timers.clear();
  callback();
  while (plugin.busy) await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.texts.flat().length, 1);
  assert.match(plugin.index.chunks[0].text, /Second change/);
  const deleted = files.get("A.md");
  files.delete("A.md");
  state.handlers.get("delete")(deleted);
  await plugin.persist();
  assert.ok(plugin.index.chunks.every((chunk: any) => chunk.path !== "A.md"));
  assert.ok(state.saves.at(-1).index.chunks.every((chunk: any) => chunk.path !== "A.md"));
  assert.equal(state.texts.flat().length, 1);
  plugin.onunload();
  assert.equal(state.timers.size, 0);
});

test("privacy changes cancel running work and cannot reinsert excluded excerpts", async () => {
  const { plugin, state, edit } = await fixture();
  await plugin.updateIndex(false);
  edit("A.md", "Changed during indexing");
  state.modelHook = () => { plugin.setExcludedFolders(["A.md"]); };
  await plugin.updateIndex(false);
  await plugin.persist();
  assert.ok(plugin.index.chunks.every((chunk: any) => chunk.path !== "A.md"));
  assert.ok(state.saves.at(-1).index.chunks.every((chunk: any) => chunk.path !== "A.md"));
});

test("failed saves keep the previous index and do not enter an automatic retry loop", async () => {
  const { plugin, state, edit } = await fixture();
  await plugin.updateIndex(false);
  const previous = JSON.stringify(plugin.index);
  edit("A.md", "Changed");
  state.failSave = true;
  await plugin.updateIndex(false);
  assert.equal(JSON.stringify(plugin.index), previous);
  assert.equal(plugin.busy, false);
  assert.equal(state.timers.size, 0);
  assert.ok(state.notices.some((message: string) => message.includes("could not be updated")));
});

test("clear keeps preferences and cannot be undone by an in-flight model job", async () => {
  const { plugin, state, edit } = await fixture();
  await plugin.updateIndex(false);
  plugin.settings.language = "ru";
  edit("A.md", "Changed");
  state.modelHook = async () => { await plugin.clearIndex(); };
  await plugin.updateIndex(false);
  assert.equal(plugin.index, null);
  assert.equal(state.saves.at(-1).index, null);
  assert.equal(state.saves.at(-1).settings.language, "ru");
  assert.equal(plugin.dirty, false);
});

test("real search modal supports keyboard focus and opens the heading in the current file", async () => {
  const { plugin, state, notes } = await fixture();
  await plugin.updateIndex(false);
  state.commands.get("search-notes").callback();
  const modal = state.modals.at(-1);
  const input = modal.contentEl.all().find((element: Element) => element.tag === "input");
  const form = modal.contentEl.all().find((element: Element) => element.tag === "form");
  input.value = "Original";
  form.handlers.get("submit")({ preventDefault() {} });
  await new Promise((resolve) => setImmediate(resolve));
  const buttons = modal.contentEl.querySelectorAll();
  assert.equal(buttons.length, 1);
  assert.equal(buttons[0].children[0].all().map((element: Element) => element.text).join(""), "A");
  modal.contentEl.handlers.get("keydown")({ key: "ArrowDown", preventDefault() {} });
  assert.equal(modal.contentEl.doc.activeElement, buttons[0]);
  modal.contentEl.handlers.get("keydown")({ key: "ArrowUp", preventDefault() {} });
  assert.equal(modal.contentEl.doc.activeElement, input);
  notes.set("A.md", "Preamble\n\n# A\n\nOriginal");
  buttons[0].handlers.get("click")({});
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.opened[0].file.path, "A.md");
  assert.equal(state.opened[0].options.eState.line, 2);
});

test("closing the search modal while inference runs does not repopulate its content", async () => {
  const { plugin, state } = await fixture();
  await plugin.updateIndex(false);
  state.commands.get("search-notes").callback();
  const modal = state.modals.at(-1);
  const input = modal.contentEl.all().find((element: Element) => element.tag === "input");
  const form = modal.contentEl.all().find((element: Element) => element.tag === "form");
  let release!: () => void;
  state.modelHook = () => new Promise<void>((resolve) => { release = resolve; });
  input.value = "Original note";
  form.handlers.get("submit")({ preventDefault() {} });
  await new Promise((resolve) => setImmediate(resolve));
  modal.close(); release();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(modal.contentEl.children.length, 0);
});


test("damaged exclusions block indexing and saved results until explicitly reapplied", async () => {
  const first = await fixture();
  await first.plugin.updateIndex(false);
  const restored = await fixture({ settings: { autoUpdate: true, excludedFolders: ["Private", "../outside"] }, index: first.plugin.index });
  assert.equal(restored.plugin.index, null);
  assert.equal(restored.plugin.settings.autoUpdate, false);
  assert.equal(restored.plugin.isEligible("A.md"), false);
  await restored.plugin.updateIndex(true);
  assert.equal(restored.state.texts.length, 0);
  assert.equal(restored.state.timers.size, 0);
  await restored.plugin.persist();
  const reboot = await fixture(restored.state.saves.at(-1));
  await reboot.plugin.updateIndex(true);
  assert.equal(reboot.state.texts.length, 0, "saving other preferences must not remove the privacy lock");
  restored.plugin.setExcludedFolders(["A.md"]);
  await restored.plugin.updateIndex(false);
  assert.equal(restored.plugin.index.chunks.length, 1);
  assert.equal(restored.plugin.index.chunks[0].path, "B.md");
});

test("Obsidian 1.8.0 never calls newer language/settings APIs and keeps usable controls", async () => {
  const { plugin, state } = await fixture(null, "1.8.0");
  assert.equal(plugin.t("search"), "Search notes");
  assert.equal(state.languageReads, 0);
  const tab = state.settingsTabs[0];
  tab.display();
  assert.equal(state.rows.length, 6);
  state.rows.find((row: any) => row.name === "Language").controls[0].change("ru");
  assert.equal(plugin.t("search"), "Поиск по заметкам");
  assert.equal(state.languageReads, 0);
  await plugin.updateIndex(false);
  assert.equal(plugin.index.chunks.length, 2);
});

test("modern settings definitions are searchable and exclusions apply through their controls", async () => {
  const { plugin, state } = await fixture();
  const tab = state.settingsTabs[0];
  assert.ok(tab.getSettingDefinitions().some((row: any) => row.name === "Excluded folders"));
  tab.update();
  const excluded = state.rows.find((row: any) => row.name === "Excluded folders");
  excluded.controls[0].change("A.md");
  excluded.controls[1].click();
  await plugin.updateIndex(false);
  assert.equal(plugin.index.chunks.length, 1);
  assert.equal(plugin.index.chunks[0].path, "B.md");
  state.rows.find((row: any) => row.name === "Language").controls[0].change("ru");
  assert.ok(tab.getSettingDefinitions().some((row: any) => row.name === "Исключённые папки"));
});

const textOf = (element: Element): string => element.text + element.children.map(textOf).join("");
const buttonNamed = (modal: any, text: string): Element => {
  const button = modal.contentEl.all().find((element: Element) => element.tag === "button" && element.text === text);
  assert.ok(button, `Missing button: ${text}`);
  return button;
};
const settleIndex = async (plugin: any) => {
  while (plugin.busy) await new Promise((resolve) => setImmediate(resolve));
};

test("manual preview reads metadata only; cancel and a stale button cannot start work", async () => {
  const { plugin, state } = await fixture();
  state.commands.get("index-notes").callback();
  const preview = state.modals.at(-1);
  const start = buttonNamed(preview, "Start indexing");
  assert.match(textOf(preview.contentEl), /Notes to process/);
  plugin.requestIndexUpdate();
  assert.equal(state.modals.length, 1, "duplicate preview requests must reuse the pending decision");
  assert.equal(state.reads.length, 0);
  assert.equal(state.texts.length, 0);
  assert.equal(state.saves.length, 0);
  buttonNamed(preview, "Cancel").handlers.get("click")!({});
  start.handlers.get("click")!({});
  await settleIndex(plugin);
  assert.equal(state.reads.length, 0);
  assert.equal(state.saves.length, 0);
  plugin.requestIndexUpdate();
  assert.equal(state.modals.length, 2);
});

test("confirmed preview indexes eligible notes and never reads an excluded file", async () => {
  const { plugin, state, files } = await fixture({ settings: { excludedFolders: ["B.md"] } });
  files.get("A.md").stat = { size: 2048, mtime: 1 };
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  assert.match(textOf(preview.contentEl), /2.0 KiB/);
  assert.match(textOf(preview.contentEl), /B.md/);
  assert.equal(state.reads.length, 0);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  await settleIndex(plugin);
  assert.deepEqual(state.reads, ["A.md"]);
  assert.equal(plugin.index.chunks.length, 1);
  assert.equal(state.saves.length, 1);
});

test("changing scope at the same note count requires a refreshed preview before starting", async () => {
  const { plugin, state, files, edit } = await fixture();
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  files.delete("A.md");
  edit("C.md", "Replacement synthetic note");
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  assert.equal(state.reads.length, 0);
  assert.match(textOf(preview.contentEl), /Files or exclusions changed/);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  await settleIndex(plugin);
  assert.deepEqual(state.reads, ["B.md", "C.md"]);
});

test("an edit or exclusion change invalidates a preview without leaking note contents", async () => {
  const { plugin, state, edit } = await fixture();
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  edit("A.md", "NEVER-SHOW-BODY-IN-PREVIEW");
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  assert.match(textOf(preview.contentEl), /Files or exclusions changed/);
  assert.ok(!textOf(preview.contentEl).includes("NEVER-SHOW-BODY-IN-PREVIEW"));
  plugin.setExcludedFolders(["A.md"]);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  assert.equal(state.reads.length, 0);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  await settleIndex(plugin);
  assert.deepEqual(state.reads, ["B.md"]);
});

test("privacy lock and plugin unload prevent a pending preview from starting", async () => {
  for (const unload of [false, true]) {
    const { plugin, state } = await fixture();
    plugin.requestIndexUpdate();
    const preview = state.modals.at(-1);
    const start = buttonNamed(preview, "Start indexing");
    if (unload) plugin.onunload();
    else plugin.settings.privacyResetRequired = true;
    start.handlers.get("click")!({});
    await settleIndex(plugin);
    assert.equal(state.reads.length, 0);
    assert.equal(state.texts.length, 0);
  }
});

test("metadata errors show a dismissible failure and never begin indexing", async () => {
  const { plugin, state } = await fixture();
  plugin.app.vault.getMarkdownFiles = () => { throw new Error("Unavailable metadata"); };
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  assert.match(textOf(preview.contentEl), /Could not read file metadata/);
  buttonNamed(preview, "Cancel").handlers.get("click")!({});
  assert.equal(state.reads.length, 0);
});

test("enabling a fresh plugin in an open vault explains how to find search without opening a modal", async () => {
  const fresh = await fixture(null, "1.16.0", true);
  assert.match(fresh.state.notices.at(-1), /⌘P.*VaultMind.*Search notes/);
  assert.equal(fresh.state.modals.length, 0);
  assert.equal(fresh.state.saves.length, 0);
  assert.equal(fresh.state.reads.length, 0);
  assert.equal(fresh.state.texts.length, 0);
  const existing = await fixture({ settings: { language: "en" } }, "1.16.0", true);
  assert.equal(existing.state.notices.length, 0);
  const startup = await fixture();
  assert.equal(startup.state.notices.length, 0);
});

test("settings and the empty-search shortcut both open a preview rather than indexing", async () => {
  const first = await fixture();
  first.state.settingsTabs[0].update();
  first.state.rows.find((row: any) => row.name === "Index status").controls[0].click();
  buttonNamed(first.state.modals.at(-1), "Start indexing");
  assert.equal(first.state.reads.length, 0);
  const second = await fixture();
  second.state.commands.get("search-notes").callback();
  const intro = second.state.modals.at(-1);
  assert.match(textOf(intro.contentEl), /⌘P.*VaultMind.*Search notes/);
  assert.match(textOf(intro.contentEl), /118 MB/);
  assert.equal(intro.contentEl.all().some((el: Element) => el.tag === "input"), false);
  const review = buttonNamed(intro, "Review folders and size");
  review.handlers.get("click")!({});
  const preview = second.state.modals.at(-1);
  assert.equal(second.state.reads.length, 0);
  assert.equal(second.state.texts.length, 0);
  assert.equal(second.state.saves.length, 0);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  await settleIndex(second.plugin);
  const search = second.state.modals.at(-1);
  assert.ok(search.contentEl.all().some((el: Element) => el.tag === "input"));
  assert.equal(second.state.saves.at(-1).index.chunks.length, 2);
  assert.equal(second.state.texts.flat().length, 2);
  search.close();
  second.state.commands.get("search-notes").callback();
  assert.ok(second.state.modals.at(-1).contentEl.all().some((el: Element) => el.tag === "input"));
});

test("first search respects privacy lock, cancellation, failed saves and empty indexes", async () => {
  const locked = await fixture({ settings: { privacyResetRequired: true } });
  locked.state.commands.get("search-notes").callback();
  const blocked = locked.state.modals.at(-1);
  assert.match(textOf(blocked.contentEl), /exclusions/);
  assert.equal(blocked.contentEl.all().some((el: Element) => el.tag === "button"), false);
  for (const outcome of ["cancel", "failed", "empty"]) {
    const { state, plugin } = await fixture();
    if (outcome === "failed") state.failSave = true;
    if (outcome === "empty") plugin.app.vault.getMarkdownFiles = () => [];
    state.commands.get("search-notes").callback();
    buttonNamed(state.modals.at(-1), "Review folders and size").handlers.get("click")!({});
    const preview = state.modals.at(-1);
    if (outcome === "empty") {
      assert.match(textOf(preview.contentEl), /Add a Markdown note/);
      assert.equal(preview.contentEl.all().some((el: Element) => el.text === "Start indexing"), false);
    }
    buttonNamed(preview, outcome === "failed" ? "Start indexing" : "Cancel").handlers.get("click")!({});
    await settleIndex(plugin);
    assert.equal(state.modals.length, outcome === "failed" ? 3 : 2);
    if (outcome !== "failed") assert.equal(state.reads.length, 0);
    state.commands.get("search-notes").callback();
    buttonNamed(state.modals.at(-1), "Review folders and size");
  }
});

test("Russian first search shows the command and opens a localized preview", async () => {
  const { state } = await fixture({ settings: { language: "ru" } });
  state.commands.get("search-notes").callback();
  const intro = state.modals.at(-1);
  assert.match(textOf(intro.contentEl), /⌘P.*VaultMind.*Поиск по заметкам/);
  buttonNamed(intro, "Проверить папки и объём").handlers.get("click")!({});
  buttonNamed(state.modals.at(-1), "Начать индексацию");
  assert.equal(state.reads.length, 0);
  assert.equal(state.texts.length, 0);
});

test("search cards show ranking signals and highlight literal text without creating note HTML", async () => {
  const { plugin, state, edit } = await fixture();
  edit("A.md", '# Topic\n\n<img src=x onerror="alert(1)"> Literal content');
  await plugin.updateIndex(false);
  state.commands.get("search-notes").callback();
  const modal = state.modals.at(-1);
  const input = modal.contentEl.all().find((element: Element) => element.tag === "input");
  input.value = "img example";
  modal.contentEl.all().find((element: Element) => element.tag === "form").handlers.get("submit")({ preventDefault() {} });
  await new Promise((resolve) => setImmediate(resolve));
  const cards = modal.contentEl.querySelectorAll();
  assert.equal(cards.length, 2);
  assert.match(textOf(cards[0]), /Keywords \+ meaning/);
  assert.match(textOf(cards[1]), /By meaning/);
  assert.match(textOf(cards[0]), /<img src=x onerror="alert\(1\)">/);
  assert.ok(cards[0].all().some((element: Element) => element.tag === "mark" && element.text === "img"));
  assert.ok(!modal.contentEl.all().some((element: Element) => ["img", "script", "a", "iframe"].includes(element.tag)));
  assert.ok(cards[0].all().some((element: Element) => element.cls === "vaultmind-result-path" && element.text === "A.md"));
});

test("privacy changes during search do not render stale excerpts", async () => {
  const { plugin, state } = await fixture();
  await plugin.updateIndex(false);
  state.commands.get("search-notes").callback();
  const modal = state.modals.at(-1);
  state.modelHook = () => plugin.setExcludedFolders(["A.md"]);
  modal.contentEl.all().find((element: Element) => element.tag === "input").value = "Original note";
  modal.contentEl.all().find((element: Element) => element.tag === "form").handlers.get("submit")({ preventDefault() {} });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(modal.contentEl.querySelectorAll().length, 0);
  assert.ok(!textOf(modal.contentEl).includes("Original"));
});

test("oversized search input is rejected before inference", async () => {
  const { plugin, state } = await fixture();
  await plugin.updateIndex(false);
  const calls = state.texts.length;
  state.commands.get("search-notes").callback();
  const modal = state.modals.at(-1);
  modal.contentEl.all().find((element: Element) => element.tag === "input").value = "a".repeat(1001);
  modal.contentEl.all().find((element: Element) => element.tag === "form").handlers.get("submit")({ preventDefault() {} });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.texts.length, calls);
  assert.ok(state.notices.some((text: string) => text.includes("1,000")));
});

test("empty-scope confirmation preserves the previous index until explicitly started", async () => {
  const { plugin, state } = await fixture();
  await plugin.updateIndex(false);
  const before = plugin.index;
  const calls = state.texts.length;
  plugin.app.vault.getMarkdownFiles = () => [];
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  assert.match(textOf(preview.contentEl), /save an empty index/);
  assert.equal(plugin.index, before);
  buttonNamed(preview, "Start indexing").handlers.get("click")!({});
  await settleIndex(plugin);
  assert.equal(plugin.index.chunks.length, 0);
  assert.equal(state.texts.length, calls);
  assert.equal(state.saves.at(-1).index.chunks.length, 0);
});

test("preview folder names remain literal and long exclusion lists stay bounded", async () => {
  const malicious = '<img src=x onerror=alert(1)>';
  const folders = [malicious, ...Array.from({ length: 15 }, (_, i) => `Folder ${i}`)];
  const { plugin, state } = await fixture({ settings: { excludedFolders: folders } });
  plugin.requestIndexUpdate();
  const preview = state.modals.at(-1);
  assert.ok(textOf(preview.contentEl).includes(malicious));
  assert.ok(!preview.contentEl.all().some((element: Element) => element.tag === "img"));
  assert.equal(preview.contentEl.all().filter((element: Element) => element.tag === "li").length, 11);
  assert.equal(state.reads.length, 0);
});

async function scopedFixture() {
  const f=await fixture();f.files.clear();f.notes.clear();
  f.edit('Work/A.md','# A\n\nAllowed original');f.edit('Work-other/B.md','# B\n\nOther original');
  f.state.metadata.set('Work/A.md',{tags:[{tag:'#Project/Notes'}],frontmatter:{tags:['study']}});
  f.state.metadata.set('Work-other/B.md',{tags:[{tag:'#projected'}]});
  await f.plugin.updateIndex(false);f.state.commands.get('search-notes').callback();
  return {...f,modal:f.state.modals.at(-1)};
}
function pickScope(f:any,kind:number,label:string){
  const buttons=f.modal.contentEl.all().filter((e:Element)=>e.cls==='vaultmind-filter-button');
  buttons[kind].handlers.get('click')({});const picker=f.state.modals.at(-1);
  const choice=picker.getSuggestions(label).find((c:any)=>c.label.toLowerCase()===label.toLowerCase());
  assert.ok(choice,`Choice missing: ${label}`);picker.onChooseSuggestion(choice);
}
async function submitScope(f:any,query='original'){
  f.modal.contentEl.all().find((e:Element)=>e.tag==='input').value=query;
  f.modal.contentEl.all().find((e:Element)=>e.tag==='form').handlers.get('submit')({preventDefault(){}});
  await new Promise(resolve=>setImmediate(resolve));
}

test("a late semantic answer cannot overwrite a newer exact-word search", async () => {
  const f = await scopedFixture();
  let release!: () => void;
  f.state.modelHook = () => new Promise<void>((resolve) => { release = resolve; });
  await submitScope(f, "where are the notes");
  const input = f.modal.contentEl.all().find((element: Element) => element.tag === "input");
  input.value = "асус";
  input.handlers.get("input")!({});
  await submitScope(f, "асус");
  assert.match(textOf(f.modal.contentEl), /No whole-word matches/);
  release();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.modal.contentEl.querySelectorAll().length, 0);
  assert.match(textOf(f.modal.contentEl), /No whole-word matches/);
});

test("an absent Russian word clears previous cards even with identical model vectors", async () => {
  const f = await scopedFixture();
  const calls = f.state.texts.length;
  await submitScope(f, "Allowed");
  const cards = f.modal.contentEl.querySelectorAll();
  assert.equal(cards.length, 1);
  assert.match(textOf(cards[0]), /Exact word/);
  const input = f.modal.contentEl.all().find((element: Element) => element.tag === "input");
  input.value = "асус";
  input.handlers.get("input")!({});
  assert.equal(f.modal.contentEl.querySelectorAll().length, 0);
  await submitScope(f, "асус");
  assert.equal(f.modal.contentEl.querySelectorAll().length, 0);
  assert.match(textOf(f.modal.contentEl), /No whole-word matches/);
  assert.equal(f.state.texts.length, calls);
  await submitScope(f, "!!!");
  assert.equal(f.modal.contentEl.querySelectorAll().length, 0);
  assert.equal(f.state.texts.length, calls);
  await submitScope(f, "как готовиться к экзамену");
  assert.ok(f.state.texts.length > calls);
});

test('folder and tag selection is applied before ranking while the index and settings stay unchanged',async()=>{
  const f=await scopedFixture();const saved=JSON.stringify(f.plugin.index);const reads=f.state.reads.length;
  pickScope(f,0,'Work');pickScope(f,1,'#Project');assert.equal(f.state.reads.length,reads);
  await submitScope(f,'Other');
  assert.equal(f.modal.contentEl.querySelectorAll().length,0);
  await submitScope(f,'Allowed');const cards=f.modal.contentEl.querySelectorAll();
  assert.equal(cards.length,1);assert.match(textOf(cards[0]),/Work\/A.md/);
  assert.equal(JSON.stringify(f.plugin.index),saved);
  await f.plugin.persist();assert.ok(!JSON.stringify(f.state.saves.at(-1).settings).includes('Project'));
});
test('root empty scope never invokes the model and reset restores all indexed notes',async()=>{
  const f=await scopedFixture();const calls=f.state.texts.length;
  pickScope(f,0,'Vault root');await submitScope(f);
  assert.equal(f.state.texts.length,calls);assert.equal(f.modal.contentEl.querySelectorAll().length,0);
  buttonNamed(f.modal,'Reset').handlers.get('click')!({});await submitScope(f);
  assert.equal(f.modal.contentEl.querySelectorAll().length,2);
});
test('inline and frontmatter tags are offered through the same safe metadata adapter',async()=>{
  const f=await scopedFixture();pickScope(f,1,'#study');await submitScope(f);
  assert.equal(f.modal.contentEl.querySelectorAll().length,1);
  assert.match(textOf(f.modal.contentEl.querySelectorAll()[0]),/Work\/A.md/);
});
test('excluded metadata and folder suggestions cannot leak through the picker',async()=>{
  const f=await scopedFixture();f.plugin.setExcludedFolders(['Work']);f.state.metadataReads.length=0;
  const buttons=f.modal.contentEl.all().filter((e:Element)=>e.cls==='vaultmind-filter-button');
  buttons[0].handlers.get('click')!({});const picker=f.state.modals.at(-1);
  assert.ok(!picker.getSuggestions('').some((c:any)=>c.label==='Work'));
  assert.ok(!f.state.metadataReads.includes('Work/A.md'));picker.close();
});
test('metadata changed during inference immediately invalidates results and listeners are removed on close',async()=>{
  const f=await scopedFixture();pickScope(f,1,'#Project');
  f.state.modelHook=()=>{f.state.metadata.set('Work/A.md',{tags:[]});for(const cb of f.state.cacheHandlers.get('changed'))cb();};
  await submitScope(f,'original question');assert.equal(f.modal.contentEl.querySelectorAll().length,0);
  f.modal.close();for(const handlers of f.state.cacheHandlers.values())assert.equal(handlers.size,0);
});
test('the final metadata signature also rejects changes when a host event was missed',async()=>{
  const f=await scopedFixture();pickScope(f,1,'#Project');
  f.state.modelHook=()=>f.state.metadata.set('Work/A.md',{tags:[]});
  await submitScope(f,'original question');assert.equal(f.modal.contentEl.querySelectorAll().length,0);
});
test('unknown metadata remains searchable without a tag filter and is clearly disclosed',async()=>{
  const f=await scopedFixture();f.state.metadata.set('Work/A.md',null);
  await submitScope(f);assert.equal(f.modal.contentEl.querySelectorAll().length,2);
  assert.match(textOf(f.modal.contentEl),/unavailable tag metadata/);
});
test('tag labels and folder names remain literal and suggestions are bounded and searchable',async()=>{
  const f=await scopedFixture();f.state.metadata.set('Work/A.md',{raw:['#<img>',...Array.from({length:80},(_,i)=>'#tag'+i)]});
  const tagButton=f.modal.contentEl.all().filter((e:Element)=>e.cls==='vaultmind-filter-button')[1];tagButton.handlers.get('click')!({});
  const picker=f.state.modals.at(-1);assert.equal(picker.getSuggestions('').length,50);
  const item=picker.getSuggestions('#<img>')[0];const el=new Element('div');picker.renderSuggestion(item,el);
  assert.equal(el.text,'#<img>');assert.equal(el.children.length,0);
  picker.onChooseSuggestion(item);await submitScope(f);assert.equal(f.modal.contentEl.querySelectorAll().length,1);
});
test('unloading the plugin closes the search and picker and prevents a late selection',async()=>{
  const f=await scopedFixture();const button=f.modal.contentEl.all().filter((e:Element)=>e.cls==='vaultmind-filter-button')[0];
  button.handlers.get('click')!({});const picker=f.state.modals.at(-1),choice=picker.getSuggestions('Work')[0];
  f.plugin.onunload();picker.onChooseSuggestion(choice);
  assert.equal(f.modal.contentEl.children.length,0);for(const h of f.state.cacheHandlers.values())assert.equal(h.size,0);
});

test('closed search forms and picker buttons cannot perform late reads or inference',async()=>{
  const f=await scopedFixture();const form=f.modal.contentEl.all().find((e:Element)=>e.tag==='form');
  const input=f.modal.contentEl.all().find((e:Element)=>e.tag==='input');input.value='original';
  const button=f.modal.contentEl.all().find((e:Element)=>e.cls==='vaultmind-filter-button');
  f.modal.close();const calls=f.state.texts.length,reads=f.state.metadataReads.length;
  form.handlers.get('submit')({preventDefault(){}});button.handlers.get('click')({});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(f.state.texts.length,calls);assert.equal(f.state.metadataReads.length,reads);
});
test('opening a card rechecks the chosen tag after the asynchronous note read',async()=>{
  const f=await scopedFixture();pickScope(f,1,'#Project');await submitScope(f);
  const card=f.modal.contentEl.querySelectorAll()[0];let release!:(value:string)=>void;
  f.plugin.app.vault.cachedRead=()=>new Promise<string>(resolve=>{release=resolve;});
  card.handlers.get('click')!({});f.state.metadata.set('Work/A.md',{tags:[]});release('# A\n\nAllowed original');
  await new Promise(resolve=>setImmediate(resolve));assert.equal(f.state.opened.length,0);
});

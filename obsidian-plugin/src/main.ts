import { getLanguage, Modal, normalizePath, Notice, Plugin, PluginSettingTab, requireApiVersion, Setting, TFile } from "obsidian";
import type { TAbstractFile } from "obsidian";
import { isStoredIndex } from "./validation";
import { distinctNotes, resultPreview } from "./presentation";
import { buildIndex, MODEL_ID, MODEL_REVISION, searchIndex } from "./indexer";
import type { SearchResult, StoredIndex } from "./indexer";
import { chunkMarkdown } from "./chunker";
import { DEFAULT_SETTINGS, parseExcludedFolders, readSettings } from "./settings";
import type { VaultMindSettings } from "./settings";
import { resolveLanguage, translate } from "./i18n";
import type { Message } from "./i18n";
import { createIndexPlan, formatSourceSize, isIndexablePath } from "./index-plan";
import type { IndexPlan } from "./index-plan";
import { highlightParts, MAX_QUERY_LENGTH } from "./matching";

function renderHighlighted(element: HTMLElement, text: string, query: string): void {
  for (const part of highlightParts(text, query)) {
    if (part.matched) element.createEl("mark", { cls: "vaultmind-highlight", text: part.text });
    else element.createSpan({ text: part.text });
  }
}

class SearchModal extends Modal {
  private closed = false;
  constructor(private readonly plugin: VaultMindPlugin) { super(plugin.app); }

  onOpen(): void {
    this.closed = false;
    const t = (key: Message) => this.plugin.t(key);
    this.contentEl.empty();
    this.modalEl.addClass("vaultmind-search-modal");
    this.setTitle("VaultMind");
    const form = this.contentEl.createEl("form", { cls: "vaultmind-search-form" });
    const input = form.createEl("input", { type: "search", placeholder: t("placeholder") });
    input.setAttribute("aria-label", t("search"));
    input.addClass("vaultmind-search-input");
    input.maxLength = MAX_QUERY_LENGTH;
    const submit = form.createEl("button", { text: t("find"), cls: "vaultmind-search-submit" });
    submit.type = "submit";
    this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: t("matchHint") });
    const resultsEl = this.contentEl.createDiv({ cls: "vaultmind-results" });
    resultsEl.setAttribute("aria-live", "polite");
    resultsEl.createEl("p", {
      cls: "vaultmind-search-message", text: t(this.plugin.index ? "welcome" : "noIndex"),
    });
    if (!this.plugin.index) {
      resultsEl.createEl("p", { cls: "vaultmind-search-message", text: t("modelConsent") });
      const indexButton = resultsEl.createEl("button", { text: t("index") });
      indexButton.addEventListener("click", () => { this.close(); this.plugin.requestIndexUpdate(); });
    } else if (this.plugin.dirty) {
      resultsEl.createEl("p", { cls: "vaultmind-search-message", text: t("stale") });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = input.value.trim();
      if (!query || submit.disabled) return;
      if (query.length > MAX_QUERY_LENGTH) { new Notice(t("queryTooLong")); return; }
      const index = this.plugin.index;
      if (!index) { new Notice(t("noIndex")); return; }
      if (!index.chunks.length) {
        resultsEl.empty();
        resultsEl.createEl("p", { text: t("noResults"), cls: "vaultmind-search-message" });
        return;
      }
      submit.disabled = true;
      submit.setText(t("searching"));
      resultsEl.empty();
      resultsEl.setAttribute("aria-busy", "true");
      resultsEl.createEl("p", { text: t("searching"), cls: "vaultmind-search-message" });
      void searchIndex(index, query, index.chunks.length).then((results) => {
        if (this.closed) return;
        resultsEl.empty();
        if (index !== this.plugin.index) {
          resultsEl.createEl("p", { text: t("stale"), cls: "vaultmind-search-message" });
          return;
        }
        const available = distinctNotes(results.filter((result) => this.plugin.isEligible(result.path)
          && this.app.vault.getFileByPath(result.path) !== null));
        if (!available.length) {
          resultsEl.createEl("p", { text: t("noResults"), cls: "vaultmind-search-message" });
          return;
        }
        resultsEl.createDiv({ cls: "vaultmind-results-summary", text: `${t("notes")}: ${available.length}` });
        for (const result of available) {
          const button = resultsEl.createEl("button", {
            cls: "vaultmind-result", attr: { type: "button", "aria-label": `${t("open")}: ${result.title}` },
          });
          renderHighlighted(button.createSpan({ cls: "vaultmind-result-title" }), result.title.slice(0, 512), query);
          const meta = button.createSpan({ cls: "vaultmind-result-meta" });
          meta.createSpan({ cls: "vaultmind-match-kind", text: t(result.matchedTerms?.length ? "keywordMatch" : "semanticMatch") });
          meta.createSpan({ cls: "vaultmind-result-path", text: result.path });
          if (result.section && result.section !== "Основное") {
            renderHighlighted(button.createSpan({ cls: "vaultmind-result-section" }), result.section.slice(0, 512), query);
          }
          renderHighlighted(button.createSpan({ cls: "vaultmind-result-preview" }), resultPreview(result.text, 360, query), query);
          button.addEventListener("click", () => { void this.openResult(result); });
        }
      }).catch(() => {
        if (this.closed) return;
        resultsEl.empty();
        resultsEl.createEl("p", { text: t("searchFailed"), cls: "vaultmind-search-message" });
      }).finally(() => {
        if (this.closed) return;
        resultsEl.setAttribute("aria-busy", "false");
        submit.disabled = false;
        submit.setText(t("find"));
      });
    });
    this.contentEl.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const buttons = Array.from(resultsEl.querySelectorAll<HTMLButtonElement>("button.vaultmind-result"));
      if (!buttons.length) return;
      event.preventDefault();
      const position = buttons.findIndex((button) => button === this.contentEl.doc.activeElement);
      if (position === 0 && event.key === "ArrowUp") { input.focus(); return; }
      const next = position < 0 ? (event.key === "ArrowDown" ? 0 : buttons.length - 1)
        : Math.min(buttons.length - 1, position + (event.key === "ArrowDown" ? 1 : -1));
      buttons[next].focus();
    });
    input.focus();
  }

  private async openResult(result: SearchResult): Promise<void> {
    const file = this.plugin.isEligible(result.path) ? this.app.vault.getFileByPath(result.path) : null;
    if (!file) { new Notice(this.plugin.t("missing")); return; }
    try {
      // Resolve the heading in the current file instead of trusting an old line number.
      const current = chunkMarkdown(file.path, await this.app.vault.cachedRead(file));
      const match = current.find((chunk) => chunk.text === result.text)
        ?? current.find((chunk) => chunk.section === result.section);
      if (!this.plugin.isEligible(file.path)) return;
      await this.app.workspace.getLeaf(false).openFile(file, {
        active: true, eState: { line: match?.line ?? 0 },
      });
      this.close();
    } catch { new Notice(this.plugin.t("openFailed")); }
  }

  onClose(): void { this.closed = true; this.contentEl.empty(); }
}

class IndexPreviewModal extends Modal {
  private plan!: IndexPlan;
  private closed = false;
  constructor(private readonly plugin: VaultMindPlugin, private readonly released: () => void) { super(plugin.app); }
  onOpen(): void {
    this.closed = false;
    this.modalEl.addClass("vaultmind-index-preview-modal");
    this.setTitle(this.plugin.t("previewTitle"));
    this.render(false);
  }
  private render(changed: boolean): void {
    const t = (key: Message) => this.plugin.t(key);
    this.contentEl.empty();
    try { this.plan = this.plugin.indexPlan(); }
    catch {
      this.contentEl.createEl("p", { text: t("previewFailed") });
      this.contentEl.createEl("button", { text: t("cancel") }).addEventListener("click", () => this.close());
      return;
    }
    if (changed) this.contentEl.createEl("p", { cls: "vaultmind-preview-warning", text: t("previewChanged"), attr: { role: "status" } });
    this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: t("previewHint") });
    const stats = this.contentEl.createDiv({ cls: "vaultmind-preview-stats" });
    for (const [label, value] of [
      [t("previewNotes"), String(this.plan.notes)],
      [t("sourceSize"), `${this.plan.unknownSizes ? "≥ " : ""}${formatSourceSize(this.plan.bytes)}`],
      [t("previewExcluded"), String(this.plan.excluded)],
    ]) {
      const card = stats.createDiv({ cls: "vaultmind-preview-stat" });
      card.createSpan({ cls: "vaultmind-preview-value", text: value });
      card.createSpan({ cls: "vaultmind-preview-label", text: label });
    }
    if (this.plan.unknownSizes) this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: `${t("unknownSizes")}: ${this.plan.unknownSizes}` });
    if (this.plan.skipped) this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: `${t("previewSkipped")}: ${this.plan.skipped}` });
    this.contentEl.createEl("h3", { text: t("excluded") });
    if (this.plan.folders.length) {
      const list = this.contentEl.createEl("ul", { cls: "vaultmind-preview-folders" });
      for (const folder of this.plan.folders.slice(0, 10)) list.createEl("li", { text: folder.length > 200 ? `${folder.slice(0, 200)}…` : folder });
      if (this.plan.folders.length > 10) list.createEl("li", { text: `${t("moreFolders")}: ${this.plan.folders.length - 10}` });
    } else this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: t("noExclusions") });
    if (!this.plan.notes) this.contentEl.createEl("p", { cls: "vaultmind-preview-warning", text: t("previewEmpty") });
    if (this.plan.large) this.contentEl.createEl("p", { cls: "vaultmind-preview-warning", text: t("largeVault") });
    this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: t("modelConsent") });
    this.contentEl.createEl("p", { cls: "vaultmind-search-message", text: t("privacy") });
    const actions = this.contentEl.createDiv({ cls: "vaultmind-preview-actions" });
    const cancel = actions.createEl("button", { text: t("cancel"), attr: { type: "button" } });
    cancel.addEventListener("click", () => this.close());
    const start = actions.createEl("button", { cls: "mod-cta", text: t("startIndex"), attr: { type: "button" } });
    start.addEventListener("click", () => {
      if (this.closed) return;
      if (this.plugin.settings.privacyResetRequired) { this.close(); new Notice(t("privacyResetRequired")); return; }
      if (this.plugin.busy) { new Notice(t("busy")); return; }
      try {
        if (this.plugin.indexPlan().signature !== this.plan.signature) { this.render(true); return; }
      } catch { new Notice(t("previewFailed")); return; }
      this.close();
      void this.plugin.updateIndex(true);
    });
    cancel.focus();
  }
  onClose(): void { this.closed = true; this.contentEl.empty(); this.released(); }
}

class IndexModal extends Modal {
  private message!: HTMLParagraphElement;
  constructor(private readonly plugin: VaultMindPlugin, private readonly controller: AbortController) { super(plugin.app); }
  onOpen(): void {
    this.setTitle(this.plugin.t("busy"));
    this.message = this.contentEl.createEl("p", { text: this.plugin.t("reading"), attr: { "aria-live": "polite" } });
    this.contentEl.createEl("p", { text: this.plugin.t("modelConsent"), cls: "vaultmind-search-message" });
    const cancel = this.contentEl.createEl("button", { text: this.plugin.t("cancel") });
    cancel.addEventListener("click", () => this.close());
  }
  update(message: string): void { if (this.message) this.message.setText(message); }
  onClose(): void { this.controller.abort(); this.contentEl.empty(); }
}

class ClearModal extends Modal {
  constructor(private readonly plugin: VaultMindPlugin) { super(plugin.app); }
  onOpen(): void {
    this.setTitle(this.plugin.t("clearQuestion"));
    this.contentEl.createEl("p", { text: this.plugin.t("clearHint") });
    new Setting(this.contentEl)
      .addButton((button) => button.setButtonText(this.plugin.t("cancel")).onClick(() => this.close()))
      .addButton((button) => button.setButtonText(this.plugin.t("clearConfirm")).onClick(() => {
        this.close(); void this.plugin.clearIndex();
      }));
  }
}

interface PreferenceRow {
  name: string;
  desc: string;
  render: (setting: Setting) => void;
}

class VaultMindSettingsTab extends PluginSettingTab {
  constructor(private readonly plugin: VaultMindPlugin) { super(plugin.app, plugin); }

  // Searchable settings on Obsidian 1.13+, with the same controls on older hosts.
  getSettingDefinitions(): PreferenceRow[] { return this.rows(); }

  display(): void {
    this.renderLegacy();
  }

  private renderLegacy(): void {
    this.containerEl.empty();
    for (const row of this.rows()) {
      const setting = new Setting(this.containerEl).setName(row.name).setDesc(row.desc);
      row.render?.(setting);
    }
  }

  private refresh(): void {
    if (requireApiVersion("1.13.0")) this.update();
    else this.renderLegacy();
  }

  private rows(): PreferenceRow[] {
    const t = (key: Message) => this.plugin.t(key);
    const settings = this.plugin.settings;
    let folders = settings.excludedFolders.join("\n");
    return [
      { name: t("language"), desc: t("languageHint"), render: (setting) => {
        setting.addDropdown((dropdown) => dropdown.addOptions({ auto: t("automatic"), en: "English", ru: "Русский" })
          .setValue(settings.language).onChange((value) => {
            this.plugin.settings.language = value === "ru" || value === "en" ? value : "auto";
            this.plugin.refreshCommands();
            void this.plugin.persist().catch(() => new Notice(t("saveFailed")));
            this.refresh();
          }));
      } },
      { name: t("autoUpdate"), desc: t("autoHint"), render: (setting) => {
        setting.addToggle((toggle) => toggle.setValue(settings.autoUpdate).onChange((value) => {
          this.plugin.settings.autoUpdate = value;
          void this.plugin.persist().catch(() => new Notice(t("saveFailed")));
          this.plugin.configureAutoUpdate();
        }));
      } },
      { name: t("excluded"), desc: t("excludedHint"), render: (setting) => {
        setting.addTextArea((input) => input.setValue(folders).setPlaceholder("Archive\nPrivate")
          .onChange((value) => { folders = value; }))
          .addButton((button) => button.setButtonText(t("apply")).onClick(() => {
            let parsed: string[];
            try { parsed = parseExcludedFolders(folders).map((folder) => normalizePath(folder)); }
            catch { new Notice(t("invalidFolders")); return; }
            this.plugin.setExcludedFolders(parsed);
            void this.plugin.persist().then(() => new Notice(t("foldersSaved")))
              .catch(() => new Notice(t("saveFailed")));
            this.refresh();
          }));
      } },
      { name: t("status"), desc: this.plugin.status(), render: (setting) => {
        setting.addButton((button) => button.setButtonText(t("index")).setDisabled(this.plugin.busy)
          .onClick(() => { this.plugin.requestIndexUpdate(); }));
      } },
      { name: t("clear"), desc: t("clearHint"), render: (setting) => {
        setting.addButton((button) => button.setButtonText(t("clear")).onClick(() => new ClearModal(this.plugin).open()));
      } },
      { name: "", desc: t("privacy"), render: () => undefined },
    ];
  }
}

export default class VaultMindPlugin extends Plugin {
  index: StoredIndex | null = null;
  settings: VaultMindSettings = { ...DEFAULT_SETTINGS, excludedFolders: [] };
  dirty = false;
  private controller: AbortController | null = null;
  private timer: number | undefined;
  private changes = new Set<string>();
  private fullRefresh = false;
  private saveTail: Promise<void> = Promise.resolve();
  private unloaded = false;
  private generation = 0;
  private commandsReady = false;
  private preview: IndexPreviewModal | null = null;
  get busy(): boolean { return this.controller !== null; }
  t(key: Message): string {
    const appLanguage = requireApiVersion("1.8.7") ? getLanguage() : "en";
    return translate(resolveLanguage(this.settings.language, appLanguage), key);
  }
  isEligible(path: string): boolean {
    return !this.settings.privacyResetRequired && isIndexablePath(path, this.app.vault.configDir, this.settings.excludedFolders);
  }
  status(): string {
    if (this.busy) return this.t("busy");
    if (!this.index) return this.t("notReady");
    const notes = new Set(this.index.chunks.map((chunk) => chunk.path)).size;
    const date = new Date(this.index.updatedAt);
    return `${this.t("notes")}: ${notes} · ${this.t("passages")}: ${this.index.chunks.length}\n`
      + `${this.t("updated")}: ${Number.isFinite(date.getTime()) ? date.toLocaleString() : this.t("never")}`
      + (this.dirty ? `\n${this.t("stale")}` : "");
  }
  async onload(): Promise<void> {
    let saved: unknown;
    try { saved = await this.loadData(); }
    catch { new Notice(this.t("saveFailed")); }
    const envelope = saved && typeof saved === "object" ? saved as Record<string, unknown> : {};
    this.settings = readSettings(envelope.settings);
    if (this.settings.privacyResetRequired) new Notice(this.t("privacyResetRequired"), 10000);
    const candidate = "index" in envelope ? envelope.index : saved;
    if (!this.settings.privacyResetRequired && isStoredIndex(candidate)
      && candidate.modelId === MODEL_ID && candidate.modelRevision === MODEL_REVISION) {
      this.index = { ...candidate, chunks: candidate.chunks.filter((chunk) => this.isEligible(chunk.path)) };
    }
    this.refreshCommands();
    this.addSettingTab(new VaultMindSettingsTab(this));
    this.addRibbonIcon("search", "VaultMind", () => new SearchModal(this).open());
    this.app.workspace.onLayoutReady(() => {
      if (this.unloaded) return;
      this.registerEvent(this.app.vault.on("modify", (file) => this.noteChanged(file)));
      this.registerEvent(this.app.vault.on("create", (file) => this.noteChanged(file)));
      this.registerEvent(this.app.vault.on("delete", (file) => this.noteChanged(file, file.path, true)));
      this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.noteChanged(file, oldPath, true)));
      // Reconcile edits made while the plugin was disabled, but never load a model before first indexing.
      this.fullRefresh = this.index !== null;
      this.dirty = this.index !== null;
      this.configureAutoUpdate();
    });
  }
  refreshCommands(): void {
    if (this.commandsReady) for (const id of ["search-notes", "index-notes", "clear-index"]) this.removeCommand(id);
    this.addCommand({ id: "search-notes", name: this.t("search"), callback: () => new SearchModal(this).open() });
    this.addCommand({ id: "index-notes", name: this.t("index"), callback: () => this.requestIndexUpdate() });
    this.addCommand({ id: "clear-index", name: this.t("clear"), callback: () => new ClearModal(this).open() });
    this.commandsReady = true;
  }
  persist(): Promise<void> {
    const operation = this.saveTail.catch(() => undefined).then(() => this.saveData({
      settings: this.settings, index: this.index,
    }));
    this.saveTail = operation;
    return operation;
  }
  private noteChanged(file: TAbstractFile, oldPath?: string, removeOld = false): void {
    if (!(file instanceof TFile) && !removeOld) return;
    const path = oldPath ?? file.path;
    const affects = this.isEligible(file.path) || (this.index?.chunks.some((chunk) =>
      chunk.path === path || chunk.path.startsWith(`${path}/`)) ?? false);
    if (!affects) return;
    this.generation++;
    this.changes.add(file.path);
    if (oldPath) this.changes.add(oldPath);
    if (!(file instanceof TFile)) this.fullRefresh = true;
    if (this.index && removeOld) {
      this.index = { ...this.index, chunks: this.index.chunks.filter((chunk) =>
        chunk.path !== path && !chunk.path.startsWith(`${path}/`)) };
      void this.persist().catch(() => new Notice(this.t("saveFailed")));
    }
    this.dirty = true;
    this.configureAutoUpdate();
  }
  configureAutoUpdate(): void {
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.unloaded && this.settings.autoUpdate && this.index && this.dirty && !this.busy) {
      this.timer = window.setTimeout(() => { this.timer = undefined; void this.updateIndex(false); }, 2000);
    }
  }
  setExcludedFolders(folders: string[]): void {
    const validated = parseExcludedFolders(folders.join("\n"));
    this.controller?.abort();
    this.generation++;
    this.settings.excludedFolders = validated;
    this.settings.privacyResetRequired = false;
    if (this.index) this.index = { ...this.index, chunks: this.index.chunks.filter((chunk) => this.isEligible(chunk.path)) };
    this.fullRefresh = true;
    this.dirty = true;
    this.configureAutoUpdate();
  }
  async clearIndex(): Promise<void> {
    this.controller?.abort();
    this.generation++;
    this.index = null;
    this.changes.clear();
    this.fullRefresh = false;
    this.dirty = false;
    this.configureAutoUpdate();
    try { await this.persist(); new Notice(this.t("cleared")); }
    catch { new Notice(this.t("saveFailed")); }
  }
  indexPlan(): IndexPlan {
    const plan = createIndexPlan(this.app.vault.getMarkdownFiles(), this.app.vault.configDir, this.settings.excludedFolders);
    return { ...plan, signature: JSON.stringify([plan.signature, this.generation]) };
  }
  requestIndexUpdate(): void {
    if (this.busy || this.unloaded || this.preview) return;
    if (this.settings.privacyResetRequired) { new Notice(this.t("privacyResetRequired"), 10000); return; }
    const preview = new IndexPreviewModal(this, () => { if (this.preview === preview) this.preview = null; });
    this.preview = preview;
    preview.open();
  }
  async updateIndex(manual: boolean): Promise<void> {
    if (this.busy || this.unloaded) return;
    if (this.settings.privacyResetRequired) {
      new Notice(this.t("privacyResetRequired"), 10000);
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    this.timer = undefined;
    const modal = manual ? new IndexModal(this, controller) : null;
    modal?.open();
    const generation = this.generation;
    const paths = new Set(this.changes);
    const full = manual || this.fullRefresh;
    this.changes.clear();
    let succeeded = false;
    try {
      const next = await buildIndex(this.app, (done, total) => {
        modal?.update(`${this.t("embedding")}: ${done} / ${total}`);
      }, {
        previous: this.index, changedPaths: full ? undefined : paths,
        excludedFolders: [...this.settings.excludedFolders], signal: controller.signal,
        onStage: (stage) => modal?.update(this.t(stage)),
      });
      if (controller.signal.aborted || this.unloaded) return;
      // Never publish a snapshot made while files were edited or privacy preferences changed.
      if (generation !== this.generation) {
        paths.forEach((path) => this.changes.add(path));
        this.fullRefresh ||= full;
        this.dirty = true;
        if (manual) new Notice(this.t("stale"));
        return;
      }
      const previous = this.index;
      this.index = next;
      try { await this.persist(); }
      catch (error) {
        if (this.index === next) this.index = previous;
        throw error;
      }
      succeeded = true;
      if (generation === this.generation) { this.fullRefresh = false; this.dirty = false; }
      if (manual) new Notice(`${this.t("ready")}. ${this.t("notes")}: ${new Set(next.chunks.map((chunk) => chunk.path)).size}.`);
    } catch {
      // Clearing during an update must also keep the cleared dirty/pending state.
      if (!(controller.signal.aborted && generation !== this.generation && this.index === null)) {
        paths.forEach((path) => this.changes.add(path));
        this.fullRefresh ||= full;
        this.dirty = this.index !== null || paths.size > 0;
      }
      if (!this.unloaded) new Notice(this.t(controller.signal.aborted ? "cancelled" : "indexFailed"), 8000);
    } finally {
      const aborted = controller.signal.aborted;
      this.controller = null;
      modal?.close();
      // Failed downloads and explicit cancellation do not cause a retry loop.
      if (!aborted && (succeeded || generation !== this.generation)) this.configureAutoUpdate();
    }
  }
  onunload(): void {
    this.unloaded = true;
    this.preview?.close();
    this.controller?.abort();
    if (this.timer !== undefined) window.clearTimeout(this.timer);
  }
}

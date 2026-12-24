import { App, Modal, Notice, Plugin } from "obsidian";
import {
  buildIndex,
  MODEL_ID,
  MODEL_REVISION,
  SearchResult,
  searchIndex,
  StoredIndex,
} from "./indexer";

class SearchModal extends Modal {
  private readonly getIndex: () => StoredIndex | null;

  constructor(app: App, getIndex: () => StoredIndex | null) {
    super(app);
    this.getIndex = getIndex;
  }

  onOpen(): void {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: "Поиск по заметкам" });

    const form = this.contentEl.createEl("form");
    const input = form.createEl("input", {
      type: "search",
      placeholder: "Например: как изменить горячие клавиши",
    });
    input.setAttribute("aria-label", "Запрос для поиска по заметкам");
    input.addClass("vaultmind-search-input");
    const submit = form.createEl("button", { text: "Найти" });
    submit.type = "submit";

    const resultsEl = this.contentEl.createDiv({ cls: "vaultmind-results" });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.runSearch(input.value, submit, resultsEl);
    });
    input.focus();
  }

  private async runSearch(
    rawQuery: string,
    submit: HTMLButtonElement,
    resultsEl: HTMLDivElement,
  ): Promise<void> {
    const query = rawQuery.trim();
    if (!query) return;

    const index = this.getIndex();
    if (!index?.chunks.length) {
      new Notice("Сначала запусти команду «VaultMind: Индексировать заметки».");
      return;
    }

    submit.disabled = true;
    resultsEl.empty();
    resultsEl.createEl("p", { text: "Ищу подходящие заметки…" });

    try {
      const results = await searchIndex(index, query, 5);
      this.renderResults(resultsEl, results);
    } catch (error) {
      resultsEl.empty();
      resultsEl.createEl("p", {
        text: `Поиск не выполнился: ${errorMessage(error)}`,
      });
    } finally {
      submit.disabled = false;
    }
  }

  private renderResults(container: HTMLDivElement, results: SearchResult[]): void {
    container.empty();
    if (results.length === 0) {
      container.createEl("p", { text: "Подходящих фрагментов не найдено." });
      return;
    }

    for (const result of results) {
      const button = container.createEl("button", {
        cls: "vaultmind-result",
        attr: { type: "button" },
      });
      button.createEl("strong", { text: `${result.title} → ${result.section}` });
      button.createEl("span", {
        text: result.text.replace(/\s+/g, " ").slice(0, 220),
      });
      button.addEventListener("click", () => {
        void this.app.workspace.openLinkText(result.path, "", true);
        this.close();
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isStoredIndex(value: unknown): value is StoredIndex {
  if (!value || typeof value !== "object") return false;
  const index = value as Partial<StoredIndex>;
  return (
    index.schema === 1 &&
    typeof index.modelId === "string" &&
    typeof index.modelRevision === "string" &&
    typeof index.updatedAt === "string" &&
    Array.isArray(index.chunks) &&
    index.chunks.every(
      (chunk) =>
        !!chunk &&
        typeof chunk.id === "string" &&
        typeof chunk.path === "string" &&
        typeof chunk.title === "string" &&
        typeof chunk.section === "string" &&
        typeof chunk.text === "string" &&
        Array.isArray(chunk.embedding) &&
        chunk.embedding.every(Number.isFinite),
    )
  );
}

function russianCount(value: number, one: string, few: string, many: string): string {
  const lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return `${value} ${many}`;
  switch (value % 10) {
    case 1:
      return `${value} ${one}`;
    case 2:
    case 3:
    case 4:
      return `${value} ${few}`;
    default:
      return `${value} ${many}`;
  }
}

export default class VaultMindPlugin extends Plugin {
  private index: StoredIndex | null = null;
  private indexing = false;

  async onload(): Promise<void> {
    const saved: unknown = await this.loadData();
    if (
      isStoredIndex(saved) &&
      saved.modelId === MODEL_ID &&
      saved.modelRevision === MODEL_REVISION
    ) {
      this.index = saved;
    }

    this.addCommand({
      id: "search-notes",
      name: "Поиск по заметкам",
      callback: () => new SearchModal(this.app, () => this.index).open(),
    });
    this.addCommand({
      id: "index-notes",
      name: "Индексировать заметки",
      callback: () => void this.rebuildIndex(),
    });
    this.addRibbonIcon("search", "Поиск VaultMind", () => {
      new SearchModal(this.app, () => this.index).open();
    });
  }

  private async rebuildIndex(): Promise<void> {
    if (this.indexing) {
      new Notice("VaultMind уже индексирует заметки.");
      return;
    }
    this.indexing = true;
    const notice = new Notice(
      "VaultMind: индексирую заметки. При первом запуске скачается локальная модель.",
      0,
    );
    try {
      const nextIndex = await buildIndex(this.app, (done, total) => {
        notice.setMessage(`VaultMind: индексирую фрагменты ${done} из ${total}…`);
      });
      await this.saveData(nextIndex);
      this.index = nextIndex;
      const noteCount = new Set(nextIndex.chunks.map((chunk) => chunk.path)).size;
      new Notice(
        `VaultMind: готово — ${russianCount(noteCount, "заметка", "заметки", "заметок")}, ${russianCount(nextIndex.chunks.length, "фрагмент", "фрагмента", "фрагментов")}.`,
      );
    } catch (error) {
      console.error("VaultMind index failed", error);
      new Notice(`VaultMind: не удалось создать индекс: ${errorMessage(error)}`, 8000);
    } finally {
      notice.hide();
      this.indexing = false;
    }
  }
}

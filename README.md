<div align="center">

# VaultMind

**Local semantic search for Obsidian notes**

[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![ChromaDB](https://img.shields.io/badge/vector%20store-ChromaDB-6B4EFF)](https://www.trychroma.com/)
[![Prototype](https://img.shields.io/badge/status-prototype-orange)](#project-status)

[English](#english) · [Русский](#русский)

</div>

VaultMind turns Markdown notes into heading-aware chunks, stores them in a local
ChromaDB index, and finds relevant passages with a natural-language query.

> **Current scope:** VaultMind returns matching note fragments. It does not yet
> generate an answer with a chat model.

## English

### What it does

- Scans Markdown files in an Obsidian vault and skips `.obsidian` settings.
- Splits notes by headings and keeps the full heading path for context.
- Extracts Obsidian `[[wikilinks]]` and link aliases.
- Builds or refreshes a persistent ChromaDB index.
- Searches the index and shows matching fragments with their note and section.

### Quick start

Requirements: Python 3.9+ and [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

### Use it

Set `--vault` to the folder containing your own Markdown notes. In PowerShell,
replace `MyVault` with your vault folder name:

```bash
# macOS or Linux
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

```powershell
# Windows PowerShell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

```bash
uv run vaultmind search "How do I take a screenshot on a Mac?"
```

`scan` previews the parsed notes and chunks. `index` stores the chunks locally.
Chunks target about 1,500 characters each.
`search` returns the closest matching passages; a lower distance means a closer
match. Use `--db` with `index` and `search` to select a different database path.

The default database location is chosen for the current operating system:

- macOS: `~/Library/Application Support/VaultMind/chroma`
- Windows: `%LOCALAPPDATA%/VaultMind/chroma`
- Linux: `$XDG_DATA_HOME/vaultmind/chroma` or `~/.local/share/vaultmind/chroma`

The first indexing run may download ChromaDB's embedding model. VaultMind keeps
the index on your machine; this project does not send note text to a hosted chat
model.

ChromaDB's default `all-MiniLM-L6-v2` model is tagged for English in its
[model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).
A small Russian-language smoke check retrieved the expected passage, but Russian
search quality still needs broader evaluation.

Keep your vault and generated database outside this repository. Do not commit
your personal Markdown notes or ChromaDB files.

### Project status

VaultMind is an early learning project. Search quality, Markdown edge cases, and
cross-platform behavior still need more real-world feedback. Bug reports and
small, focused pull requests are welcome.

### License

VaultMind is licensed under the MIT License. See [LICENSE](LICENSE).

## Русский

VaultMind превращает Markdown-заметки в смысловые фрагменты с контекстом
заголовков, сохраняет их в локальный индекс ChromaDB и ищет подходящие части
по вопросу на обычном языке.

> **Что уже работает:** VaultMind показывает найденные фрагменты заметок. Он
> пока не составляет ответ с помощью чат-модели.

### Возможности

- Сканирует Markdown-файлы в хранилище Obsidian и пропускает настройки `.obsidian`.
- Делит заметки по заголовкам и сохраняет всю цепочку заголовков.
- Извлекает ссылки Obsidian `[[wikilinks]]` и их псевдонимы.
- Создаёт или обновляет постоянный индекс ChromaDB.
- Ищет фрагменты и показывает заметку и раздел, из которых они взяты.

### Быстрый старт

Нужны Python 3.9+ и [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

### Использование

В `--vault` укажи путь к папке со своими Markdown-заметками. В PowerShell
замени `MyVault` на название папки своего хранилища:

```bash
# macOS или Linux
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

```powershell
# Windows PowerShell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

```bash
uv run vaultmind search "Как сделать скриншот на маке?"
```

`scan` показывает, как разобрались заметки и чанки. `index` сохраняет их локально.
`search` выводит ближайшие фрагменты; чем меньше расстояние, тем ближе результат.
Для другой папки базы укажи `--db` в командах `index` и `search`.
Целевой размер чанка — около 1 500 символов.

Путь к базе по умолчанию выбирается под текущую систему:

- macOS: `~/Library/Application Support/VaultMind/chroma`
- Windows: `%LOCALAPPDATA%/VaultMind/chroma`
- Linux: `$XDG_DATA_HOME/vaultmind/chroma` или `~/.local/share/vaultmind/chroma`

При первой индексации ChromaDB может скачать модель эмбеддингов. Индекс
хранится на твоём компьютере; проект не отправляет текст заметок в облачную
чат-модель.

Модель ChromaDB по умолчанию `all-MiniLM-L6-v2` помечена как англоязычная в её
[карточке модели](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).
Небольшая проверка на русском нашла ожидаемый фрагмент, но качество поиска по
русским заметкам ещё нужно проверить на большем числе примеров.

Держи хранилище заметок и созданную базу вне папки репозитория. Не добавляй в
коммит личные Markdown-заметки или файлы ChromaDB.

### Статус проекта

VaultMind — ранний учебный проект. Качество поиска, обработка редких случаев
Markdown и работа на разных системах ещё требуют проверки. Буду рад сообщениям
об ошибках и небольшим понятным pull request’ам.

### Лицензия

VaultMind распространяется по лицензии MIT. Полный текст смотри в файле
[LICENSE](LICENSE). Она разрешает использовать, изменять и распространять
проект при сохранении уведомления об авторстве и текста лицензии.

---

**Copyright / Авторские права:** © 2026 wersennyy.

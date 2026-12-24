<div align="center">

# VaultMind Local Search

**Find the thought. Keep it local.**

**Ваши заметки. Поиск по смыслу.**

[Obsidian Community](https://community.obsidian.md/plugins/vaultmind-local-search) · [Full guide / Полное руководство](docs/GUIDE.md) · [English](#english) · [Русский](#русский)

</div>

![VaultMind: a question finds a relevant passage in your notes / Поиск подходящего фрагмента по вопросу. Illustration / Иллюстрация.](docs/assets/vaultmind-overview.svg)

<div align="center">

**On your device · Russian & English · Open source**

**На устройстве · Русский и английский · Открытый код**

[Install from the catalog / Установить из каталога](https://community.obsidian.md/plugins/vaultmind-local-search)

</div>

---

## English

Find relevant passages in your Markdown notes using a question or phrase in
Russian or English. VaultMind searches by meaning and shows excerpts with links
to the original notes. Results are retrieved from your vault; the plugin does
not generate answers with a chat model.

### Ready in a few steps

1. Open **Settings → Community plugins → Browse** in Obsidian.
2. Find **VaultMind Local Search**, select **Install**, then enable it.
3. Open the command palette (**Cmd+P** on macOS, **Ctrl+P** on Windows/Linux).
   Run **Индексировать заметки** under VaultMind and wait for it to finish.
4. Run **Поиск по заметкам** under VaultMind, enter your question, and select
   a result to open its note.

Run indexing again after changing notes. Automatic index updates are not yet
implemented. The current command names and search interface are in Russian.

Requires **Obsidian 1.8.0+**. The first indexing run needs internet access to
fetch a multilingual model from Hugging Face: its largest file is about
**118 MB**, plus supporting files. The model is cached for later use. The plugin
may also download its ONNX WebAssembly runtime from jsDelivr. Python and a
terminal are not required. Mobile behavior has not been verified.

### Your notes stay yours

Note text and search queries are processed on your device and are not sent to
an AI service. The index includes note excerpts and is saved inside your vault
at `.obsidian/plugins/vaultmind-local-search/data.json`. It may be included in
backups or sync if they include `.obsidian`. Model and runtime downloads make
network requests to the providers above without sending note text or queries.

**[Read the full guide](docs/GUIDE.md#english)** for manual installation, model
details, upgrading from 0.2.0, and the optional Python CLI.
[Report an issue or suggest an improvement](https://github.com/wersennyy/vaultmind/issues).

## Русский

Находите подходящие фрагменты Markdown-заметок по вопросу или фразе на русском
или английском. VaultMind ищет по смыслу и показывает выдержки со ссылками на
исходные заметки. Результаты берутся из вашего хранилища; плагин не генерирует
ответы чат-моделью.

### Несколько шагов до первого результата

1. В Obsidian откройте **Настройки → Сторонние плагины → Обзор**.
2. Найдите **VaultMind Local Search**, нажмите **Установить** и включите плагин.
3. Откройте палитру команд (**Cmd+P** на macOS, **Ctrl+P** на Windows/Linux).
   Найдите команду **Индексировать заметки** плагина VaultMind и дождитесь
   завершения индексации.
4. Запустите команду **Поиск по заметкам** плагина VaultMind, введите вопрос
   и выберите результат, чтобы открыть заметку.

После изменения заметок запустите индексацию ещё раз. Автоматическое обновление
индекса пока не реализовано. Названия команд и интерфейс поиска — на русском.

Требуется **Obsidian 1.8.0+**. Для первой индексации нужен интернет: плагин
скачает мультиязычную модель с Hugging Face. Самый большой файл весит около
**118 МБ**, дополнительные файлы займут ещё немного места. Модель сохраняется
в кэше. Компонент ONNX WebAssembly может загружаться с jsDelivr. Python и
терминал не нужны. Работа на мобильных устройствах пока не проверялась.

### Ваши заметки остаются вашими

Текст заметок и поисковые запросы обрабатываются на устройстве и не передаются
в сервисы ИИ. Индекс содержит фрагменты заметок и хранится в файле
`.obsidian/plugins/vaultmind-local-search/data.json` внутри хранилища. Он может
попасть в резервную копию или синхронизацию, если они включают `.obsidian`.
Скачивание модели и компонентов создаёт сетевые запросы к указанным выше
сервисам, но не передаёт им текст заметок и поисковые вопросы.

**[Открыть полное руководство](docs/GUIDE.md#русский)**: ручная установка,
подробности о модели, переход с версии 0.2.0 и отдельный Python CLI.
[Сообщить об ошибке или предложить улучшение](https://github.com/wersennyy/vaultmind/issues).

---

**License / Лицензия:** [MIT](LICENSE). The multilingual MiniLM model uses
Apache-2.0 / Модель MiniLM распространяется по Apache-2.0 —
[model card / карточка модели](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).

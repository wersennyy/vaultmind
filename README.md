![VaultMind Local Search — semantic search for Obsidian notes](docs/assets/vaultmind-graphite-lime.svg)

<p align="center">
  <a href="#getting-started"><img src="docs/assets/vaultmind-guide.svg" width="32%" alt="Quick start / Начало работы"></a>
  <a href="docs/GUIDE.md#privacy-and-security"><img src="docs/assets/vaultmind-local.svg" width="32%" alt="Local search / Локальный поиск"></a>
  <a href="docs/GUIDE.md#how-it-works"><img src="docs/assets/vaultmind-languages.svg" width="32%" alt="Multilingual search / Мультиязычный поиск"></a>
</p>

## English

Find passages in your notes by meaning, using a question in Russian or English.
Search combines semantic similarity with keywords and opens the matching section
in the original note. It runs on your device.
VaultMind retrieves existing text; it does not generate chat answers.

### Getting started

1. Open **Settings → Community plugins → Browse** in Obsidian.
2. Find **VaultMind Local Search**, select **Install**, then enable it.
3. Open the command palette (**Cmd+P** on macOS, **Ctrl+P** on Windows/Linux).
   Run **Update index** (or **Обновить индекс**) under VaultMind and wait for it to finish.
4. Run **Search notes** (or **Поиск по заметкам**) under VaultMind, enter your question, and select
   a result to open its note.

In **Settings → VaultMind Local Search**, choose English or Russian, exclude
folders, and optionally enable updates after note changes. Automatic updates are
off by default. Repeated indexing reuses unchanged passages. Use arrow keys to
select a result and Enter to open it. Indexing shows its current stage and can
be cancelled; an active download or inference batch may finish before it stops.

Requires **Obsidian 1.8.0+**. The first indexing run needs internet access to
fetch a multilingual model from Hugging Face: its largest file is about
**118 MB**, plus supporting files. The model is cached for later use. The plugin
may also download its ONNX WebAssembly runtime from jsDelivr. Python and a
terminal are not required. Mobile behavior has not been verified.

### Privacy

Note text and search queries are processed on your device and are not sent to
an AI service. The index includes note excerpts and is saved inside your vault
at `.obsidian/plugins/vaultmind-local-search/data.json`. It may be included in
backups or sync if they include `.obsidian`. Deleted notes are removed from the
active index when the plugin receives their deletion event. Edited text can remain
until an update. Run **Clear index** (or **Очистить индекс**) under VaultMind
to remove the saved index; this keeps your notes and model cache.
Model and runtime downloads make
network requests to the providers above without sending note text or queries.

**[Read the full guide](docs/GUIDE.md#english)** for manual installation, model
details, upgrading from 0.2.0, and the optional Python CLI.
[Report an issue or suggest an improvement](https://github.com/wersennyy/vaultmind/issues).

## Русский

Находите фрагменты заметок по смыслу, задавая вопросы на русском или английском.
Поиск сочетает смысловую близость и ключевые слова, показывает фрагменты
и открывает нужный раздел заметки. Обработка выполняется на устройстве.
VaultMind находит существующий текст, но не генерирует ответы чат-моделью.

### Начало работы

1. В Obsidian откройте **Настройки → Сторонние плагины → Обзор**.
2. Найдите **VaultMind Local Search**, нажмите **Установить** и включите плагин.
3. Откройте палитру команд (**Cmd+P** на macOS, **Ctrl+P** на Windows/Linux).
   Найдите команду **Обновить индекс** плагина VaultMind и дождитесь
   завершения индексации.
4. Запустите команду **Поиск по заметкам** плагина VaultMind, введите вопрос
   и выберите результат, чтобы открыть заметку.

В **Настройки → VaultMind Local Search** можно выбрать русский или английский
язык, исключить папки и включить обновление после изменения заметок. Изначально
автообновление выключено. Повторная индексация использует готовые векторы
неизменённых фрагментов. Стрелки выбирают результат, Enter открывает его.
Индексация показывает текущий этап и поддерживает отмену; текущая загрузка
или обработка пакета фрагментов может завершиться до остановки.

Требуется **Obsidian 1.8.0+**. Для первой индексации нужен интернет: плагин
скачает мультиязычную модель с Hugging Face. Самый большой файл весит около
**118 МБ**, дополнительные файлы займут ещё немного места. Модель сохраняется
в кэше. Компонент ONNX WebAssembly может загружаться с jsDelivr. Python и
терминал не нужны. Работа на мобильных устройствах пока не проверялась.

### Приватность

Текст заметок и поисковые запросы обрабатываются на устройстве и не передаются
в сервисы ИИ. Индекс содержит фрагменты заметок и хранится в файле
`.obsidian/plugins/vaultmind-local-search/data.json` внутри хранилища. Он может
попасть в резервную копию или синхронизацию, если они включают `.obsidian`.
Удалённые заметки убираются из активного индекса при получении плагином события
удаления. Изменённый текст может оставаться до обновления индекса.
Команда **Очистить индекс** плагина VaultMind удаляет сохранённый индекс,
не затрагивая заметки и кэш модели. Скачивание модели и компонентов создаёт сетевые запросы к указанным выше
сервисам, но не передаёт им текст заметок и поисковые вопросы.

**[Открыть полное руководство](docs/GUIDE.md#русский)**: ручная установка,
подробности о модели, переход с версии 0.2.0 и отдельный Python CLI.
[Сообщить об ошибке или предложить улучшение](https://github.com/wersennyy/vaultmind/issues).

---

**License / Лицензия:** [MIT](LICENSE). The multilingual MiniLM model uses
Apache-2.0 / Модель MiniLM распространяется по Apache-2.0 —
[model card / карточка модели](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).

![End of page / Конец страницы](docs/assets/vaultmind-footer.svg)

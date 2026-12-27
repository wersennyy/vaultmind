# VaultMind Local Search

**Full guide · Полное руководство**

[Back to overview / На главную](../README.md)

Full documentation for the Obsidian plugin and the optional Python CLI.
Полная документация плагина Obsidian и отдельного Python CLI.

[Security review / Отчёт о проверке](REVIEW.md) · [Security policy / Безопасность](../SECURITY.md)

| English | Русский |
| --- | --- |
| [How it works](#how-it-works) | [Как он работает](#как-он-работает) |
| [Plugin installation and migration](#obsidian-plugin) | [Установка и обновление плагина](#плагин-obsidian) |
| [Updating and restoring a previous version](UPGRADING.md#english) | [Обновление и возврат к предыдущей версии](UPGRADING.md#русский) |
| [Python CLI](#python-cli) | [Python CLI на русском](#python-cli-1) |
| [Privacy and security](#privacy-and-security) | [Приватность и безопасность](#приватность-и-безопасность) |
| [Project status](#project-status) | [Статус](#статус) |

---

VaultMind помогает найти нужный фрагмент заметки по обычному вопросу. Напиши,
например, «как поменять горячие клавиши» — поиск подберёт похожие по смыслу
заметки, даже если в них использованы другие слова.

> VaultMind показывает найденные фрагменты и ссылки на заметки. Он пока не
> генерирует ответы чат-моделью.

## English

For the privacy model and responsible reporting, see [Security](../SECURITY.md).
The plugin's **Clear index** command removes its saved index without deleting
notes or the model cache. Older excerpts can remain in backups and synced copies.
The Python scanner skips hidden folders, dependency folders, and symbolic links.


VaultMind is an Obsidian plugin and a Python command-line tool for semantic
search across Markdown notes. It returns matching passages; it does not generate
answers with a chat model.

### How it works

1. Reads Markdown files in the selected Obsidian vault.
2. Splits note text into small passages and keeps each passage's heading path.
3. Creates local vector embeddings with a multilingual MiniLM model.
4. Compares a search query with those vectors and shows the closest passages.

The Obsidian plugin uses a quantized ONNX model in the app's WebView. The Python
CLI uses Sentence Transformers and a local SQLite index. Both run inference on
the device.

### Obsidian plugin

**Requirements:** Obsidian desktop 1.8 or newer; internet access for the first
indexing run; about 120 MB or more free space for the model and its supporting
files. No Python, Node.js, or terminal is needed for normal use.

VaultMind Local Search is listed in the [Obsidian Community Plugins directory](https://community.obsidian.md/plugins/vaultmind-local-search).
In Obsidian, open **Settings → Community plugins → Browse**, search for
`VaultMind Local Search`, and select **Install**. This works on macOS, Windows,
and Linux without a separate installer or terminal. You can also install the
release files manually:

1. Open the [latest GitHub release](https://github.com/wersennyy/vaultmind/releases/latest).
   Download `main.js`, `manifest.json`, and `styles.css` from **Assets**, all from
   the same release. The source-code ZIP is not required.
2. In your vault, create the plugin folder shown below. The `.obsidian` folder
   is hidden by default.
3. Copy the downloaded `manifest.json`, `main.js`, and `styles.css` into
   that `vaultmind-local-search` folder.
4. Restart Obsidian. In **Settings → Community plugins**, turn off Restricted
   Mode if prompted, then enable VaultMind Local Search under Installed plugins.
5. Press **Cmd+P** on macOS or **Ctrl+P** on Windows/Linux, type `VaultMind` and
   select **Search notes**. You can also use the VaultMind magnifying glass in the ribbon.
6. Choose **Review folders and size**. To exclude folders, cancel and apply your
   exclusions in **Settings → VaultMind Local Search** before reopening the preview.
7. Select **Start indexing**. Once VaultMind saves a nonempty index, search opens.
   Enter a question and select a result to open the note.


| System | Plugin folder inside your vault | Show hidden files |
| --- | --- | --- |
| macOS | `.obsidian/plugins/vaultmind-local-search/` | Finder: `Cmd+Shift+.` |
| Windows | `.obsidian/plugins/vaultmind-local-search/` | File Explorer: **View → Show → Hidden items** |
| Linux | `.obsidian/plugins/vaultmind-local-search/` | Most file managers: `Ctrl+H` |

**Already installed?** Follow the [update and rollback guide](UPGRADING.md#english).
Version 0.2.0 uses the old `vaultmind` ID and needs a folder migration; 0.2.1 and
later update in `vaultmind-local-search/`. Keep `data.json` to retain the saved
index and any preferences. Toggling the plugin alone does not download an update.

On the first indexing run, VaultMind automatically downloads the quantized
model from Hugging Face. The largest model file is about 118 MB; tokenizer and
configuration files add a little more. The ONNX WebAssembly runtime may also be
loaded from jsDelivr. The model is cached for later use. The plugin selects the
standard WASM runtime and uses one inference thread. The model can remain in
memory while the plugin is enabled; it is not continuously running.

#### Search and index preferences

- **Language:** English, Russian, or automatic (follows Obsidian; falls back to
  English). On Obsidian versions before 1.8.7, choose the language explicitly.
- **Update after note changes:** off by default. After the first manual index,
  enabling it batches note changes after a two-second pause. Only changed notes
  are read during an event-driven update; exact unchanged passages reuse their
  vectors. On restart or manual update the plugin reconciles the whole vault.
- **Excluded folders:** relative vault paths, one per line, matching the actual
  folder spelling and case. Subfolders are excluded; similarly named sibling
  folders are not. Apply immediately removes their excerpts from the active
  index and saves the change. Update the index to add newly included notes.
- **Index status:** note/passage counts and the last successful update.
- **Clear index:** removes saved excerpts and vectors, keeping preferences,
  notes, and model caches. Backups and synced copies must be managed separately.

One word matches a whole word in the indexed title, heading or displayed passage,
ignoring case. For example, `асус` matches `АСУС` and skips `Пегасус`. For Latin
spelling use `ASUS`. Names such as `C++`, `Wi-Fi` and `v1.2.3` count as single terms.
VaultMind uses the visible link label for keyword matching. To distinguish real
headings called «Основное» or «Введение» from older generated labels, run **Update
index** once after upgrading if you use those headings.

For phrases, VaultMind considers both words and meaning. It treats Russian
`е` and `ё` as supporting evidence in longer words. If the first search is
empty, a small local vocabulary can suggest a different spelling or a related
phrase, such as `Wi-Fi` for `вайфаю`. VaultMind tries at most once more in the
selected scope. A passage must contain a suggested term and pass the similarity
check. Highlights reflect the words you typed. If a paraphrase still misses,
try a word from the note or add context.
Results show up to five distinct notes.
Use Up/Down to select results
and Enter to open the corresponding heading in the current note.

Manual indexing displays reading, model preparation and passage-processing
stages. Cancel or close its dialog to stop before the next batch; an active
download/inference request may finish first. Cancelled or failed builds keep
the previous index. No automatic retry loop is started after a failure.

Versions 0.3.0 and later read older valid compatible plugin indexes and migrate
them to a container with separate preferences and index data on the next save.
No note is modified. Rebuilding solely because of the upgrade is not required;
run **Update index** if the index is missing or needs to reflect changed notes.
The storage file is still `data.json`.

### Python CLI

Use the CLI if you prefer the terminal or want to inspect scan output. It
supports macOS, Windows, and Linux. It requires Python 3.11 or newer; `uv`
creates the project's environment and can install the declared Python version.

#### 1. Install `uv`

macOS and Linux (Terminal):

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows (PowerShell):

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

See the [official `uv` installation guide](https://docs.astral.sh/uv/getting-started/installation/)
for Homebrew, WinGet, and other options.

#### 2. Download the project and install its dependencies

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

#### 3. Scan and index your vault

Replace `MyVault` with the folder containing your Obsidian notes.

macOS and Linux:

```bash
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

Windows PowerShell:

```powershell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

`scan` previews the notes and passages. `index` downloads the Python model on
first use and saves a local SQLite index. The Python dependencies include
PyTorch, so this setup needs more disk space and takes longer than the Obsidian
plugin setup.

#### 4. Search the index

```bash
uv run vaultmind search "How do I change keyboard shortcuts?"
```

Use `--limit 10` to show more passages, or `--db PATH` with `index` and `search`
to choose a different SQLite file or database directory. The default database
location is:

- macOS: `~/Library/Application Support/VaultMind/index.sqlite3`
- Windows: `%LOCALAPPDATA%/VaultMind/index.sqlite3`
- Linux: `$XDG_DATA_HOME/vaultmind/index.sqlite3` or `~/.local/share/vaultmind/index.sqlite3`

Version 0.2.0 stores the CLI index in SQLite instead of ChromaDB. Existing
ChromaDB files are left untouched and are not read by this version. Run `index`
once to create the new SQLite database.

### Privacy and security

- Note text and search queries are processed locally. VaultMind does not send
  them to a hosted AI or inference API.
- The Python CLI disables Hugging Face library telemetry and implicit account
  tokens for public model downloads. The local SQLite database has no network
  service or telemetry.
- Internet access is used to install packages and download public model files.
  The Obsidian plugin may fetch its ONNX WebAssembly runtime from jsDelivr.
  Those services receive file-download requests, not note text or search
  queries.
- The Obsidian plugin stores passage text and embeddings in
  `.obsidian/plugins/vaultmind-local-search/data.json` in the vault. Treat that
  file like local note data, especially if your backup or sync setup includes
  `.obsidian`.
- Keep your vault, model caches, and generated indexes outside this Git
  repository. Do not commit personal notes, tokens, or database files.

### Project status

VaultMind is an early prototype. Python unit tests, plugin unit tests, type
checking, and production builds are included. The plugin still needs a live
Obsidian smoke test on macOS, Windows, and Linux. Mobile behavior has not been
verified. Search quality and unusual Markdown cases need more feedback.

### License

The project is licensed under MIT. The multilingual MiniLM model is distributed
under Apache-2.0; see its [model card](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).

## Русский

Правила хранения данных и приватного обращения: [Безопасность](../SECURITY.md).
Команда плагина **Очистить индекс** удаляет сохранённый индекс, но не заметки и
кэш модели. Старые фрагменты могут оставаться в резервных и синхронизированных
копиях. Python-сканер пропускает скрытые и служебные папки и символьные ссылки.


### Зачем этот проект

VaultMind помогает искать в большом хранилище Obsidian не только по точным
словам. Например, на вопрос «как поменять горячие клавиши» он может найти
заметку, где написано «изменение сочетаний клавиш».

### Как он работает

1. Читает Markdown-файлы выбранного хранилища Obsidian.
2. Делит текст на небольшие фрагменты и сохраняет путь заголовков каждого.
3. Создаёт локальные векторные представления текста мультиязычной моделью
   MiniLM.
4. Сравнивает вектор вопроса с векторами заметок и показывает ближайшие
   фрагменты.

Плагин Obsidian запускает квантованную ONNX-модель внутри приложения. Python CLI
использует Sentence Transformers и локальную базу SQLite. В обоих вариантах
поиск выполняется на устройстве. VaultMind показывает фрагменты и ссылки на
заметки, но пока не составляет ответ чат-моделью.

### Плагин Obsidian

**Что понадобится:** настольная версия Obsidian 1.8 или новее, интернет для
первой индексации и примерно 120 МБ свободного места для модели и файлов рядом
с ней. Для обычного использования не нужны Python, Node.js и терминал.

VaultMind Local Search уже опубликован в [каталоге сторонних плагинов Obsidian](https://community.obsidian.md/plugins/vaultmind-local-search).
В приложении открой **Настройки → Сторонние плагины → Обзор**, найди
`VaultMind Local Search` и нажми **Установить**. Плагин можно поставить так на
macOS, Windows и Linux — отдельный установщик и терминал не нужны. При желании
можно установить файлы релиза вручную:

1. Открой [последний релиз GitHub](https://github.com/wersennyy/vaultmind/releases/latest).
   В разделе **Assets** скачай `main.js`, `manifest.json` и `styles.css` из одного
   релиза. Архив исходного кода для установки не нужен.
2. Внутри своего хранилища создай папку плагина из таблицы ниже. Папка
   `.obsidian` скрытая.
3. Скопируй в папку `vaultmind-local-search` скачанные файлы
   `manifest.json`, `main.js` и `styles.css`.
4. Перезапусти Obsidian. В **Настройки → Сторонние плагины** отключи
   ограниченный режим, если Obsidian попросит, затем включи VaultMind Local
   Search в списке установленных плагинов.
5. Нажми **⌘P** на Mac или **Ctrl+P** на Windows/Linux, введи `VaultMind` и выбери
   **Поиск по заметкам**. Ещё можно нажать на лупу VaultMind на боковой панели.
6. Нажми **Проверить папки и объём**. Чтобы исключить папки, отмени запуск, примени
   исключения в **Настройки → VaultMind Local Search** и снова открой предпросмотр.
7. Нажми **Начать индексацию**. Когда VaultMind сохранит индекс с фрагментами
   заметок, откроется поиск. Введи вопрос и выбери результат, чтобы открыть заметку.


| Система | Папка плагина внутри хранилища | Как показать скрытые файлы |
| --- | --- | --- |
| macOS | `.obsidian/plugins/vaultmind-local-search/` | Finder: `Cmd+Shift+.` |
| Windows | `.obsidian/plugins/vaultmind-local-search/` | Проводник: **Вид → Показать → Скрытые элементы** |
| Linux | `.obsidian/plugins/vaultmind-local-search/` | В большинстве файловых менеджеров: `Ctrl+H` |

**Плагин уже установлен?** Открой [инструкцию обновления и отката](UPGRADING.md#русский).
Версия 0.2.0 использует старый ID `vaultmind` и требует переноса папки; версии
0.2.1 и новее обновляются в `vaultmind-local-search/`. Сохрани `data.json`, чтобы
перенести индекс и имеющиеся настройки. Простое выключение и включение плагина
не скачивает обновление.

При первой индексации автоматически скачивается квантованная модель с Hugging
Face. Самый большой файл весит около 118 МБ; файлы токенизатора и настроек
добавят ещё немного. ONNX WebAssembly может загружаться с jsDelivr. Модель
кэшируется для следующих запусков. Плагин выбирает обычную WASM-среду и один
поток обработки. Модель может оставаться в памяти, пока плагин включён,
но вычисления постоянно не выполняются.

#### Поиск и настройки индекса

- **Язык:** русский, английский или автоматический выбор по языку Obsidian.
  Для других языков используется английский. В Obsidian до 1.8.7 выбери язык явно.
- **Обновлять после изменения заметок:** изначально выключено. После первой
  ручной индексации можно включить обновления с двухсекундной паузой. По событиям
  читаются только изменённые заметки; неизменённые фрагменты используют готовые
  векторы. При перезапуске и ручном обновлении проверяется всё хранилище.
- **Исключённые папки:** относительные пути, по одному на строку, с точным
  написанием и регистром. Подпапки тоже исключаются, похожие по названию соседние
  папки — нет. Применение сразу убирает фрагменты из активного индекса и сохраняет
  изменение. Для добавления вновь включённых заметок обнови индекс.
- **Состояние индекса:** количество заметок, фрагментов и дата обновления.
- **Очистить индекс:** удаляет сохранённые фрагменты и векторы. Настройки, заметки
  и кэш модели сохраняются. Резервные и синхронизированные копии не удаляются.

Одно слово ищется целиком в названии заметки, заголовке и тексте фрагмента
без учёта регистра. Запрос `асус` найдёт «АСУС» и пропустит «Пегасус». Для
латинского написания введи `ASUS`. Названия `C++`, `Wi-Fi` и `v1.2.3` считаются
отдельными словами. В ссылках поиск по словам учитывает видимую подпись.
Если в заметках есть заголовки «Основное» или «Введение», один раз запусти
**Обновить индекс** после перехода со старой версии, чтобы отличить их
от служебных подписей.

Для фраз VaultMind учитывает слова и смысл. В длинных словах «е» и «ё»
считаются дополнительным признаком совпадения. Если выдача пуста, плагин
может один раз уточнить запрос по небольшому локальному словарю. Например,
для «вайфаю» он добавит `Wi-Fi`. Повторный поиск работает в тех же папках
и с теми же тегами. Фрагмент должен содержать слово из подсказки и пройти
проверку сходства. Подсветка показывает слова исходного запроса.
Выдача содержит до пяти разных заметок.
Стрелки выбирают результат, Enter открывает соответствующий заголовок.

Ручная индексация показывает этап чтения, подготовки модели и обработки
фрагментов. Отмена или закрытие окна останавливает работу перед следующим
пакетом; текущая загрузка или обработка может завершиться позже. При отмене
или ошибке предыдущий индекс сохраняется. Циклических повторов после ошибки нет.

Версии 0.3.0 и новее читают старый корректный совместимый индекс и при следующем
сохранении переносят его в контейнер с отдельными настройками. Заметки не изменяются.
Перестраивать индекс только из-за обновления не требуется; запусти **Обновить
индекс**, если индекса нет или нужно учесть изменения заметок.
Данные по-прежнему находятся в `data.json`.

### Python CLI

CLI подойдёт тем, кому удобнее терминал или кто хочет смотреть результат
сканирования. Он работает на macOS, Windows и Linux. `uv` создаёт окружение
проекта и может установить нужную версию Python.

#### 1. Установи `uv`

macOS и Linux (Терминал):

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows (PowerShell):

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Другие способы установки — в [официальной инструкции `uv`](https://docs.astral.sh/uv/getting-started/installation/).

#### 2. Скачай проект и установи зависимости

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

#### 3. Просканируй и проиндексируй хранилище

Замени `MyVault` на название папки своего хранилища Obsidian.

macOS и Linux:

```bash
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

Windows PowerShell:

```powershell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

`scan` показывает найденные заметки и фрагменты. `index` при первом запуске
скачивает Python-модель и сохраняет локальную базу SQLite. В зависимости CLI
входит PyTorch, поэтому ему нужно больше места и времени, чем плагину Obsidian.

#### 4. Найди нужные заметки

```bash
uv run vaultmind search "Как поменять горячие клавиши?"
```

Параметр `--limit 10` покажет больше фрагментов. Чтобы выбрать другую папку
базы, добавь `--db PATH` к `index` и `search`. Путь по умолчанию:

- macOS: `~/Library/Application Support/VaultMind/index.sqlite3`
- Windows: `%LOCALAPPDATA%/VaultMind/index.sqlite3`
- Linux: `$XDG_DATA_HOME/vaultmind/index.sqlite3` или `~/.local/share/vaultmind/index.sqlite3`

В версии 0.2.0 CLI перешёл с ChromaDB на SQLite. Старые файлы ChromaDB не
удаляются и не используются. Один раз запусти `index`, чтобы создать новую
SQLite-базу.

### Приватность и безопасность

- Текст заметок и вопросы обрабатываются локально. VaultMind не отправляет их
  во внешний AI-сервис или API обработки.
- Python CLI отключает телеметрию библиотек Hugging Face и не отправляет
  сохранённый токен при скачивании публичной модели. Локальная база SQLite не
  запускает сетевой сервис и не имеет телеметрии.
- Интернет нужен для установки пакетов и скачивания публичных файлов модели.
  Плагин Obsidian может скачать ONNX WebAssembly с jsDelivr. Эти сервисы видят
  запросы на скачивание файлов, но не текст заметок и не поисковые вопросы.
- Плагин сохраняет текст фрагментов и эмбеддинги в
  `.obsidian/plugins/vaultmind-local-search/data.json` внутри хранилища.
  Учитывай этот файл при настройке резервного копирования и синхронизации
  `.obsidian`.
- Не добавляй в Git личные заметки, токены, кэш модели и файлы базы.

### Статус

VaultMind — ранний прототип. Для Python есть unit-тесты; для плагина есть
unit-тесты, проверка типов и production-сборка. Плагин ещё нужно запустить в
самом Obsidian на macOS, Windows и Linux. Мобильная версия пока не проверена.
Качество поиска и обработка редких случаев Markdown требуют дальнейшей оценки.

### Лицензия

Проект распространяется по лицензии MIT. Мультиязычная модель MiniLM имеет
лицензию Apache-2.0; см. [карточку модели](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).


### Repairing saved exclusions / Восстановление исключений

Starting with plugin 0.3.1, invalid saved folder exclusions pause indexing and
hide saved results. Review **Settings → VaultMind Local Search → Excluded folders**
and select **Apply** before creating another index. Automatic updates are disabled
when this recovery is needed. Note files are unchanged. On Obsidian 1.8.0–1.8.6,
automatic interface language detection falls back to English; select Russian
explicitly in the plugin settings if needed.

Начиная с 0.3.1, повреждённые исключения папок приостанавливают индексацию
и показ сохранённых результатов. Проверьте **Настройки → VaultMind Local Search →
Исключённые папки** и нажмите **Применить** перед индексацией. При таком
восстановлении автообновление отключается. Файлы заметок не изменяются.
В Obsidian 1.8.0–1.8.6 автоматический выбор языка использует английский;
при необходимости выберите русский в настройках плагина.


## Platform validation / Проверка платформ

For the distinction between automated desktop checks and real mobile support,
see [platform evidence and limitations](PLATFORMS.md). Automated Node/VM tests do
not certify Obsidian WebViews or phone memory/performance. Mobile remains
unverified; `isDesktopOnly: false` is not a test result.

Результаты проверок Windows, Linux и macOS и ограничения мобильных устройств
описаны в [отчёте о платформах](PLATFORMS.md). Тесты Node/VM не подтверждают
работу WebView Obsidian, достаточность памяти и скорость на телефоне. Мобильная
совместимость пока не подтверждена.


## 0.4.0: indexing preview and search cards / Предпросмотр и поиск

Manual **Update index** now opens a scope preview. It lists eligible Markdown
files, their known source size, excluded-folder note count and configured folder
exclusions. Other rejected paths are counted separately. Unknown file sizes are
shown explicitly; source size is not a RAM or saved-index estimate. A warning
appears at 1,000 files or 20 MiB of known source data. Review the scope and select
**Start indexing**, or **Cancel**. No note contents are read and no model is
loaded by the preview. If metadata, note-change events or exclusions change
before confirmation, the preview refreshes and requires another confirmation.
An empty scope clearly warns that starting replaces the saved index with an
empty one. Existing opt-in automatic updates continue without a manual preview.

Search cards show the note path and a **Keywords + meaning** or **By meaning**
label. The former means that exact query words occur in the selected passage,
title or heading; the latter means there is no such keyword evidence. These are
ranking signals, not confidence percentages or guarantees of relevance. Exact
visible words are highlighted without rendering note HTML or loading note links
and images. Longer excerpts are centered around the first exact match when
possible. Queries are limited to 1,000 UTF-16 code units before model inference.
Existing valid schema-1 indexes are retained; reindexing solely for this UI
change is unnecessary. The minimum Obsidian version remains 1.8.0.

В **0.4.0** команда **Обновить индекс** сначала показывает объём: число
подходящих Markdown-файлов, известный размер исходных заметок, количество
исключённых заметок и список исключённых папок. Неизвестные размеры указаны
отдельно. Это размер исходных файлов, а не оценка памяти или готового индекса.
Предупреждение появляется от 1000 файлов или 20 МиБ. Выберите **Начать
индексацию** или **Отмена**. Сам предпросмотр не читает содержимое заметок и не
загружает модель. При изменении файлов или исключений данные обновятся и
потребуют повторного подтверждения. Для пустого объёма показано предупреждение
об очистке прежних фрагментов. Ранее включённые автообновления работают как прежде.

Карточки поиска показывают путь, метку **Слова + смысл** или **По смыслу**,
подсветку точных слов и контекст вокруг совпадения. Метки объясняют ранжирование,
а не вероятность правильного ответа. HTML, ссылки и изображения заметок не
исполняются и не загружаются. Запрос ограничен 1000 единицами UTF-16 до запуска
модели. Старый корректный индекс сохраняется.


## 0.5.0: folder and tag filters / Фильтры папки и тега

Open Search notes and choose **Folder** or **Tag**. The standard Obsidian picker
lets you type to narrow a long list; at most 50 suggestions are displayed at once.
One folder and one tag can be combined. Folder matching includes subfolders;
**Vault root** selects only notes outside folders. Tags are case-insensitive and
include descendants (`#project` also matches `#project/notes`). Inline and YAML
`tags` are read from Obsidian's metadata cache for eligible indexed notes only.
Unknown metadata is disclosed and never treated as a tag match.

Filters apply before ranking. **Reset** clears only the scope, not the query.
Changing filters does not run the model: select **Search** again. If notes,
metadata or exclusions change, stale cards are cleared and another search is
required. Filters are local to the search window and are not saved. They do not
exclude notes from the index: use Excluded folders in settings for that purpose.
Existing valid indexes work without a schema migration or a forced reindex.

В окне **Поиск по заметкам** выберите **Папка** или **Тег**. Откроется обычный
поиск вариантов Obsidian: начните вводить название; одновременно отображается
не более 50 подсказок. Можно совместить одну папку и один тег. Папка включает
подпапки; **Корень хранилища** — только заметки без папки. Вложенные теги и
разный регистр поддерживаются. Inline-теги и YAML-свойство `tags` берутся из
кэша Obsidian только для допустимых заметок в индексе. Недоступные метаданные
помечаются; при выбранном теге они не считаются совпадением.

**Сбросить** очищает фильтры, сохраняя запрос. После смены области нажмите
**Найти**. При изменении метаданных или исключений прежние результаты сбрасываются.
История фильтров не сохраняется. Фильтры ограничивают поиск, а не индексацию;
для приватных папок используйте исключения в настройках. Старый корректный индекс
сохраняется, переиндексация только ради фильтров не требуется.

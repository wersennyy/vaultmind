# VaultMind Local Search for Obsidian

VaultMind Local Search adds semantic search to Obsidian. Type a question in
Russian or English, then open a matching note from the results.

## Install

Install VaultMind Local Search from **Settings → Community plugins → Browse**:
search for the plugin name, select **Install**, then enable it. Manual
installation steps are in the [full guide](../docs/GUIDE.md#obsidian-plugin).
For an existing installation, use the [update and rollback guide](../docs/UPGRADING.md#english),
including the data-preserving move from the old 0.2.0 plugin ID.

## Use

1. Enable VaultMind Local Search in **Settings → Community plugins**.
2. Press Cmd+P on Mac or Ctrl+P on Windows/Linux, type `VaultMind` and choose **Search notes**.
3. Choose **Review folders and size**, then **Start indexing**. Enter a query when search opens.
4. Run the indexing command again after changing notes.

The first indexing run downloads a quantized multilingual model. Its largest
file is about 118 MB; tokenizer and configuration files add a little more. The
ONNX WebAssembly runtime may also load from jsDelivr. No Python, `uv`, or manual
model setup is required for end users.

Note text and search queries are embedded on the device and are not sent to an
inference server. The local index, including passage text and embeddings, is
saved to `.obsidian/plugins/vaultmind-local-search/data.json` in the vault.
Treat it as note data if your backup or sync setup includes `.obsidian`.

## Build and verify

Requirements: Node.js 22.13 or newer and pnpm 11.25.0.

```bash
# From the repository root / Из корня репозитория
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The build writes `main.js` and `styles.css` next to the repository's root
`manifest.json`, the layout required for Obsidian plugin releases. Unit tests
do not download the model. The plugin still needs a live Obsidian smoke test on
macOS, Windows, and Linux; mobile behavior has not been verified.

## Русский

VaultMind Local Search добавляет в Obsidian поиск заметок по смыслу. Введи
вопрос на русском или английском и открой подходящую заметку из результатов.

Установи VaultMind Local Search через **Настройки → Сторонние плагины →
Обзор**: найди плагин, нажми **Установить**, затем включи его. Инструкция для
ручной установки есть в [полном руководстве](../docs/GUIDE.md#плагин-obsidian).
Если плагин уже установлен, используй [инструкцию обновления и отката](../docs/UPGRADING.md#русский),
включая переход со старого ID версии 0.2.0 с сохранением данных.

1. Включи VaultMind Local Search в **Настройки → Сторонние плагины**.
2. Нажми ⌘P на Mac или Ctrl+P на Windows/Linux, введи `VaultMind` и выбери **Поиск по заметкам**.
3. Нажми **Проверить папки и объём**, затем **Начать индексацию**. Когда откроется поиск, введи запрос.
4. Повторно запусти индексацию после изменений в заметках.

При первой индексации автоматически скачивается квантованная мультиязычная
модель. Её самый большой файл весит около 118 МБ; файлы токенизатора и настроек
добавят ещё немного. ONNX WebAssembly может загрузиться с jsDelivr. Пользователю
не нужны Python, `uv` или ручная настройка модели.

Текст заметок и запросы обрабатываются на устройстве и не отправляются на
сервер обработки. Локальный индекс, включая текст фрагментов и эмбеддинги,
сохраняется в `.obsidian/plugins/vaultmind-local-search/data.json` внутри
хранилища. Учитывай этот файл, если синхронизируешь или резервируешь каталог
`.obsidian`.

## Сборка и проверка

Нужны Node.js 22.13 или новее и pnpm 11.25.0.

```bash
# From the repository root / Из корня репозитория
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Сборка создаёт `main.js` и `styles.css` в корне репозитория рядом с
`manifest.json` — так Obsidian ожидает файлы при выпуске плагина. Unit-тесты не
скачивают модель. Плагин ещё нужно проверить в самом Obsidian на macOS, Windows
и Linux; мобильная версия пока не проверена.

# VaultMind plugin for Obsidian

VaultMind adds semantic search to Obsidian. Type a question in Russian or
English, then open a matching note from the results.

## Use

1. Enable VaultMind in **Settings → Community plugins**.
2. Run **VaultMind: Индексировать заметки** from the command palette once.
3. Run **VaultMind: Поиск по заметкам** and enter a natural-language query.
4. Run the indexing command again after changing notes.

The first indexing run downloads a quantized multilingual model. Its largest
file is about 118 MB; tokenizer and configuration files add a little more. The
ONNX WebAssembly runtime may also load from jsDelivr. No Python, `uv`, or manual
model setup is required for end users.

Note text and search queries are embedded on the device and are not sent to an
inference server. The local index, including passage text and embeddings, is
saved to `.obsidian/plugins/vaultmind/data.json` in the vault. Treat it as note
data if your backup or sync setup includes `.obsidian`.

## Build and verify

Requirements: Node.js 24 and pnpm.

```bash
cd obsidian-plugin
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

The build writes `main.js` and `styles.css` next to the repository's root
`manifest.json`, the layout required for Obsidian plugin releases. Unit tests
do not download the model. The plugin still needs a live Obsidian smoke test on
macOS, Windows, and Linux; mobile behavior has not been verified.

## Русский

VaultMind добавляет в Obsidian поиск заметок по смыслу. Введи вопрос на русском
или английском и открой подходящую заметку из результатов.

1. Включи VaultMind в **Настройки → Сторонние плагины**.
2. Один раз запусти **VaultMind: Индексировать заметки** через палитру команд.
3. Запусти **VaultMind: Поиск по заметкам** и введи запрос обычными словами.
4. Повторно запусти индексацию после изменений в заметках.

При первой индексации автоматически скачивается квантованная мультиязычная
модель. Её самый большой файл весит около 118 МБ; файлы токенизатора и настроек
добавят ещё немного. ONNX WebAssembly может загрузиться с jsDelivr. Пользователю
не нужны Python, `uv` или ручная настройка модели.

Текст заметок и запросы обрабатываются на устройстве и не отправляются на
сервер обработки. Локальный индекс, включая текст фрагментов и эмбеддинги,
сохраняется в `.obsidian/plugins/vaultmind/data.json` внутри хранилища. Учитывай
этот файл, если синхронизируешь или резервируешь каталог `.obsidian`.

## Сборка и проверка

Нужны Node.js 24 и pnpm.

```bash
cd obsidian-plugin
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

Сборка создаёт `main.js` и `styles.css` в корне репозитория рядом с
`manifest.json` — так Obsidian ожидает файлы при выпуске плагина. Unit-тесты не
скачивают модель. Плагин ещё нужно проверить в самом Obsidian на macOS, Windows
и Linux; мобильная версия пока не проверена.

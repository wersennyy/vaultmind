<div align="center">

# VaultMind Local Search

**Semantic search for Obsidian notes, running on your device**

[![Listed in Obsidian Community Plugins](https://img.shields.io/badge/Obsidian%20Community-listed-7C3AED)](https://community.obsidian.md/plugins/vaultmind-local-search)
[![Latest release](https://img.shields.io/github/v/release/wersennyy/vaultmind?label=release)](https://github.com/wersennyy/vaultmind/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f.svg)](LICENSE)

</div>

[English](#english) · [Русский](#русский)

## English

VaultMind Local Search finds relevant passages in Markdown notes by meaning.
Enter a question in Russian or English and open a matching note from the results.
The plugin shows excerpts and note links; it does not generate answers with a
chat model.

### Install and use

1. In Obsidian, open **Settings → Community plugins → Browse**.
2. Find **VaultMind Local Search**, select **Install**, then enable the plugin.
3. Open the command palette and run **VaultMind: Индексировать заметки**.
4. After indexing finishes, run **VaultMind: Поиск по заметкам** and enter a
   question.
5. Run indexing again after editing notes.

The first indexing run needs an internet connection and downloads a multilingual
model from Hugging Face. Its largest file is about 118 MB; supporting files add
a little more. The model is cached for later use. The plugin may also download
its ONNX WebAssembly runtime from jsDelivr. No Python or terminal is needed.

### Privacy

Note text and search queries are processed on your device and are not sent to a
hosted AI or inference service. The local index, including passage text and
embeddings, is stored in
`.obsidian/plugins/vaultmind-local-search/data.json` inside your vault. If your
vault sync includes `.obsidian`, that file may sync with it. File-download
requests for the model and runtime do not include note text or search queries.

### Compatibility and support

Requires Obsidian 1.8.0 or newer. The Community listing marks the plugin for
desktop and mobile; mobile behavior has not been tested. For help or bug
reports, open an [issue on GitHub](https://github.com/wersennyy/vaultmind/issues).

### License

VaultMind is licensed under MIT. The multilingual MiniLM model is licensed under
Apache-2.0; see its
[model card](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).

## Русский

VaultMind Local Search помогает находить подходящие фрагменты Markdown-заметок
по смыслу. Введите вопрос обычными словами на русском или английском и
откройте подходящую заметку из результатов. Плагин показывает выдержки и
ссылки на заметки, но не генерирует ответы чат-моделью.

### Установка и использование

1. В Obsidian откройте **Настройки → Сторонние плагины → Обзор**.
2. Найдите **VaultMind Local Search**, нажмите **Установить**, затем включите
   плагин.
3. Откройте палитру команд и запустите **VaultMind: Индексировать заметки**.
4. После индексации запустите **VaultMind: Поиск по заметкам** и введите
   вопрос.
5. После изменений в заметках запустите индексацию ещё раз.

Для первой индексации нужен интернет: плагин скачает мультиязычную модель с
Hugging Face. Самый большой файл весит около 118 МБ; остальные файлы добавят
немного. Модель кэшируется для следующих запусков. Плагину может понадобиться
скачать компонент ONNX WebAssembly с jsDelivr. Python и терминал для плагина не
нужны.

### Приватность

Текст заметок и поисковые запросы обрабатываются на устройстве и не
передаются во внешние сервисы облачной обработки с помощью ИИ. Локальный индекс,
включая фрагменты заметок и данные для поиска, хранится в
`.obsidian/plugins/vaultmind-local-search/data.json` внутри хранилища. Если
синхронизация хранилища включает `.obsidian`, этот файл может синхронизироваться
вместе с ним. Запросы на скачивание модели и среды выполнения не содержат текст
заметок или поисковые запросы.

### Совместимость и поддержка

Требуется Obsidian версии 1.8.0 или новее. В каталоге плагин отмечен как
доступный для компьютеров и мобильных устройств; работа на мобильных
устройствах пока не проверялась. Вопросы и сообщения об ошибках можно оставить
в [GitHub Issues](https://github.com/wersennyy/vaultmind/issues).

### Лицензия

VaultMind распространяется по лицензии MIT. Мультиязычная модель MiniLM
распространяется по лицензии Apache-2.0; подробности — в
[карточке модели](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2).

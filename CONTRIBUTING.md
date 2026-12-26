# Contributing / Участие в проекте

## English

Bug reports and focused improvements are welcome. Open an issue describing what
happened, what you expected, the plugin and Obsidian versions, and your operating
system. Use a small fictional note to reproduce the issue; do not attach personal
notes, vault indexes, account tokens, or private paths.

For development, use Node.js 22.13 or newer and pnpm 11.25.0. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The production build writes `main.js` and `styles.css` to the repository root.
Tests do not download the embedding model. When changing search behavior, describe
how you checked it in Obsidian. Keep changes focused and update the documentation
when user-visible behavior changes. Contributions are licensed under MIT.

For an opt-in real-model check, run `pnpm --dir obsidian-plugin smoke:model`.
It downloads public model files, uses only synthetic notes, and tests the standard
WASM runtime under Node. It is not a live Obsidian UI or mobile compatibility test.
Release notes belong in `docs/RELEASE-<version>.md` before tagging that version.

## Русский

Сообщения об ошибках и небольшие улучшения приветствуются. Создайте issue:
опишите проблему, ожидаемый результат, версии плагина и Obsidian, операционную
систему. Для примера используйте вымышленную заметку. Не прикладывайте личные
заметки, индексы хранилища, токены или приватные пути.

Для разработки нужны Node.js 22.13 или новее и pnpm 11.25.0. Запустите команды из
блока выше в корне репозитория. Сборка создаст `main.js` и `styles.css` в корне.
Тесты не скачивают модель. Если изменили поиск, опишите проверку в Obsidian.
Обновляйте документацию при изменении поведения для пользователя. Вклад в проект
распространяется по лицензии MIT.

Реальную модель можно проверить командой `pnpm --dir obsidian-plugin smoke:model`.
Она скачивает общедоступную модель и использует только вымышленные заметки.
Это проверка WASM под Node, а не интерфейса Obsidian и не мобильной совместимости.


## Platform validation / Проверка платформ

CI runs plugin checks on Linux, Windows and macOS with Node.js 22, using a checkout
path containing spaces and Cyrillic. A separate Python 3.11 matrix tests the CLI
core with NumPy, Rich and Typer; it does not install or validate PyTorch or the
Sentence Transformers runtime. The plugin suite includes evaluation of the
committed bundle without Node globals; this is not an Android/iOS WebView test.
See [platform evidence and limitations](docs/PLATFORMS.md).

CI проверяет плагин в Linux, Windows и macOS, в том числе путь к проекту с
пробелами и кириллицей. Отдельно проверяется ядро Python CLI без ML-runtime.
Мобильная совместимость требует проверки на устройстве; загрузка сборки в VM
без Node.js не подтверждает работу модели или интерфейса Android/iOS.

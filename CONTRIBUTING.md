# Contributing / Участие в проекте

## English

Bug reports and focused improvements are welcome. Open an issue describing what
happened, what you expected, the plugin and Obsidian versions, and your operating
system. Use a small fictional note to reproduce the issue; do not attach personal
notes, vault indexes, account tokens, or private paths.

For development, use Node.js 22 or newer and pnpm 11.25.0. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
```

The production build writes `main.js` and `styles.css` to the repository root.
Tests do not download the embedding model. When changing search behavior, describe
how you checked it in Obsidian. Keep changes focused and update the documentation
when user-visible behavior changes. Contributions are licensed under MIT.

## Русский

Сообщения об ошибках и небольшие улучшения приветствуются. Создайте issue:
опишите проблему, ожидаемый результат, версии плагина и Obsidian, операционную
систему. Для примера используйте вымышленную заметку. Не прикладывайте личные
заметки, индексы хранилища, токены или приватные пути.

Для разработки нужны Node.js 22 или новее и pnpm 11.25.0. Запустите команды из
блока выше в корне репозитория. Сборка создаст `main.js` и `styles.css` в корне.
Тесты не скачивают модель. Если изменили поиск, опишите проверку в Obsidian.
Обновляйте документацию при изменении поведения для пользователя. Вклад в проект
распространяется по лицензии MIT.

import type { Language } from "./settings.ts";

const en = {
  search: "Search notes", index: "Update index", clear: "Clear index", cancel: "Cancel",
  placeholder: "What would you like to find?", find: "Search", searching: "Searching…",
  welcome: "Ask a question or enter a phrase to find notes by meaning or keywords.",
  noIndex: "Update the index first using the button below or the command palette.",
  noResults: "No matching notes. Try different wording.", open: "Open note",
  searchFailed: "Search failed. Check your connection if the model has not been downloaded, then try again.",
  indexFailed: "The index could not be updated. Check the model download connection and available storage, then retry. The previous index is kept.",
  saveFailed: "Could not save plugin data. Check vault storage and permissions, then retry.",
  missing: "This note no longer exists. Update the index.", openFailed: "Could not open this note.",
  ready: "Index ready", notReady: "No index yet", busy: "Updating index…",
  reading: "Reading notes…", model: "Preparing model… First use downloads about 118 MB plus supporting files.",
  embedding: "Indexing passages", cancelled: "Index update cancelled. The previous index is kept.",
  cleared: "Index cleared. Your notes and model cache are kept.",
  clearHint: "Removes saved excerpts and vectors. Keeps notes, preferences, and the model cache.",
  clearQuestion: "Clear the saved index?", clearConfirm: "Clear index",
  notes: "notes", passages: "passages", updated: "Last updated", never: "Never",
  language: "Language", languageHint: "Choose the interface language. Automatic follows Obsidian; other app languages use English.",
  automatic: "Automatic", autoUpdate: "Update after note changes",
  autoHint: "Off by default. When enabled, updates changed notes after a short pause. Runs only after you create the first index.",
  excluded: "Excluded folders", excludedHint: "Relative vault folders, one per line. Their subfolders are excluded too. Apply removes their saved excerpts immediately.",
  apply: "Apply", invalidFolders: "Use relative folder paths, one per line, without .. or wildcard characters.",
  foldersSaved: "Excluded folders saved. Update the index to add newly included notes.",
  status: "Index status", privacy: "Processing is local. The saved index contains note excerpts and can be copied by vault sync or backups.",
  privacyResetRequired: "Saved folder exclusions are invalid. Indexing and saved results are paused. Review Excluded folders in settings and select Apply before indexing again.",
  modelConsent: "The first search or index update downloads public model/runtime files from Hugging Face and jsDelivr. Note text and queries are processed locally. Downloads may continue until the current request finishes when you cancel.",
  stale: "The index may be out of date. Update it, or enable automatic updates in settings.",
};
export type Message = keyof typeof en;
const ru: Record<Message, string> = {
  search: "Поиск по заметкам", index: "Обновить индекс", clear: "Очистить индекс", cancel: "Отмена",
  placeholder: "Что найти в заметках?", find: "Найти", searching: "Ищу…",
  welcome: "Введите вопрос или фразу — поиск найдёт заметки по смыслу и ключевым словам.",
  noIndex: "Сначала обновите индекс кнопкой ниже или через палитру команд.",
  noResults: "Подходящих заметок нет. Попробуйте другую формулировку.", open: "Открыть заметку",
  searchFailed: "Поиск не выполнился. Если модель ещё не скачана, проверьте соединение и повторите попытку.",
  indexFailed: "Не удалось обновить индекс. Проверьте соединение для загрузки модели и свободное место, затем повторите попытку. Предыдущий индекс сохранён.",
  saveFailed: "Не удалось сохранить данные плагина. Проверьте место и права доступа к хранилищу и повторите попытку.",
  missing: "Заметка больше не существует. Обновите индекс.", openFailed: "Не удалось открыть заметку.",
  ready: "Индекс готов", notReady: "Индекс ещё не создан", busy: "Обновляю индекс…",
  reading: "Читаю заметки…", model: "Подготавливаю модель… При первом запуске скачается около 118 МБ и дополнительные файлы.",
  embedding: "Обрабатываю фрагменты", cancelled: "Обновление отменено. Предыдущий индекс сохранён.",
  cleared: "Индекс очищен. Заметки и кэш модели сохранены.",
  clearHint: "Удаляет сохранённые фрагменты и векторы. Сохраняет заметки, настройки и кэш модели.",
  clearQuestion: "Очистить сохранённый индекс?", clearConfirm: "Очистить индекс",
  notes: "заметок", passages: "фрагментов", updated: "Последнее обновление", never: "Никогда",
  language: "Язык", languageHint: "Автоматический выбор следует языку Obsidian. Для остальных языков используется английский.",
  automatic: "Автоматически", autoUpdate: "Обновлять после изменения заметок",
  autoHint: "Изначально выключено. Обновляет изменённые заметки после небольшой паузы. Работает только после создания первого индекса.",
  excluded: "Исключённые папки", excludedHint: "Пути внутри хранилища, по одному на строку. Подпапки тоже исключаются. Применение сразу удаляет их сохранённые фрагменты.",
  apply: "Применить", invalidFolders: "Укажите относительные пути папок, по одному на строку, без .. и символов подстановки.",
  foldersSaved: "Исключения сохранены. Обновите индекс, чтобы добавить заметки из вновь включённых папок.",
  status: "Состояние индекса", privacy: "Обработка локальная. Индекс содержит фрагменты заметок и может копироваться синхронизацией и резервными копиями хранилища.",
  privacyResetRequired: "Сохранённые исключения папок повреждены. Индексация и сохранённые результаты приостановлены. Проверьте исключённые папки в настройках и нажмите «Применить» перед индексацией.",
  modelConsent: "При первом поиске или обновлении скачиваются общедоступные файлы модели и среды выполнения с Hugging Face и jsDelivr. Заметки и запросы обрабатываются локально. При отмене текущий запрос загрузки может завершиться позже.",
  stale: "Индекс может быть устаревшим. Обновите его или включите автообновление в настройках.",
};
export function resolveLanguage(language: Language, appLanguage: string): "en" | "ru" {
  return language === "auto" ? (appLanguage.toLowerCase().startsWith("ru") ? "ru" : "en") : language;
}
export function translate(language: "en" | "ru", key: Message): string {
  return (language === "ru" ? ru : en)[key];
}

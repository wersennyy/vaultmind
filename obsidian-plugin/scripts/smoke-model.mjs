// Opt-in network test. Only synthetic notes/queries are used; no vault is opened.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const runtime = dirname(require.resolve("onnxruntime-web/wasm", {
  paths: [dirname(require.resolve("@huggingface/transformers"))],
}));
const temporary = await mkdtemp(join(tmpdir(), "vaultmind-model-smoke-"));
// Observe the browser pipeline's fetch calls, including any query retry.
const originalFetch = globalThis.fetch;
const requests = [];
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  // Never include request URLs, headers or note data in test failures.
  assert.equal(url.origin === "https://huggingface.co", true, "Unexpected model request origin");
  assert.ok(url.pathname.startsWith("/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/"), "Unexpected model path");
  assert.ok(!url.search && !url.hash && !request.body && ["GET", "HEAD"].includes(request.method));
  assert.ok(!request.headers.has("authorization") && !request.headers.has("cookie"));
  assert.ok(!decodeURIComponent(request.url + JSON.stringify([...request.headers])).includes("VM_PRIVATE_CANARY"));
  requests.push(request.method);
  return originalFetch(input, init);
};
try {
  const bundle = join(temporary, "model.mjs");
  await build({
    stdin: { contents: "export {buildIndex, searchIndex} from './src/indexer.ts'; export {env} from '@huggingface/transformers';", resolveDir: root },
    bundle: true, format: "esm", platform: "browser", target: "es2022",
    conditions: ["onnxruntime-web-use-extern-wasm"],
    define: { "process.release.name": '"obsidian"', "window.setTimeout": "setTimeout" },
    plugins: [{ name: "wasm-only", setup(builder) {
      builder.onResolve({ filter: /^onnxruntime-web\/webgpu$/ }, (args) =>
        builder.resolve("onnxruntime-web/wasm", { resolveDir: args.resolveDir, kind: args.kind }));
    } }],
    outfile: bundle,
  });
  const { buildIndex, searchIndex, env } = await import(pathToFileURL(bundle).href);
  // Use the installed standard runtime factory/binary in Node. Production uses
  // the same pinned runtime files from jsDelivr in Obsidian's WebView.
  env.backends.onnx.wasm.wasmPaths = {
    mjs: pathToFileURL(join(runtime, "ort-wasm-simd-threaded.mjs")).href,
    wasm: pathToFileURL(join(runtime, "ort-wasm-simd-threaded.wasm")).href,
  };
  const notes = new Map([
    ["Docker.md", "# Containers\n\nDocker packages applications in containers. Use docker compose to start a group of services."],
    ["Study.md", "# Learning\n\nA study plan for mathematics and school exams."],
    ["Travel.md", "# Holidays\n\nA packing list and a weekend trip itinerary."],
    ["Дача.md", "Поливать огурцы и помидоры вечером, два раза в неделю."],
    ["Выпечка.md", "Пирог с яблоками выпекается в духовке при 180 градусах."],
    ["Квартира.md", "Оплата коммунальных услуг. Передать показания счётчиков воды до 25 числа."],
    ["Врач.md", "Запись на чистку зубов к стоматологу в пятницу утром."],
    ["Ноутбук.md", "Мой компьютер Lenovo. Нужно заменить батарею и протереть экран."],
    ["Бег.md", "Расписание тренировок перед полумарафоном, пробежка в парке."],
    ["Финансы.md", "Ежемесячный бюджет семьи и накопления на отпуск."],
    ["Гитара.md", "Уроки музыки и упражнения для пальцев."],
    ["Код.md", "Python scripts parse JSON files and write reports."],
    ["Кот.md", "Записаться к ветеринару для прививки кота."],
    ["Гараж.md", "Поменять зимние шины и масло в машине."],
    ["Сеть.md", "Для подключения телефона к беспроводной сети нужен пароль Wi-Fi."],
    ["Дом.md", "Заказать уборку кухни и помыть окна."],
  ]);
  const app = { vault: {
    configDir: ".obsidian",
    getMarkdownFiles: () => [...notes.keys()].map((path) => ({ path })),
    cachedRead: async (file) => notes.get(file.path),
  } };
  console.log("Loading the public model. Synthetic notes only; no vault data is read.");
  const probe = { vault: { ...app.vault,
    getMarkdownFiles: () => [{ path: "VM_PRIVATE_CANARY_NAME.md" }, { path: "Private/Excluded.md" }],
    cachedRead: async (file) => {
      assert.equal(file.path, "VM_PRIVATE_CANARY_NAME.md");
      return "VM_PRIVATE_CANARY_BODY local example";
    },
  } };
  const synthetic = await buildIndex(probe, undefined, { excludedFolders: ["Private"] });
  assert.equal(synthetic.chunks.length, 1);
  const afterDownload = requests.length;
  assert.ok(afterDownload > 0, "Expected to observe the initial public model fetch");
  await searchIndex(synthetic, "VM_PRIVATE_CANARY_QUERY laptop");
  const index = await buildIndex(app);
  // Expected titles are compared with result.title, including Cyrillic paths.
  // null means that none of the synthetic notes cover the request.
  const cases = [
    ["docker", "Docker"],
    ["асус", null],
    ["асус асус", null],
    ["ASUS–ROG 5090", null],
    ["где лежит договор аренды", null],
    ["ремонт двигателя самолёта", null],
    ["пароль Wi-Fi", "Сеть"],
    ["какие вещи упаковать в путешествие", "Travel"],
    ["когда у меня запись к стоматологу", "Врач"],
    ["как использовать docker compose", "Docker"],
    ["как запускать приложения в контейнерах", "Docker"],
    ["подготовка к экзаменам", "Study"],
    ["что взять с собой в поездку", "Travel"],
    ["когда идти к зубному врачу", "Врач"],
    ["как испечь шарлотку", "Выпечка"],
    ["как подключиться к вайфаю", "Сеть"],
    ["уход за овощами", "Дача"],
    ["когда платить за воду", "Квартира"],
    ["как сделать прививку кошке", "Кот"],
    ["how to fix a laptop", "Ноутбук"],
    ["замена резины на авто", "Гараж"],
    ["how to run containers", "Docker"],
    ["Python JSON", "Код"],
    ["расписание пробежек", "Бег"],
    ["как откладывать деньги", "Финансы"],
    ["батарея ноутбука", "Ноутбук"],
    ["асус зенбук", null],
    ["где купить асус", null],
    ["asus rog", null],
    ["как настроить асус", null],
    ["квантовая физика", null],
    ["марсианские хроники", null],
    ["номер паспорта", null],
    ["сколько стоит яхта", null],
    ["как купить билет на луну", null],
    ["фывфыв йцукен", null],
    ["купить вертолёт", null],
    ["где лежит кенгуру", null],
    ["nvidia 5090", null],
    ["чёрная дыра", null],
    ["пегасус асус", null],
    ["балет лебединое озеро", null],
    ["как ремонтировать трактор", null],
    ["карта метро", null],
    ["цена биткоина", null],
    ["чертежи подводной лодки", null],
    ["вопрос о космосе", null],
    ["когда цветут сакуры", null],
    ["где приготовить яблочный пирог", "Выпечка"],
    ["контейнеры для приложений", "Docker"],
    ["как готовиться к математике", "Study"],
    ["куда поехать на выходных", "Travel"],
    ["кто лечит зубы", "Врач"],
    ["менять шины", "Гараж"],
    ["как соединить телефон с сетью", "Сеть"],
    ["поменять аккумулятор компьютера", "Ноутбук"],
    ["как ухаживать за помидорами", "Дача"],
    ["cat vaccination", "Кот"],
    ["how to budget for a vacation", "Финансы"],
    ["где научиться играть на гитаре", "Гитара"],
    ["передача показаний счетчиков", "Квартира"],
    ["как мыть окна", "Дом"],
    ["парсинг файлов json", "Код"],
    ["тренировки к забегу", "Бег"],
    ["asus", null],
    ["ASUS-ROG", null],
    ["основное", null],
    ["введение", null],
    ["какая столица японии", null],
    ["как вырастить ананас", null],
    ["ремонт холодильника", null],
    ["запуск ракеты в космос", null],
    ["результаты чемпионата мира", null],
    ["настройка роутера tplink", null],
    ["история древнего рима", null],
    ["маршрут до аэропорта", null],
    ["лечить грипп", null],
    ["рецепт грибного супа", null],
    ["схема платы asus", null],
    ["бронирование гостиницы", null],
    ["как играть в шахматы", null],
    ["посадка деревьев", null],
    ["северное сияние", null],
    ["поменять пароль от банка", null],
    ["как восстановить пароль от почты", null],
    ["машинное обучение", null],
    ["техника плавания", null],
    ["тренировка памяти", null],
    ["музыка для сна", null],
  ];
  assert.equal(new Set(cases.map(([query]) => query)).size, cases.length);
  const knownTitles = new Set(index.chunks.map((chunk) => chunk.title));
  for (const [query, expected] of cases) {
    if (expected !== null) assert.ok(knownTitles.has(expected), query + " names an unknown fixture: " + expected);
  }
  let answerable = 0, correct = 0, absent = 0, empty = 0;
  const misses = [], falseHits = [];
  for (const [query, expected] of cases) {
    const results = await searchIndex(index, query, 5);
    const top = results[0]?.title;
    if (expected) {
      answerable++;
      if (top === expected) correct++;
      else misses.push({ query, expected, actual: top ?? null });
    } else {
      absent++;
      if (!results.length) empty++;
      else falseHits.push({ query, actual: top });
    }
  }
  console.log({ answerable, correct, absent, empty, misses, falseHits });
  assert.deepEqual(misses, [], "Expected the right note first for each covered query");
  assert.deepEqual(falseHits, [], "Absent topics should produce empty results");

  // Additional wording and ambiguous terms, reported separately from the original 89.
  const variations = [
    ["рецепт шарлотки", "Выпечка"], ["пароль от вайфая", "Сеть"],
    ["доступ к вай-фаю", "Сеть"], ["как скопить денег", "Финансы"],
    ["how to replace a laptop battery", "Ноутбук"], ["как передать показания счетчика", "Квартира"],
    ["как отложить встречу", null], ["где выступает группа Шарлотка", null],
    ["как починить принтер", null], ["как поменять пароль от банка", null],
    ["ремонт двигателя ракеты", null], ["сколько стоит монитор асус", null],
  ];
  assert.equal(new Set([...cases, ...variations].map(([query]) => query)).size, cases.length + variations.length);
  const variationsMissed = [];
  for (const [query, expected] of variations) {
    const [top] = await searchIndex(index, query, 5);
    if ((top?.title ?? null) !== expected) variationsMissed.push({ query, expected, actual: top?.title ?? null });
  }
  assert.equal(requests.length, afterDownload, "Unexpected fetch after model setup");
  console.log({ modelRequests: afterDownload, additionalRequests: requests.length - afterDownload });
  console.log({ variations: variations.length, variationsMissed });
  assert.deepEqual(variationsMissed, [], "Additional phrasing and ambiguity checks failed");
} finally {
  globalThis.fetch = originalFetch;
  await rm(temporary, { recursive: true, force: true });
}

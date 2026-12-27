import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkMarkdown } from "../src/chunker.ts";
import { highlightParts, queryTerms, phraseHints } from "../src/matching.ts";
import { rankChunks } from "../src/ranking.ts";
import { distinctNotes } from "../src/presentation.ts";

function note(path: string, text: string) {
  return chunkMarkdown(path, text).map((chunk) => ({ ...chunk, embedding: [1, 0] }));
}

// Deliberately identical embeddings: the entire vault looks relevant to the model.
const vault = [
  ...note("Работа/ASUS.md", "# Ремонт\nНужна новая батарея."),
  ...note("Техника.md", "# Ноутбук\n## Асус\nНайти чек."),
  ...note("Игры.md", "Сыграли в Пегасус. В каталоге асусный и асусус."),
  ...note("Курс.md", "План занятий\n\n# Языки\nC++, C#, Python, Node.js, v1.2.3."),
  ...note("Сети.md", "Wi‑Fi и ASUS-ROG. Адрес 192.168.1.1"),
  ...note("Поездка.md", "Встреча в Токио, café и е\u0308лка. #Отпуск"),
  ...note("Цифры.md", "42, 1420, 2026 и 0.5.0"),
  ...note("Дом.md", "# Введение\nТекст\n\n# Основное\nДругой текст"),
  ...note("Шум.md", "C plus, node, 1, 2, 3, 0 и ASUS123"),
];

for (const [query, expected] of [
  ["асус", "Техника"], ["АСУС!", "Техника"], ["«Асус»", "Техника"],
  ["асус асус", "Техника"], ["асус?", "Техника"], ["asus", "ASUS"],
  ["AsUs", "ASUS"], ["асусный", "Игры"], ["егасус", null], ["asusx", null],
  ["асусс", null], ["асуз", null], ["асyc", null], ["асус123", null],
  ["C++", "Курс"], ["C#", "Курс"], ["C", "Шум"], ["Node.js", "Курс"],
  ["Wi-Fi", "Сети"], ["WI‑FI", "Сети"], ["ASUS-ROG", "Сети"], ["асус-рог", null],
  ["v1.2.3", "Курс"], ["v1.2.4", null], ["v1.2", null], ["0.5.0", "Цифры"],
  ["192.168.1.1", "Сети"], ["192.168.1.2", null], ["42", "Цифры"], ["142", null],
  ["2026", "Цифры"], ["202", null], ["#отпуск", "Поездка"], ["ЁЛКА", "Поездка"],
  ["cafe\u0301", "Поездка"], ["Введение", "Дом"], ["Основное", "Дом"], ["Заголовок", null],
  ["квант", null], ["!!!", null], ["🚀", null], ["*", null], ["[.*]", null],
] as const) {
  test(`literal query ${query} returns only ${expected ?? "an empty list"}`, () => {
    const terms = queryTerms(query);
    assert.ok(terms.size <= 1);
    const hits = rankChunks(vault, null, vault.length, query);
    assert.deepEqual(hits.map((hit) => hit.title), expected ? [expected] : []);
    for (const hit of hits) {
      const shown = [hit.title, hit.section, hit.text.split("\n").slice(1).join("\n")];
      assert.ok(shown.some((field) => highlightParts(field, query).some((part) => part.matched)));
    }
  });
}

test("legacy placeholders and generated headers cannot produce literal matches", () => {
  const legacy = vault.filter((c) => c.title !== "Дом").map(({ hasHeading, ...chunk }) => chunk);
  for (const query of ["Введение", "Основное"]) assert.deepEqual(rankChunks(legacy, null, 5, query), []);
});

test("several hundred absent inflections and near misses cannot fill spare result slots", () => {
  for (const word of ["асус", "ASUS", "Токио", "магазин", "Docker", "точка", "Курс", "2026"]) {
    for (let i = 1; i <= 25; i++) {
      for (const variant of [word + i, i + word]) {
        const chunks = note("Список.md", variant);
        assert.equal(rankChunks(chunks, null, 5, word).length, 0, variant);
        assert.equal(rankChunks(chunks, null, 5, variant).length, 1, variant);
      }
    }
  }
});

test("duplicates and result limits apply after rejecting irrelevant passages", () => {
  const many = note("Много.md", "асус ".repeat(400));
  const others = Array.from({ length: 8 }, (_, i) => note(`Note${i}.md`, "Асус")).flat();
  const indexed = [...many, ...others];
  const hits = distinctNotes(rankChunks(indexed, null, indexed.length, "асус"));
  assert.equal(hits.length, 5);
  assert.equal(new Set(hits.map((hit) => hit.path)).size, 5);
});

test("weak phrase neighbors stay hidden, full lexical and strong semantic matches survive", () => {
  const [unrelated] = note("Дача.md", "Как поливать огурцы");
  const [direct] = note("Техника.md", "Купить новый ноутбук Асус");
  const [semantic] = note("Ремонт.md", "Приобретение компьютера");
  unrelated.embedding = [0.35, Math.sqrt(1 - 0.35 ** 2)];
  direct.embedding = [0.15, Math.sqrt(1 - 0.15 ** 2)];
  semantic.embedding = [0.68, Math.sqrt(1 - 0.68 ** 2)];
  assert.deepEqual(rankChunks([unrelated], [1, 0], 5, "как настроить асус"), []);
  assert.deepEqual(rankChunks([direct, semantic, unrelated], [1, 0], 5, "купить ноутбук")
    .map((hit) => hit.title), ["Ремонт", "Техника"]);
});

test("hidden destinations and file metadata cannot explain a visible whole-word result", () => {
  const links = note("Ссылки.md", "[Каталог](https://asus.example/асус) и [[Асус|покупки]]");
  for (const word of ["асус", "asus.example"]) assert.deepEqual(rankChunks(links, null, 5, word), []);
  for (const word of ["Каталог", "покупки"]) assert.equal(rankChunks(links, null, 5, word).length, 1);
});

test("a weak shared question word cannot bypass the semantic floor", () => {
  const [noise] = note("Огород.md", "Как поливать кабачки");
  noise.embedding = [0.48, Math.sqrt(1 - 0.48 ** 2)];
  assert.deepEqual(rankChunks([noise], [1, 0], 5, "как настроить асус"), []);
  assert.equal(rankChunks([noise], [1, 0], 5, "поливать растения").length, 1);
});

test("Unicode matching and highlights agree across composed and decomposed forms", () => {
  for (const word of ["ёлка", "май", "café", "Åland", "МҮС", "улей", "日本語"]) {
    for (const spelling of [word.normalize("NFC"), word.normalize("NFD"), word.toUpperCase()]) {
      const raw = "💡 «" + spelling + "»!";
      const parts = highlightParts(raw, word);
      assert.equal(parts.map((part) => part.text).join(""), raw);
      assert.deepEqual(parts.filter((part) => part.matched).map((part) => part.text), [spelling]);
      assert.equal(rankChunks(note("Note.md", raw), null, 1, word).length, 1);
    }
  }
});

test("an absent term yields zero after filtering to a single candidate or an empty vault", () => {
  for (const pool of [[], vault.slice(0, 1), vault]) {
    assert.deepEqual(rankChunks(pool, null, 5, "асусс"), []);
    assert.deepEqual(rankChunks(pool, null, 5, "асусс асусс"), []);
  }
});

test("results for literal terms are stable across save, reload, ordering and strict limits", () => {
  const shuffled = JSON.parse(JSON.stringify([...vault].reverse()));
  for (const query of ["Ёлка", "Wi-Fi", "асус", "C++", "АСУС?", "Основное", "Введение", "42", "v1.2.3"]) {
    const expected = rankChunks(vault, null, 5, query);
    assert.equal(expected.length, 1, query);
    assert.deepEqual(rankChunks(shuffled, null, 1, query), expected);
  }
});

test("a single query cannot match across the title/body boundary or inside an identifier", () => {
  const chunks = note("Асу.md", "С и C++, 121.139.0.1, ASUS1234");
  for (const query of ["асус", "C#", "asus", "121.139", "121.139.0.11", "ASUS123"]) {
    assert.deepEqual(rankChunks(chunks, null, 5, query), [], query);
  }
});

test("only the top distinct notes survive a dense set of unrelated semantic candidates", () => {
  const pool = Array.from({ length: 250 }, (_, i) => {
    const [chunk] = note(`Entry${i}.md`, "Однотипный текст о кулинарии");
    const x = i === 183 ? 0.79 : (i % 40) / 100;
    chunk.embedding = [x, Math.sqrt(1 - x * x)];
    return chunk;
  });
  const results = rankChunks(pool, [1, 0], 5, "как запускать контейнеры");
  assert.deepEqual(results.map((hit) => hit.title), ["Entry183"]);
  assert.deepEqual(rankChunks(pool, [0, -1], 5, "несуществующая тема"), []);
});

test("phrase hints require context and leave single terms literal", () => {
  for (const phrase of ["шарлотка", "отложить встречу", "вайфай", "laptop", "асус", "где купить асус",
    "как откладывать одежду", "концерт группы Шарлотка", "откладывать покупку", "скопить файлы"]) {
    assert.deepEqual(phraseHints(queryTerms(phrase)), [], phrase);
  }
  for (const [phrase, expected] of [
    ["рецепт шарлотки", "яблочный пирог"], ["скопить денег", "сбережения, накопления"],
    ["доступ к ВАЙФАЮ", "Wi-Fi"],
    ["laptop screen", "ноутбук"], ["где мой бэкап", "резервная копия"],
  ]) assert.deepEqual(phraseHints(queryTerms(phrase)), [expected], phrase);
});

test("Russian spelling variants support phrases but keep literal matches and highlighting strict", () => {
  const [counter] = note("Сводка.md", "Счётчики воды");
  counter.embedding = [0.45, Math.sqrt(1 - 0.45 ** 2)];
  assert.equal(rankChunks([counter], null, 5, "счетчики").length, 0);
  assert.equal(rankChunks([counter], null, 5, "счётчики").length, 1);
  const hits = rankChunks([counter], [1, 0], 5, "проверить счетчики");
  assert.equal(hits.length, 1);
  assert.deepEqual(hits[0].matchedTerms, []);
  assert.equal(rankChunks([counter], [1, 0], 5, "проверить фильтры").length, 0);
  const plain = { ...counter, text: "Счетчики воды" };
  assert.equal(rankChunks([plain], [1, 0], 5, "проверить счётчики").length, 1);
});

test("a second pass needs both similarity and a local occurrence of a suggested term", () => {
  const [weak] = note("Бумаги.md", "Ноутбук");
  const [unrelated] = note("Праздник.md", "День рождения");
  weak.embedding = [0.35, Math.sqrt(1 - 0.35 ** 2)];
  const hints = new Set(["ноутбук"]);
  assert.deepEqual(rankChunks([weak, unrelated], [1, 0], 5, "fix laptop", hints), []);
  weak.embedding = [0.47, Math.sqrt(1 - 0.47 ** 2)];
  const hits = rankChunks([weak, unrelated], [1, 0], 5, "fix laptop", hints);
  assert.deepEqual(hits.map((hit) => hit.title), ["Бумаги"]);
  assert.deepEqual(hits[0].matchedTerms, []);
});

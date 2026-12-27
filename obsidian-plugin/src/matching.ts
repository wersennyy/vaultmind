export const MAX_QUERY_LENGTH = 1000;

// Keep identifiers such as Wi-Fi, v1.2.3, C++ and C# intact. Read combining
// marks before normalizing so highlighting retains the original UTF-16 offsets.
const WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:[.\-‐‑][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*(?:\+\+|#)?/gu;

function folded(word: string): string {
  return word.normalize("NFC").toLowerCase().replace(/[‐‑]/gu, "-");
}

/** Fixed Unicode word boundaries; user input is never compiled as a regex. */
export function queryTerms(query: string): Set<string> {
  return indexedTerms(query.slice(0, MAX_QUERY_LENGTH));
}

export function indexedTerms(text: string): Set<string> {
  return new Set((text.match(WORD) ?? []).map(folded));
}

// A small, local vocabulary for phrase searches only. Each entry supplies
// alternative wording, never a document name, score or mandatory result.
const phraseVocabulary = new Map([
  ["laptop", "ноутбук"], ["laptops", "ноутбуки"],
  ["smartphone", "смартфон"], ["headphones", "наушники"], ["printer", "принтер"],
  ["backup", "резервная копия"], ["screenshot", "снимок экрана"],
  ["wifi", "Wi-Fi"],
  ["скриншот", "снимок экрана"], ["бэкап", "резервная копия"],
  ["накопления", "сбережения"], ["сбережения", "накопления"],
]);

// Context-dependent senses need both a concept and a qualifier. For example,
// "отложить встречу" is a scheduling question, not a financial one.
const contextualHints = [
  {
    concept: /^(?:отложить|откладывать|скопить|копить|откладываю|откладываем)$/u,
    context: /^(?:деньги|денег|средства|сумму|зарплату|доходы)$/u,
    hint: "сбережения, накопления",
  },
  {
    concept: /^шарлотк(?:а|и|у|е|ой|ою)$/u,
    context: /^(?:пеку|пекут|печь|испечь|испеки|выпекать|рецепт|приготовить|готовить|выпечка)$/u,
    hint: "яблочный пирог",
  },
];

export function phraseHints(terms: ReadonlySet<string>): string[] {
  if (terms.size < 2) return [];
  const words = [...terms];
  const hints = new Set<string>();
  for (const word of words) {
    const hint = /^вай-?фа(?:й|ю|я|ем|е)$/u.test(word) ? "Wi-Fi" : phraseVocabulary.get(word);
    if (hint) hints.add(hint);
  }
  for (const { concept, context, hint } of contextualHints) {
    if (words.some((word) => concept.test(word)) && words.some((word) => context.test(word))) hints.add(hint);
  }
  return [...hints].slice(0, 3);
}

export interface TextPart { text: string; matched: boolean }

export function highlightParts(text: string, query: string): TextPart[] {
  const terms = queryTerms(query);
  const parts: TextPart[] = [];
  let offset = 0;
  for (const word of text.matchAll(WORD)) {
    if (!terms.has(folded(word[0]))) continue;
    const start = word.index;
    if (start > offset) parts.push({ text: text.slice(offset, start), matched: false });
    parts.push({ text: word[0], matched: true });
    offset = start + word[0].length;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset), matched: false });
  return parts;
}

/** Match the same visible Markdown text that the result card displays. */
export function passageText(text: string): string {
  return text
    .replace(/^\[[^\r\n]*\]\r?\n/, "")
    .slice(0, 8000)
    .replace(/^\s*(`{3,}|~{3,})[^\r\n]*/gm, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_match: string, target: string, alias: string | undefined) => alias ?? target)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+\[[ xX]\]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

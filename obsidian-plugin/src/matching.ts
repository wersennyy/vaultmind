export const MAX_QUERY_LENGTH = 1000;

/** Fixed Unicode word boundaries; user input is never compiled as a regex. */
export function queryTerms(query: string): Set<string> {
  return indexedTerms(query.slice(0, MAX_QUERY_LENGTH));
}

export function indexedTerms(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
}

export interface TextPart { text: string; matched: boolean }

export function highlightParts(text: string, query: string): TextPart[] {
  const terms = queryTerms(query);
  const parts: TextPart[] = [];
  let offset = 0;
  for (const word of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (!terms.has(word[0].toLowerCase())) continue;
    const start = word.index;
    if (start > offset) parts.push({ text: text.slice(offset, start), matched: false });
    parts.push({ text: word[0], matched: true });
    offset = start + word[0].length;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset), matched: false });
  return parts;
}

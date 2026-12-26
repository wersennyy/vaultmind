import assert from "node:assert/strict";
import { test } from "node:test";
import { highlightParts, queryTerms, MAX_QUERY_LENGTH } from "../src/matching.ts";

test("highlighting matches complete Unicode words and preserves literal markup", () => {
  const text = '<img src=x onerror="alert(1)"> Docker dockers, УЧЁБА 📝';
  const parts = highlightParts(text, "docker учёба img");
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.deepEqual(parts.filter((p) => p.matched).map((p) => p.text), ["img", "Docker", "УЧЁБА"]);
});

test("regex-like input stays literal and bounded", () => {
  assert.deepEqual([...queryTerms(".* ([\\] ^$")], []);
  assert.equal(highlightParts("plain text", "(a+)+$").some((p) => p.matched), false);
  assert.ok([...queryTerms("word ".repeat(MAX_QUERY_LENGTH))].length <= 1);
  assert.deepEqual(highlightParts("", "word"), []);
});

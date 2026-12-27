import assert from "node:assert/strict";
import { test } from "node:test";
import type { NoteChunk } from "../src/chunker.ts";
import { rankChunks } from "../src/ranking.ts";

const chunk = (id: string, embedding?: number[]): NoteChunk => ({
  id,
  path: `${id}.md`,
  title: id,
  section: "Основное",
  text: id,
  embedding,
});

test("sorts normalized vectors by similarity, filters mismatched vectors, and limits results", () => {
  const results = rankChunks(
    [chunk("far", [0, 1]), chunk("near", [1, 0]), chunk("invalid", [1])],
    [1, 0],
    1,
  );

  assert.equal(results.length, 1);
  assert.equal(results[0].id, "near");
  assert.equal(results[0].score, 1);
});

test("rejects invalid result limits", () => {
  assert.throws(() => rankChunks([], [1], 0), /целым числом больше нуля/);
  assert.throws(() => rankChunks([], [1], 1.5), /целым числом больше нуля/);
});

test("rejects invalid query vectors and skips corrupted saved vectors", () => {
  assert.throws(() => rankChunks([], []), /конечные числа/);
  assert.throws(() => rankChunks([], [NaN]), /конечные числа/);
  const results = rankChunks([chunk("bad", [Infinity, 0]), chunk("good", [1, 0])], [1, 0]);
  assert.deepEqual(results.map((result) => result.id), ["good"]);
});

test("hybrid ranking helps exact technical titles while preserving semantic matches", () => {
  const exact = { ...chunk("Docker", [0.85, 0.53]), text: "Container recipes" };
  const related = { ...chunk("Containers", [0.95, 0.31]), text: "Deployment guide" };
  const unrelated = { ...chunk("Holiday", [0.1, 0.99]), text: "Travel notes" };
  assert.equal(rankChunks([related, exact, unrelated], [1, 0], 3, "docker")[0].title, "Docker");
  assert.equal(rankChunks([related, exact, unrelated], [1, 0], 3, "как разворачивать приложения")[0].title, "Containers");
  assert.equal(rankChunks([exact, related], [1, 0], 2, "docker docker")[0].score,
    rankChunks([exact, related], [1, 0], 2, "docker")[0].score);
});

test("keyword evidence describes exact words and ignores generated chunk metadata", () => {
  const a = { ...chunk("Docker", [1, 0]), text: "[Docker > Topic]\nContainer recipes" };
  const b = { ...chunk("Other", [1, 0]), text: "[Docker > Topic]\nUnrelated text" };
  const results = rankChunks([a, b], [1, 0], 2, "docker install");
  assert.deepEqual(results[0].matchedTerms, ["docker"]);
  assert.deepEqual(results[1].matchedTerms, []);
  assert.deepEqual(rankChunks([a], [1, 0], 1, "dockers"), []);
});


test("асус requires a whole word even with identical vectors and across repeated terms", () => {
  const unrelated = { ...chunk("Планы", [1, 0]), text: "[АСУС > Topic]\nПоездка и покупки" };
  const partial = { ...chunk("Пегасус", [1, 0]), text: "асусный" };
  const body = { ...chunk("Ремонт", [0, 1]), text: "Марка — АСУС." };
  const heading = { ...chunk("Ноутбук", [0, 1]), section: "Техника > Асус" };
  const title = chunk("Асус", [0, 1]);
  assert.deepEqual(rankChunks([unrelated, partial], [1, 0], 5, "асус"), []);
  const hits = rankChunks([unrelated, partial, body, heading, title], null, 5, "АСУС, асус!");
  assert.deepEqual(hits.map((hit) => hit.title), ["Асус", "Ноутбук", "Ремонт"]);
  assert.ok(hits.every((hit) => hit.exactWord && hit.matchedTerms?.[0] === "асус"));
  assert.deepEqual(rankChunks([body], null, 1, "ASUS"), []);
});

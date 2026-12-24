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

import assert from "node:assert/strict";
import { test } from "node:test";
import { isNotePath, isStoredIndex } from "../src/validation.ts";

const chunk = (id: string, embedding: unknown = [1, 0], path = "Notes/Note.md") => ({
  id, path, title: "Note", section: "Section", text: "Note text", embedding,
});
const index = (chunks: unknown[]) => ({
  schema: 1, modelId: "model", modelRevision: "revision", updatedAt: "now", chunks,
});

test("accepts normal vault notes and refuses external, hidden and traversal paths", () => {
  assert.ok(isNotePath("Учёба/План.md"));
  assert.ok(isNotePath("Учёба и планы/План 100% 📝.MD"));
  for (const path of ["../secret.md", "/secret.md", "folder/../secret.md", ".obsidian/note.md",
    "https://example.com/note.md", "C:/vault/note.md", "C:\\vault\\note.md", "\\\\server\\vault\\note.md",
    "folder\\note.md", "folder//note.md", "note.txt", "note\0.md"]) {
    assert.equal(isNotePath(path), false, path);
  }
});

test("rejects corrupted indexes and inconsistent or non-finite embeddings", () => {
  assert.ok(isStoredIndex(index([])));
  assert.ok(isStoredIndex(index([chunk("a"), chunk("b")])));
  for (const data of [null, {}, index([chunk("a", [])]), index([chunk("a", [NaN, 0])]),
    index([chunk("a", [Infinity, 0])]), index([chunk("a"), chunk("a")]),
    index([chunk("a"), chunk("b", [1])]), index([chunk("a", [1], "../private.md")])]) {
    assert.equal(isStoredIndex(data), false);
  }
});

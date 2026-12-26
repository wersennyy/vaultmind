import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkMarkdown } from "../src/chunker.ts";

test("keeps nested heading context in indexed chunks", () => {
  const chunks = chunkMarkdown(
    "План.md",
    "# Учёба\n\nПервый раздел.\n\n## Информатика\n\nАлгоритмы.",
  );

  assert.deepEqual(chunks.map((chunk) => chunk.section), [
    "Учёба",
    "Учёба > Информатика",
  ]);
  assert.match(chunks[1].text, /План > Учёба > Информатика/);
  assert.equal(chunks[0].line, 0);
  assert.equal(chunks[1].line, 4);
});

test("splits long paragraphs and returns no chunks for empty notes", () => {
  const chunks = chunkMarkdown("long.md", "слово ".repeat(180), 80);

  assert.ok(chunks.length > 1);
  assert.equal(chunkMarkdown("empty.md", "").length, 0);
});

test("rejects sizes that could make paragraph splitting loop forever", () => {
  for (const size of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => chunkMarkdown("note.md", "Some note text", size), /целым числом/);
  }
});

test("keeps code-fence headings inside their original section", () => {
  const chunks = chunkMarkdown("Example.md", "# Real\r\n\r\nExample:\r\n\r\n```bash\r\n# a comment\r\necho hi\r\n```\r\n\r\n## Next\r\n\r\nText");
  assert.deepEqual(chunks.map((chunk) => chunk.section), ["Real", "Real > Next"]);
  assert.match(chunks[0].text, /# a comment/);
});

test("Windows CRLF notes preserve Unicode paths and source heading lines", () => {
  const path = "Учёба и планы/План 100% 📝.MD";
  const markdown = "Preamble\n\n# Учёба\n\nFirst\n\n## Exams\n\nSecond";
  const lf = chunkMarkdown(path, markdown);
  const crlf = chunkMarkdown(path, markdown.replaceAll("\n", "\r\n"));
  assert.deepEqual(crlf, lf);
  assert.deepEqual(crlf.map((chunk) => chunk.line), [0, 2, 6]);
  assert.ok(crlf.every((chunk) => chunk.path === path && chunk.title === "План 100% 📝"));
});

export const MAX_CHUNK_SIZE = 350;

export interface NoteChunk {
  id: string;
  path: string;
  title: string;
  section: string;
  /** Distinguish an authored heading from legacy fallback labels. */
  hasHeading?: boolean;
  text: string;
  embedding?: number[];
  /** Zero-based source heading line; old indexes may not contain this field. */
  line?: number;
}

interface Section {
  path: string[];
  hasHeading?: boolean;
  content: string;
  line: number;
}

function splitLongParagraph(paragraph: string, maxSize: number): string[] {
  const parts: string[] = [];
  let remaining = paragraph.trim();

  while (remaining.length > maxSize) {
    let splitAt = remaining.lastIndexOf(" ", maxSize);
    if (splitAt <= 0) splitAt = maxSize;
    parts.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) parts.push(remaining);
  return parts;
}

function getSections(markdown: string): Section[] {
  const headings: RegExpExecArray[] = [];
  let fenceChar: string | undefined;
  let fenceSize = 0;
  let offset = 0;
  for (const rawLine of markdown.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const line = rawLine.replace(/\r?\n$/, "");
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceChar !== undefined) {
      if (fence && fence[1][0] === fenceChar && fence[1].length >= fenceSize && !fence[2].trim()) {
        fenceChar = undefined;
      }
    } else if (fence) {
      fenceChar = fence[1][0];
      fenceSize = fence[1].length;
    } else {
      const heading = /^#{1,6}[ \t]+(.+?)[ \t]*\r?$/.exec(line);
      if (heading) {
        heading.index = offset;
        headings.push(heading);
      }
    }
    offset += rawLine.length;
  }
  if (headings.length === 0) {
    return [{ path: ["Основное"], content: markdown.trim(), line: 0 }];
  }

  const sections: Section[] = [];
  const firstHeadingIndex = headings[0].index ?? 0;
  const preamble = markdown.slice(0, firstHeadingIndex).trim();
  if (preamble) sections.push({ path: ["Введение"], content: preamble, line: 0 });

  const headingStack: Array<{ level: number; title: string }> = [];
  headings.forEach((heading, index) => {
    const start = heading.index ?? 0;
    const level = heading[0].match(/^#+/)?.[0].length ?? 1;
    const title = heading[1].trim();

    while (headingStack.length && headingStack.at(-1)!.level >= level) {
      headingStack.pop();
    }
    headingStack.push({ level, title });

    const bodyStart = start + heading[0].length;
    const nextStart = headings[index + 1]?.index ?? markdown.length;
    sections.push({
      hasHeading: true,
      path: headingStack.map((item) => item.title),
      content: markdown.slice(bodyStart, nextStart).trim(),
      line: markdown.slice(0, start).split("\n").length - 1,
    });
  });

  return sections;
}

export function chunkMarkdown(
  path: string,
  markdown: string,
  maxChunkSize = MAX_CHUNK_SIZE,
): NoteChunk[] {
  if (!Number.isInteger(maxChunkSize) || maxChunkSize < 1) {
    throw new Error("Размер фрагмента должен быть целым числом больше нуля.");
  }
  const title = path.split("/").at(-1)?.replace(/\.md$/i, "") ?? path;
  const chunks: NoteChunk[] = [];

  for (const section of getSections(markdown)) {
    if (!section.content) continue;

    const sectionTitle = section.path.join(" > ");
    const paragraphs = section.content
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    const pieces = paragraphs.flatMap((paragraph) =>
      splitLongParagraph(paragraph, maxChunkSize),
    );

    let current = "";
    for (const piece of pieces) {
      const candidate = current ? `${current}\n\n${piece}` : piece;
      if (current && candidate.length > maxChunkSize) {
        chunks.push({
          id: `${path}#${chunks.length}`,
          path,
          title,
          section: sectionTitle,
          hasHeading: section.hasHeading ?? false,
          line: section.line,
          text: `[${title} > ${sectionTitle}]\n${current}`,
        });
        current = piece;
      } else {
        current = candidate;
      }
    }

    if (current) {
      chunks.push({
        id: `${path}#${chunks.length}`,
        path,
        title,
        section: sectionTitle,
        hasHeading: section.hasHeading ?? false,
        line: section.line,
        text: `[${title} > ${sectionTitle}]\n${current}`,
      });
    }
  }

  return chunks;
}

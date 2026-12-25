import hashlib
import re
from typing import Any

DEFAULT_MAX_CHUNK_SIZE = 350


def extract_links(content: str) -> list[str]:
    matches = re.findall(r"\[\[(.*?)\]\]", content)
    return [m.split("|")[0].strip() for m in matches]


def _split_long_paragraph(paragraph: str, max_chunk_size: int) -> list[str]:
    parts = []
    remaining = paragraph.strip()

    while len(remaining) > max_chunk_size:
        split_at = remaining.rfind(" ", 0, max_chunk_size + 1)
        if split_at <= 0:
            split_at = max_chunk_size
        parts.append(remaining[:split_at].strip())
        remaining = remaining[split_at:].strip()

    if remaining:
        parts.append(remaining)
    return parts


def chunk_note(
    note: dict[str, Any],
    max_chunk_size: int = DEFAULT_MAX_CHUNK_SIZE,
) -> list[dict[str, Any]]:
    if max_chunk_size < 1:
        raise ValueError("max_chunk_size должен быть больше нуля")

    content = note.get("content", "")
    title = note.get("title", "")
    path = note.get("path", "")
    source_identity = path or f"{title}\0{content}"
    note_id = hashlib.sha256(source_identity.encode("utf-8")).hexdigest()[:12]

    header_pattern = re.compile(r"^(#{1,6})[ \t]+(.+?)[ \t]*\r?$", re.MULTILINE)
    matches = []
    fence_char = None
    fence_size = 0
    offset = 0
    for line in content.splitlines(keepends=True):
        fence = re.match(r"^ {0,3}(`{3,}|~{3,})(.*)$", line.rstrip("\r\n"))
        if fence_char is not None:
            if fence and fence[1][0] == fence_char and len(fence[1]) >= fence_size and not fence[2].strip():
                fence_char = None
        elif fence:
            fence_char, fence_size = fence[1][0], len(fence[1])
        else:
            match = header_pattern.match(content, offset)
            if match:
                matches.append(match)
        offset += len(line)
    chunks = []

    if not matches:
        sections = [(["Основное"], content.strip())]
    else:
        sections = []
        first_start = matches[0].start()
        preamble = content[:first_start].strip()
        if preamble:
            sections.append((["Введение"], preamble))

        heading_stack = []
        for i, match in enumerate(matches):
            level = len(match.group(1))
            sec_title = match.group(2).strip()
            while heading_stack and heading_stack[-1][0] >= level:
                heading_stack.pop()
            heading_stack.append((level, sec_title))
            section_path = [heading for _, heading in heading_stack]
            start_pos = match.end()
            end_pos = matches[i + 1].start() if i + 1 < len(matches) else len(content)
            sec_content = content[start_pos:end_pos].strip()
            sections.append((section_path, sec_content))

    idx = 0
    for section_parts, sec_text in sections:
        if not sec_text:
            continue

        section = " > ".join(section_parts)
        paragraphs = [p.strip() for p in re.split(r"\n\s*\n", sec_text) if p.strip()]
        pieces = []
        for paragraph in paragraphs:
            pieces.extend(_split_long_paragraph(paragraph, max_chunk_size))

        current = ""
        for piece in pieces:
            candidate = f"{current}\n\n{piece}" if current else piece
            if len(candidate) > max_chunk_size and current:
                chunks.append({
                    "chunk_id": f"{note_id}_{idx}",
                    "title": title,
                    "section": section,
                    "section_path": section_parts,
                    "text": f"[{title} > {section}]\n{current}",
                    "raw_text": current,
                    "links": extract_links(current),
                    "path": path,
                })
                idx += 1
                current = piece
            else:
                current = candidate

        if current:
            chunks.append({
                "chunk_id": f"{note_id}_{idx}",
                "title": title,
                "section": section,
                "section_path": section_parts,
                "text": f"[{title} > {section}]\n{current}",
                "raw_text": current,
                "links": extract_links(current),
                "path": path,
            })
            idx += 1

    return chunks

from pathlib import Path
import sys
from vaultmind.parser import process_vault_chunks, scan_vault

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Использование: uv run parser.py <путь-к-хранилищу>")

    vault_dir = Path(sys.argv[1]).expanduser()
    print(f"Сканируем хранилище: {vault_dir}\n")

    notes = scan_vault(vault_dir)
    print(f"Всего заметок найдено: {len(notes)}")

    chunks = process_vault_chunks(vault_dir)
    print(f"Всего создано чанков: {len(chunks)}\n")

    print("--- Примеры чанков ---")
    for chunk in chunks[:3]:
        print(f"ID: {chunk['chunk_id']}")
        print(f"Контекст: {chunk['title']} > {chunk['section']}")
        print(f"Ссылки: {', '.join(chunk['links']) if chunk['links'] else 'нет'}")
        print(f"Текст:\n{chunk['text'][:150]}...")
        print("-" * 40)

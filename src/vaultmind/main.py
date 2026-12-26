import os
import sqlite3
from pathlib import Path
import sys
import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.markup import escape

from vaultmind.indexer import EMBEDDING_MODEL, index_chunks, search_chunks
from vaultmind.parser import chunk_notes, scan_vault
from vaultmind.presentation import terminal_text

def safe_markup(value: str) -> str:
    return escape(terminal_text(value))


app = typer.Typer(add_completion=False)
console = Console()

def default_db_path() -> Path:
    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / "VaultMind" / "index.sqlite3"
    if sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local"))
        return base / "VaultMind" / "index.sqlite3"

    base = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share")).expanduser()
    return base / "vaultmind" / "index.sqlite3"


DEFAULT_DB = str(default_db_path())


@app.command()
def scan(
    vault_path: str = typer.Option(..., "--vault", "-v", help="Путь к папке хранилища Obsidian"),
    limit: int = typer.Option(5, "--limit", "-l", min=1),
):
    path = Path(vault_path).expanduser()
    if not path.is_dir():
        console.print(f"[red]Папка хранилища не найдена:[/red] {safe_markup(str(path))}")
        raise typer.Exit(code=1)

    console.print(f"\n[cyan]Сканирование хранилища:[/cyan] {safe_markup(str(path))}")

    with console.status("[green]Обработка заметок...[/green]"):
        notes = scan_vault(path)
        chunks = chunk_notes(notes)

    console.print(
        Panel(
            f"Заметок: [green]{len(notes)}[/green]\nЧанков: [cyan]{len(chunks)}[/cyan]",
            title="Результат",
            expand=False,
        )
    )

    if not chunks:
        return

    table = Table(title=f"Примеры первых {min(limit, len(chunks))} чанков", show_lines=True)
    table.add_column("ID", style="dim", no_wrap=True)
    table.add_column("Заметка > Секция", style="bold magenta")
    table.add_column("Ссылки", style="blue")
    table.add_column("Текст", style="white")

    for c in chunks[:limit]:
        links_str = ", ".join(c["links"]) if c["links"] else "—"
        preview = c["text"][:120].replace("\n", " ")
        if len(c["text"]) > 120:
            preview += "..."
        table.add_row(
            safe_markup(c["chunk_id"]),
            safe_markup(f"{c['title']} > {c['section']}"),
            safe_markup(links_str),
            safe_markup(preview),
        )

    console.print(table)


@app.command()
def index(
    vault_path: str = typer.Option(..., "--vault", "-v", help="Путь к папке хранилища Obsidian"),
    db_path: str = typer.Option(DEFAULT_DB, "--db", help="Путь к SQLite-файлу или папке базы"),
):
    path = Path(vault_path).expanduser()
    if not path.is_dir():
        console.print(f"[red]Папка хранилища не найдена:[/red] {safe_markup(str(path))}")
        raise typer.Exit(code=1)

    console.print(f"\n[cyan]Индексация хранилища:[/cyan] {safe_markup(str(path))}")

    try:
        with console.status("[green]Подготовка фрагментов и сохранение локального индекса...[/green]"):
            notes = scan_vault(path)
            chunks = chunk_notes(notes)
            indexed = index_chunks(chunks, db_path)
    except (OSError, ValueError, RuntimeError, sqlite3.Error) as error:
        console.print(f"[red]Индексация не выполнена:[/red] {safe_markup(str(error))}")
        raise typer.Exit(code=1) from error

    console.print(
        Panel(
            f"Заметок: [green]{len(notes)}[/green]\n"
            f"Чанков сохранено: [cyan]{indexed}[/cyan]\n"
            f"Модель: [dim]{EMBEDDING_MODEL}[/dim]\n"
            f"База: [dim]{safe_markup(str(Path(db_path).expanduser()))}[/dim]",
            title="Индексация завершена",
            expand=False,
        )
    )


@app.command()
def search(
    question: str = typer.Argument(..., help="Вопрос для поиска по заметкам"),
    db_path: str = typer.Option(DEFAULT_DB, "--db", help="Путь к SQLite-файлу или папке базы"),
    limit: int = typer.Option(5, "--limit", "-l", min=1),
):
    try:
        with console.status("[green]Ищу подходящие фрагменты...[/green]"):
            results = search_chunks(question, db_path, limit=limit)
    except (OSError, ValueError, RuntimeError, sqlite3.Error) as error:
        console.print(f"[red]Поиск не выполнен:[/red] {safe_markup(str(error))}")
        raise typer.Exit(code=1) from error

    if not results:
        console.print("В базе пока нет чанков. Сначала запусти команду [bold]vaultmind index[/bold].")
        return

    table = Table(title="Результаты поиска", show_lines=True)
    table.add_column("#", style="dim", width=3)
    table.add_column("Заметка > раздел", style="bold magenta")
    table.add_column("Расстояние", style="cyan", justify="right")
    table.add_column("Фрагмент", style="white")

    for number, result in enumerate(results, start=1):
        metadata = result["metadata"]
        preview = result["text"][:240].replace("\n", " ")
        if len(result["text"]) > 240:
            preview += "..."
        table.add_row(
            str(number),
            safe_markup(f"{metadata.get('title', '')} > {metadata.get('section', '')}"),
            f"{result['distance']:.4f}",
            safe_markup(preview),
        )

    console.print(table)


def main():
    app()


if __name__ == "__main__":
    main()

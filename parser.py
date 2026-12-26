"""Legacy entry point; use the validated CLI renderer and scan only once."""
import sys

from vaultmind.main import app

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Использование: uv run parser.py <путь-к-хранилищу>")
    app(args=["scan", "--vault", sys.argv[1], "--limit", "3"], prog_name="vaultmind")

import os

# VaultMind needs network access only to fetch model weights on first use.
# Disable Hugging Face telemetry and implicit tokens: the configured models are public.
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"

from vaultmind.chunker import chunk_note, extract_links
from vaultmind.parser import chunk_notes, parse_note, process_vault_chunks, scan_vault

__all__ = [
    "extract_links",
    "chunk_note",
    "parse_note",
    "scan_vault",
    "process_vault_chunks",
    "chunk_notes",
]

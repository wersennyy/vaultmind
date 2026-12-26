"""Display untrusted note text without sending terminal control sequences."""

_CONTROL_TRANSLATION = {
    code: f"\\x{code:02x}"
    for code in (*range(32), *range(127, 160))
    if code not in (9, 10)
}


def terminal_text(value: str) -> str:
    """Keep Unicode, tabs and line breaks; make C0/C1 controls visible text."""
    return value.translate(_CONTROL_TRANSLATION)

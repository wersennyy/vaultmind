# VaultMind Python CLI

The Python CLI is optional. Obsidian users can install and use the plugin
without Python, uv, or a terminal.

## English

### Requirements

Python 3.11 or newer. [uv](https://docs.astral.sh/uv/) can install Python and
manage the project environment.

### Install uv

macOS and Linux:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

### Install VaultMind

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

### Scan and index a vault

Replace `MyVault` with the folder containing your Obsidian notes.

macOS and Linux:

```bash
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

Windows PowerShell:

```powershell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

`scan` previews notes and passages. `index` creates a local SQLite index and
downloads the Python model on first use. The CLI dependencies include PyTorch,
so this setup needs more disk space and takes longer than the Obsidian plugin.

### Search

```bash
uv run vaultmind search "How do I change keyboard shortcuts?"
```

Use `--limit 10` to show more passages. Use `--db PATH` with `index` and
`search` to select another database location. By default, the database is
stored in:

- macOS: `~/Library/Application Support/VaultMind/index.sqlite3`
- Windows: `%LOCALAPPDATA%/VaultMind/index.sqlite3`
- Linux: `$XDG_DATA_HOME/vaultmind/index.sqlite3` or
  `~/.local/share/vaultmind/index.sqlite3`

## Русский

Python CLI — дополнительный способ пользоваться VaultMind. Для установки и
работы плагина Obsidian Python, uv и терминал не нужны.

### Требования

Python 3.11 или новее. [uv](https://docs.astral.sh/uv/) умеет установить Python
и управлять окружением проекта.

### Установка uv

macOS и Linux:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

### Установка VaultMind

```bash
git clone https://github.com/wersennyy/vaultmind.git
cd vaultmind
uv sync
```

### Сканирование и индексация хранилища

Замени `MyVault` на папку, где лежат заметки Obsidian.

macOS и Linux:

```bash
uv run vaultmind scan --vault "$HOME/Documents/Obsidian/MyVault"
uv run vaultmind index --vault "$HOME/Documents/Obsidian/MyVault"
```

Windows PowerShell:

```powershell
uv run vaultmind scan --vault "$HOME\Documents\Obsidian\MyVault"
uv run vaultmind index --vault "$HOME\Documents\Obsidian\MyVault"
```

Команда `scan` показывает найденные заметки и фрагменты. Команда `index`
создаёт локальную базу SQLite и при первом запуске скачивает Python-модель.
Зависимости CLI включают PyTorch, поэтому ему нужно больше места, а установка
занимает больше времени, чем для плагина Obsidian.

### Поиск

```bash
uv run vaultmind search "Как поменять горячие клавиши?"
```

Параметр `--limit 10` покажет больше фрагментов. Параметр `--db PATH` в
командах `index` и `search` позволяет выбрать другое расположение базы.
По умолчанию она сохраняется здесь:

- macOS: `~/Library/Application Support/VaultMind/index.sqlite3`
- Windows: `%LOCALAPPDATA%/VaultMind/index.sqlite3`
- Linux: `$XDG_DATA_HOME/vaultmind/index.sqlite3` или
  `~/.local/share/vaultmind/index.sqlite3`

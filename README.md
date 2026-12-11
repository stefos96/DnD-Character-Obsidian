# D&D Character Sheet

An Obsidian plugin that renders a customizable, D&D-inspired character stat block from a `dnd-sheet` Markdown code block, with automatic ability modifier calculation and theme customization.

## Features

* **Markdown Code Block Rendering:** Write plain-text YAML inside a `dnd-sheet` code block to render a styled character card in Reading View and Live Preview.
* **Automatic Ability Modifiers:** Calculates D&D ability modifiers (`floor((score - 10) / 2)`) for `STR`, `DEX`, `CON`, `INT`, `WIS`, and `CHA` with `+` / `-` formatting.
* **Quick Insert Command:** Insert a starter character block at your cursor via the Command Palette (`Insert default D&D character sheet`).
* **Themes & Custom Styling:** Switch between **Light (Parchment)**, **Dark (Obsidian)**, and **Transparent (Glass)** presets, or customize colors, opacity, backdrop blur, border thickness, and drop shadows in plugin settings.

## Usage

### 1. Insert or Write a Character Block

Open the Command Palette (`Ctrl/Cmd + P`) and run **D&D Character Sheet: Insert default D&D character sheet**, or write a `dnd-sheet` block manually:

````markdown
```dnd-sheet
name: Deltrin
class: Level 8 Artificer
ac: 16
hp: 65 / 65
speed: 30 ft.
STR: 14
DEX: 18
CON: 16
INT: 10
WIS: 13
CHA: 12
```
````

### Supported Fields

| Field | Description | Default |
| --- | --- | --- |
| `name` | Character or creature name | `Unnamed Adventurer` |
| `class` *(or `subtitle`)* | Class, level, role, or subtitle | `""` |
| `ac` *(or `AC`)* | Armor Class badge value | `10` |
| `hp` *(or `HP`)* | Hit Points badge value | `10 / 10` |
| `speed` | Movement speed badge value | `30 ft.` |
| `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` | Ability scores (case-insensitive keys supported) | `10` (`+0`) |

## Settings

Open **Settings → D&D Character Sheet** to configure:

* **Theme preset:** Choose **Light (Parchment)**, **Dark (Obsidian)**, or **Transparent (Glass)**, or reset the active preset.
* **Transparency & Layout:** Adjust card background opacity, stat/vital box opacity, backdrop blur (`px`), border thickness (`px`), and drop shadows.
* **Custom Colors:** Pick colors or enter `#rrggbb` hex values for background gradients, surfaces, score pills, primary/secondary accents, and text layers.

## Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release.
2. Create a folder named `dnd-character-sheet` inside `<YourVault>/.obsidian/plugins/`.
3. Place the three files into `.obsidian/plugins/dnd-character-sheet/`.
4. Restart Obsidian or reload community plugins, then enable **D&D Character Sheet** under **Settings → Community plugins**.

## License

MIT

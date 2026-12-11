const { Plugin, PluginSettingTab, Setting, parseYaml } = require("obsidian");

const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];

const DEFAULT_CHARACTER_BLOCK = [
  "```dnd-sheet",
  "name: Gazan Dra",
  "class: Level 4 Dwarf Fighter (Gunslinger)",
  "ac: 17",
  "hp: 38 / 38",
  "speed: 25 ft.",
  "STR: 14",
  "DEX: 18",
  "CON: 16",
  "INT: 10",
  "WIS: 13",
  "CHA: 12",
  "```",
].join("\n");

const PRESETS = {
  light: {
    bgTop: "#fdf6e3",
    bgBottom: "#f5ebd1",
    surface: "#fffaf0",
    pillBg: "#f5ebd1",
    accentPrimary: "#7a200d",
    accentSecondary: "#b8860b",
    textPrimary: "#1e140a",
    textBody: "#2b1d0e",
    textMuted: "#5c4328",
    textSubtle: "#6b533b",
    textPill: "#3d2a16",
    bgOpacity: 1,
    surfaceOpacity: 0.92,
    blurPx: 0,
    borderWidth: 2,
    showShadow: true,
  },
  dark: {
    bgTop: "#231f20",
    bgBottom: "#171415",
    surface: "#2d2729",
    pillBg: "#1c1819",
    accentPrimary: "#c94a38",
    accentSecondary: "#d4a024",
    textPrimary: "#f7efe6",
    textBody: "#eadfd2",
    textMuted: "#c4b29e",
    textSubtle: "#a89580",
    textPill: "#f0e2cf",
    bgOpacity: 1,
    surfaceOpacity: 0.95,
    blurPx: 0,
    borderWidth: 2,
    showShadow: true,
  },
  transparent: {
    bgTop: "#2b241d",
    bgBottom: "#1c1712",
    surface: "#2b241d",
    pillBg: "#1c1712",
    accentPrimary: "#d4a024",
    accentSecondary: "#c94a38",
    textPrimary: "#f8f1e5",
    textBody: "#efe4d2",
    textMuted: "#d1c1a8",
    textSubtle: "#b8a68a",
    textPill: "#f8f1e5",
    bgOpacity: 0.22,
    surfaceOpacity: 0.35,
    blurPx: 8,
    borderWidth: 1.5,
    showShadow: false,
  },
};

const DEFAULT_SETTINGS = {
  themePreset: "light",
  bgTop: PRESETS.light.bgTop,
  bgBottom: PRESETS.light.bgBottom,
  surface: PRESETS.light.surface,
  pillBg: PRESETS.light.pillBg,
  accentPrimary: PRESETS.light.accentPrimary,
  accentSecondary: PRESETS.light.accentSecondary,
  textPrimary: PRESETS.light.textPrimary,
  textBody: PRESETS.light.textBody,
  textMuted: PRESETS.light.textMuted,
  textSubtle: PRESETS.light.textSubtle,
  textPill: PRESETS.light.textPill,
  bgOpacity: PRESETS.light.bgOpacity,
  surfaceOpacity: PRESETS.light.surfaceOpacity,
  blurPx: PRESETS.light.blurPx,
  borderWidth: PRESETS.light.borderWidth,
  showShadow: PRESETS.light.showShadow,
};

const CSS_VAR_KEYS = [
  "--dnd-bg-top",
  "--dnd-bg-bottom",
  "--dnd-surface",
  "--dnd-pill-bg",
  "--dnd-accent-primary",
  "--dnd-accent-secondary",
  "--dnd-text-primary",
  "--dnd-text-body",
  "--dnd-text-muted",
  "--dnd-text-subtle",
  "--dnd-text-pill",
  "--dnd-border-width",
  "--dnd-backdrop-blur",
  "--dnd-shadow-card",
  "--dnd-shadow-box",
];

function hexToRgb(hex, fallback = { r: 253, g: 246, b: 227 }) {
  if (typeof hex !== "string") return fallback;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function toRgba(hex, alpha, fallbackRgb) {
  const { r, g, b } = hexToRgb(hex, fallbackRgb);
  const clamped = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

function formatModifier(score) {
  const num = Number(score);
  if (isNaN(num)) return "+0";
  const mod = Math.floor((num - 10) / 2);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

module.exports = class DnDCharacterSheetPlugin extends Plugin {
  async onload() {
    this.activeCards = new Set();
    await this.loadSettings();
    this.applyThemeVariables();

    this.addCommand({
      id: "insert-default-dnd-character-sheet",
      name: "Insert default D&D character sheet",
      editorCallback: (editor) => {
        editor.replaceSelection(DEFAULT_CHARACTER_BLOCK);
      },
    });

    this.addSettingTab(new DnDCharacterSheetSettingTab(this.app, this));

    this.registerMarkdownCodeBlockProcessor("dnd-sheet", (source, el, ctx) => {
      let data = {};
      try {
        data = parseYaml(source) || {};
      } catch (e) {
        el.createEl("div", {
          text: "Invalid YAML in dnd-sheet block.",
          cls: "dnd-sheet-error",
        });
        return;
      }

      const name = data.name || "Unnamed Adventurer";
      const subtitle = data.class || data.subtitle || "";
      const ac = data.ac ?? data.AC ?? 10;
      const hp = data.hp ?? data.HP ?? "10 / 10";
      const speed = data.speed ?? "30 ft.";

      const card = el.createDiv({ cls: "dnd-sheet-card" });
      this.activeCards.add(card);
      this.applyVariablesToTarget(card.style);

      const header = card.createDiv({ cls: "dnd-sheet-header" });
      const titleGroup = header.createDiv({ cls: "dnd-sheet-title-group" });
      titleGroup.createEl("div", { text: name, cls: "dnd-sheet-name" });
      if (subtitle) {
        titleGroup.createEl("div", { text: subtitle, cls: "dnd-sheet-subtitle" });
      }

      const vitals = header.createDiv({ cls: "dnd-sheet-vitals" });
      this.createVitalBadge(vitals, "ARMOR CLASS", ac, "shield");
      this.createVitalBadge(vitals, "HIT POINTS", hp, "heart");
      this.createVitalBadge(vitals, "SPEED", speed, "boot");

      card.createEl("hr", { cls: "dnd-sheet-divider" });

      const statsGrid = card.createDiv({ cls: "dnd-sheet-stats" });

      ABILITIES.forEach((stat) => {
        const rawVal = data[stat] ?? data[stat.toLowerCase()] ?? 10;
        const mod = formatModifier(rawVal);

        const box = statsGrid.createDiv({ cls: "dnd-stat-box" });
        box.createEl("div", { text: stat, cls: "dnd-stat-label" });
        box.createEl("div", { text: mod, cls: "dnd-stat-mod" });
        box.createEl("div", { text: String(rawVal), cls: "dnd-stat-score" });
      });
    });
  }

  onunload() {
    this.clearThemeVariables();
    this.activeCards.clear();
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.applyThemeVariables();
  }

  applyPreset(presetName) {
    const preset = PRESETS[presetName];
    if (!preset) return;
    this.settings.themePreset = presetName;
    Object.assign(this.settings, preset);
  }

  applyVariablesToTarget(styleObj) {
    const s = this.settings;
    styleObj.setProperty("--dnd-bg-top", toRgba(s.bgTop, s.bgOpacity, { r: 253, g: 246, b: 227 }));
    styleObj.setProperty("--dnd-bg-bottom", toRgba(s.bgBottom, s.bgOpacity, { r: 245, g: 235, b: 209 }));
    styleObj.setProperty("--dnd-surface", toRgba(s.surface, s.surfaceOpacity, { r: 255, g: 250, b: 240 }));
    styleObj.setProperty("--dnd-pill-bg", toRgba(s.pillBg, s.surfaceOpacity, { r: 245, g: 235, b: 209 }));

    styleObj.setProperty("--dnd-accent-primary", s.accentPrimary);
    styleObj.setProperty("--dnd-accent-secondary", s.accentSecondary);

    styleObj.setProperty("--dnd-text-primary", s.textPrimary);
    styleObj.setProperty("--dnd-text-body", s.textBody);
    styleObj.setProperty("--dnd-text-muted", s.textMuted);
    styleObj.setProperty("--dnd-text-subtle", s.textSubtle);
    styleObj.setProperty("--dnd-text-pill", s.textPill);

    styleObj.setProperty("--dnd-border-width", `${Number(s.borderWidth) || 2}px`);
    styleObj.setProperty("--dnd-backdrop-blur", `${Number(s.blurPx) || 0}px`);
    styleObj.setProperty(
      "--dnd-shadow-card",
      s.showShadow ? "0 4px 12px rgba(0, 0, 0, 0.25)" : "none"
    );
    styleObj.setProperty(
      "--dnd-shadow-box",
      s.showShadow ? "0 2px 4px rgba(43, 29, 14, 0.1)" : "none"
    );
  }

  applyThemeVariables() {
    this.applyVariablesToTarget(document.documentElement.style);

    for (const card of this.activeCards) {
      if (!card.isConnected) {
        this.activeCards.delete(card);
        continue;
      }
      this.applyVariablesToTarget(card.style);
    }

    // Also update any cards rendered before a plugin reload
    document.querySelectorAll(".dnd-sheet-card").forEach((card) => {
      this.activeCards.add(card);
      this.applyVariablesToTarget(card.style);
    });
  }

  clearThemeVariables() {
    CSS_VAR_KEYS.forEach((prop) => {
      document.documentElement.style.removeProperty(prop);
    });
    document.querySelectorAll(".dnd-sheet-card").forEach((card) => {
      CSS_VAR_KEYS.forEach((prop) => card.style.removeProperty(prop));
    });
  }

  createVitalBadge(parent, label, value, variant) {
    const badge = parent.createDiv({ cls: `dnd-vital-badge dnd-vital-${variant}` });
    badge.createEl("span", { text: String(value), cls: "dnd-vital-value" });
    badge.createEl("span", { text: label, cls: "dnd-vital-label" });
  }
};

class DnDCharacterSheetSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "D&D Character Sheet Settings" });

    new Setting(containerEl)
      .setName("Theme preset")
      .setDesc("Choose a starting preset (Light, Dark, or Transparent), then customize any value below.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("light", "Light (Parchment)")
          .addOption("dark", "Dark (Obsidian)")
          .addOption("transparent", "Transparent (Glass)")
          .setValue(this.plugin.settings.themePreset)
          .onChange(async (value) => {
            this.plugin.applyPreset(value);
            await this.plugin.saveSettings();
            this.display();
          })
      )
      .addButton((btn) =>
        btn
          .setButtonText("Reset active preset")
          .onClick(async () => {
            this.plugin.applyPreset(this.plugin.settings.themePreset);
            await this.plugin.saveSettings();
            this.display();
          })
      );

    containerEl.createEl("h3", { text: "Transparency & Layout" });

    new Setting(containerEl)
      .setName("Card background opacity")
      .setDesc("0 = fully see-through, 1 = solid color.")
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.05)
          .setValue(this.plugin.settings.bgOpacity)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.bgOpacity = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Stat & vital box opacity")
      .setDesc("Controls how opaque the ability score and AC/HP badges are.")
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.05)
          .setValue(this.plugin.settings.surfaceOpacity)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.surfaceOpacity = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Backdrop blur (px)")
      .setDesc("Applies a frosted-glass blur behind transparent areas (0 to disable).")
      .addSlider((slider) =>
        slider
          .setLimits(0, 20, 1)
          .setValue(this.plugin.settings.blurPx)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.blurPx = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Border thickness (px)")
      .setDesc("Adjusts card and stat box border width.")
      .addSlider((slider) =>
        slider
          .setLimits(1, 5, 0.5)
          .setValue(this.plugin.settings.borderWidth)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.borderWidth = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Drop shadows")
      .setDesc("Toggle shadows under the character card and stat boxes.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showShadow).onChange(async (value) => {
          this.plugin.settings.showShadow = value;
          await this.plugin.saveSettings();
        })
      );

    containerEl.createEl("h3", { text: "Custom Colors" });

    this.addColorSetting(
      containerEl,
      "Background gradient top",
      "Top color of the character sheet card.",
      "bgTop"
    );
    this.addColorSetting(
      containerEl,
      "Background gradient bottom",
      "Bottom color of the character sheet card.",
      "bgBottom"
    );
    this.addColorSetting(
      containerEl,
      "Stat & vital box surface",
      "Fill color for ability boxes and AC/HP/Speed badges.",
      "surface"
    );
    this.addColorSetting(
      containerEl,
      "Score pill background",
      "Background color for the raw ability score pill at the bottom of each stat box.",
      "pillBg"
    );
    this.addColorSetting(
      containerEl,
      "Primary accent",
      "Character name, card borders, stat labels, and vital values.",
      "accentPrimary"
    );
    this.addColorSetting(
      containerEl,
      "Secondary accent",
      "Badge borders, divider gradient, and score pill borders.",
      "accentSecondary"
    );
    this.addColorSetting(
      containerEl,
      "Primary text (modifiers)",
      "Large ability modifier numbers.",
      "textPrimary"
    );
    this.addColorSetting(
      containerEl,
      "Body text",
      "Default text color inside the sheet.",
      "textBody"
    );
    this.addColorSetting(
      containerEl,
      "Subtitle / muted text",
      "Class and level line beneath the character name.",
      "textMuted"
    );
    this.addColorSetting(
      containerEl,
      "Subtle label text",
      "Small uppercase labels under AC, HP, and Speed.",
      "textSubtle"
    );
    this.addColorSetting(
      containerEl,
      "Score pill text",
      "Text color for the raw ability score value.",
      "textPill"
    );
  }

  addColorSetting(containerEl, name, desc, key) {
    new Setting(containerEl)
      .setName(name)
      .setDesc(desc)
      .addColorPicker((picker) =>
        picker.setValue(this.plugin.settings[key]).onChange(async (hex) => {
          this.plugin.settings[key] = hex;
          await this.plugin.saveSettings();
        })
      )
      .addText((text) =>
        text
          .setPlaceholder("#rrggbb")
          .setValue(this.plugin.settings[key])
          .onChange(async (val) => {
            const trimmed = val.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
              this.plugin.settings[key] = trimmed;
              await this.plugin.saveSettings();
            }
          })
      );
  }
}
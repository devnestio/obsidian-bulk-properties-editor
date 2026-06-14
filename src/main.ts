import {
  App,
  ItemView,
  Plugin,
  PluginSettingTab,
  Setting,
  WorkspaceLeaf,
} from "obsidian";
import { createRoot, Root } from "react-dom/client";
import React from "react";
import { BulkPropertiesView } from "./components/BulkPropertiesView";
import {
  BulkPropertiesSettings,
  DEFAULT_SETTINGS,
} from "./types";

export const VIEW_TYPE_BULK_PROPERTIES = "bulk-properties-editor";

// ─────────────────────────────────────────────────────────────
// ItemView ラッパー
// ─────────────────────────────────────────────────────────────
class BulkPropertiesItemView extends ItemView {
  private root: Root | null = null;

  getViewType(): string {
    return VIEW_TYPE_BULK_PROPERTIES;
  }

  getDisplayText(): string {
    return "Bulk Properties Editor";
  }

  getIcon(): string {
    return "table-2";
  }

  async onOpen(): Promise<void> {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass("bulk-properties-view");

    this.root = createRoot(container);
    this.root.render(
      React.createElement(BulkPropertiesView, { app: this.app })
    );
  }

  async onClose(): Promise<void> {
    this.root?.unmount();
  }
}

// ─────────────────────────────────────────────────────────────
// プラグイン本体
// ─────────────────────────────────────────────────────────────
export default class BulkPropertiesPlugin extends Plugin {
  settings: BulkPropertiesSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    // ビューを登録
    this.registerView(
      VIEW_TYPE_BULK_PROPERTIES,
      (leaf) => new BulkPropertiesItemView(leaf)
    );

    // コマンド：パネルを開く
    this.addCommand({
      id: "open-bulk-properties-editor",
      name: "Open Bulk Properties Editor",
      callback: () => this.activateView(),
    });

    // リボンアイコン
    this.addRibbonIcon("table-2", "Bulk Properties Editor", () => {
      this.activateView();
    });

    // 設定タブ
    this.addSettingTab(new BulkPropertiesSettingTab(this.app, this));

    // スタイル注入
    this.injectStyles();
  }

  async onunload(): Promise<void> {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_BULK_PROPERTIES);
    this.removeStyles();
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async activateView(): Promise<void> {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;

    const leaves = workspace.getLeavesOfType(VIEW_TYPE_BULK_PROPERTIES);
    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({
        type: VIEW_TYPE_BULK_PROPERTIES,
        active: true,
      });
    }

    workspace.revealLeaf(leaf);
  }

  private injectStyles(): void {
    const style = document.createElement("style");
    style.id = "bulk-properties-styles";
    style.textContent = PLUGIN_STYLES;
    document.head.appendChild(style);
  }

  private removeStyles(): void {
    document.getElementById("bulk-properties-styles")?.remove();
  }
}

// ─────────────────────────────────────────────────────────────
// 設定タブ
// ─────────────────────────────────────────────────────────────
class BulkPropertiesSettingTab extends PluginSettingTab {
  plugin: BulkPropertiesPlugin;

  constructor(app: App, plugin: BulkPropertiesPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Bulk Properties Editor — Settings" });

    new Setting(containerEl)
      .setName("Max notes per load")
      .setDesc("Maximum number of notes to load at once (default: 500)")
      .addText((text) =>
        text
          .setPlaceholder("500")
          .setValue(String(this.plugin.settings.maxNotesPerLoad))
          .onChange(async (value) => {
            const n = parseInt(value);
            if (!isNaN(n) && n > 0) {
              this.plugin.settings.maxNotesPerLoad = n;
              await this.plugin.saveSettings();
            }
          })
      );

    new Setting(containerEl)
      .setName("Confirm bulk delete")
      .setDesc("Show a confirmation dialog before deleting a property from all notes")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.confirBulkDelete)
          .onChange(async (value) => {
            this.plugin.settings.confirBulkDelete = value;
            await this.plugin.saveSettings();
          })
      );
  }
}

// ─────────────────────────────────────────────────────────────
// スタイル定義
// ─────────────────────────────────────────────────────────────
const PLUGIN_STYLES = `
.bulk-properties-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  font-size: 13px;
}

.bulk-properties-root {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* フィルターバー */
.bulk-properties-filter-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--background-secondary);
  border-bottom: 1px solid var(--background-modifier-border);
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.filter-group label {
  font-weight: 600;
  color: var(--text-muted);
  font-size: 11px;
  white-space: nowrap;
}

.filter-group input,
.filter-group select {
  padding: 4px 8px;
  border: 1px solid var(--background-modifier-border);
  border-radius: 4px;
  background: var(--background-primary);
  color: var(--text-normal);
  font-size: 12px;
}

.load-btn {
  margin-left: auto;
}

/* ツールバー */
.bulk-properties-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: var(--background-secondary);
  border-bottom: 1px solid var(--background-modifier-border);
}

.toolbar-right {
  display: flex;
  gap: 6px;
}

.note-count {
  font-size: 12px;
  color: var(--text-muted);
}

.pending-badge {
  margin-left: 8px;
  padding: 2px 6px;
  background: var(--color-orange);
  color: white;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
}

/* 一括設定パネル */
.bulk-set-panel {
  padding: 8px 12px;
  background: var(--background-secondary-alt);
  border-bottom: 1px solid var(--background-modifier-border);
}

.bulk-set-row,
.add-property-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-top: 6px;
  flex-wrap: wrap;
}

.delete-prop-btn {
  background: var(--background-modifier-error) !important;
  color: var(--text-on-accent) !important;
  font-size: 11px !important;
  padding: 2px 6px !important;
}

/* テーブルラッパー */
.bulk-properties-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.bulk-properties-table-wrapper {
  flex: 1;
  overflow: auto;
}

/* テーブル本体 */
.bulk-properties-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  table-layout: auto;
}

.bulk-properties-table th {
  position: sticky;
  top: 0;
  background: var(--background-secondary);
  border-bottom: 2px solid var(--background-modifier-border);
  padding: 6px 8px;
  text-align: left;
  white-space: nowrap;
  user-select: none;
  z-index: 2;
}

.bulk-properties-table th.sortable {
  cursor: pointer;
}

.bulk-properties-table th.sortable:hover {
  background: var(--background-modifier-hover);
}

.bulk-properties-table td {
  border-bottom: 1px solid var(--background-modifier-border);
  padding: 4px 8px;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.bulk-properties-table td:hover {
  background: var(--background-modifier-hover);
}

.bulk-properties-table tr.row-selected td {
  background: var(--background-modifier-success-hover, rgba(0, 200, 100, 0.08));
}

.prop-cell.cell-pending {
  background: var(--background-modifier-warning-hover, rgba(255, 165, 0, 0.12)) !important;
}

.checkbox-col {
  width: 32px;
  text-align: center;
}

.name-col {
  min-width: 140px;
  font-weight: 500;
}

.prop-col {
  min-width: 100px;
}

.cell-input {
  width: 100%;
  padding: 2px 4px;
  border: 1px solid var(--interactive-accent);
  border-radius: 2px;
  background: var(--background-primary);
  color: var(--text-normal);
  font-size: 12px;
}

.cell-display {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-name {
  font-weight: 500;
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: var(--text-muted);
}
`;

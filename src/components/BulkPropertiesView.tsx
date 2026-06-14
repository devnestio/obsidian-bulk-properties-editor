import React, { useState, useCallback } from "react";
import { App, Notice } from "obsidian";
import { PropertyTable } from "./PropertyTable";
import { FilterBar } from "./FilterBar";
import {
  loadNoteProperties,
  updateNoteProperty,
  bulkSetProperty,
  bulkDeleteProperty,
  exportToCSV,
  filterByFolder,
  filterByTag,
  collectAllKeys,
} from "../utils/frontmatter";
import {
  NoteProperties,
  FilterOptions,
  CellEdit,
  PropertyValue,
} from "../types";

interface BulkPropertiesViewProps {
  app: App;
}

export const BulkPropertiesView: React.FC<BulkPropertiesViewProps> = ({
  app,
}) => {
  const [notes, setNotes] = useState<NoteProperties[]>([]);
  const [filter, setFilter] = useState<FilterOptions>({
    folder: "",
    tag: "",
    searchQuery: "",
  });
  const [pendingEdits, setPendingEdits] = useState<CellEdit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadNotes = useCallback(async () => {
    setIsLoading(true);
    try {
      let files = app.vault.getMarkdownFiles();

      // フォルダフィルタ
      if (filter.folder && filter.folder !== "/") {
        files = filterByFolder(files, filter.folder);
      }

      // タグフィルタ
      if (filter.tag) {
        files = filterByTag(app, files, filter.tag);
      }

      // 名前検索
      if (filter.searchQuery) {
        const q = filter.searchQuery.toLowerCase();
        files = files.filter((f) =>
          f.basename.toLowerCase().includes(q)
        );
      }

      // プロパティを持つノートだけに絞る（オプション：全ノート対象でも可）
      const loaded = await loadNoteProperties(app, files);
      setNotes(loaded);
      setPendingEdits([]);

      new Notice(`Loaded ${loaded.length} notes`);
    } catch (e) {
      new Notice(`Error loading notes: ${(e as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  }, [app, filter]);

  const handleCellEdit = useCallback((edit: CellEdit) => {
    setPendingEdits((prev) => {
      // 同じ path+key の既存エントリを上書き
      const filtered = prev.filter(
        (e) => !(e.path === edit.path && e.key === edit.key)
      );
      // 元の値と同じなら差分なしとして除去
      if (edit.newValue === edit.oldValue) return filtered;
      return [...filtered, edit];
    });
  }, []);

  const handleSaveAll = useCallback(async () => {
    if (pendingEdits.length === 0) return;
    setIsSaving(true);

    let success = 0;
    const errors: string[] = [];

    for (const edit of pendingEdits) {
      try {
        await updateNoteProperty(app, edit.path, edit.key, edit.newValue);
        success++;
      } catch (e) {
        errors.push(`${edit.path}: ${(e as Error).message}`);
      }
    }

    // ローカル状態に反映
    setNotes((prev) =>
      prev.map((note) => {
        const edits = pendingEdits.filter((e) => e.path === note.path);
        if (edits.length === 0) return note;
        const updated = { ...note.properties };
        for (const edit of edits) {
          if (edit.newValue === null) {
            delete updated[edit.key];
          } else {
            updated[edit.key] = edit.newValue;
          }
        }
        return { ...note, properties: updated };
      })
    );

    setPendingEdits([]);
    setIsSaving(false);

    if (errors.length > 0) {
      new Notice(`Saved ${success}, failed ${errors.length}:\n${errors.slice(0, 3).join("\n")}`);
    } else {
      new Notice(`Saved ${success} changes`);
    }
  }, [app, pendingEdits]);

  const handleBulkSet = useCallback(
    async (key: string, value: PropertyValue) => {
      const paths = notes.map((n) => n.path);
      if (paths.length === 0) return;

      const confirmed = confirm(
        `Set "${key}" = "${value ?? "(delete)"}" on ${paths.length} notes?`
      );
      if (!confirmed) return;

      setIsSaving(true);
      const { success, errors } = await bulkSetProperty(app, paths, key, value);
      setIsSaving(false);

      // ローカル状態更新
      setNotes((prev) =>
        prev.map((note) => {
          const updated = { ...note.properties };
          if (value === null) delete updated[key];
          else updated[key] = value;
          return { ...note, properties: updated };
        })
      );

      if (errors.length > 0) {
        new Notice(`Set ${success}, errors ${errors.length}`);
      } else {
        new Notice(`Bulk set "${key}" on ${success} notes`);
      }
    },
    [app, notes]
  );

  const handleAddProperty = useCallback(
    async (key: string) => {
      const paths = notes.map((n) => n.path);
      if (paths.length === 0) return;
      await bulkSetProperty(app, paths, key, "");
      setNotes((prev) =>
        prev.map((note) => ({
          ...note,
          properties: { ...note.properties, [key]: "" },
        }))
      );
      new Notice(`Added property "${key}" to ${paths.length} notes`);
    },
    [app, notes]
  );

  const handleDeleteProperty = useCallback(
    async (key: string) => {
      const confirmed = confirm(
        `Delete property "${key}" from all loaded notes (${notes.length})?`
      );
      if (!confirmed) return;

      const paths = notes.map((n) => n.path);
      setIsSaving(true);
      const { success, errors } = await bulkDeleteProperty(app, paths, key);
      setIsSaving(false);

      setNotes((prev) =>
        prev.map((note) => {
          const updated = { ...note.properties };
          delete updated[key];
          return { ...note, properties: updated };
        })
      );

      new Notice(
        errors.length > 0
          ? `Deleted from ${success}, errors ${errors.length}`
          : `Deleted "${key}" from ${success} notes`
      );
    },
    [app, notes]
  );

  const handleExportCSV = useCallback(() => {
    if (notes.length === 0) {
      new Notice("No notes loaded");
      return;
    }
    const columns = collectAllKeys(notes);
    const csv = exportToCSV(notes, columns);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk-properties-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    new Notice("CSV exported");
  }, [notes]);

  return (
    <div className="bulk-properties-root">
      <FilterBar
        app={app}
        filter={filter}
        onChange={setFilter}
        onLoad={loadNotes}
        isLoading={isLoading}
      />
      <PropertyTable
        notes={notes}
        onCellEdit={handleCellEdit}
        onSaveAll={handleSaveAll}
        onBulkSet={handleBulkSet}
        onAddProperty={handleAddProperty}
        onDeleteProperty={handleDeleteProperty}
        onExportCSV={handleExportCSV}
        pendingEdits={pendingEdits}
        isSaving={isSaving}
      />
    </div>
  );
};

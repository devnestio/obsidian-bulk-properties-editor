import React, { useState, useCallback, useMemo } from "react";
import { NoteProperties, PropertyValue, CellEdit, SortState } from "../types";
import { collectAllKeys } from "../utils/frontmatter";

interface PropertyTableProps {
  notes: NoteProperties[];
  onCellEdit: (edit: CellEdit) => void;
  onSaveAll: () => void;
  onBulkSet: (key: string, value: PropertyValue) => void;
  onAddProperty: (key: string) => void;
  onDeleteProperty: (key: string) => void;
  onExportCSV: () => void;
  pendingEdits: CellEdit[];
  isSaving: boolean;
}

interface EditingCell {
  path: string;
  key: string;
}

export const PropertyTable: React.FC<PropertyTableProps> = ({
  notes,
  onCellEdit,
  onSaveAll,
  onBulkSet,
  onAddProperty,
  onDeleteProperty,
  onExportCSV,
  pendingEdits,
  isSaving,
}) => {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [bulkKey, setBulkKey] = useState("");
  const [bulkValue, setBulkValue] = useState("");
  const [newPropertyKey, setNewPropertyKey] = useState("");
  const [sortState, setSortState] = useState<SortState>({ column: "", direction: "none" });
  const [showBulkPanel, setShowBulkPanel] = useState(false);

  const columns = useMemo(() => collectAllKeys(notes), [notes]);

  // ペンディング編集をパスとキーでルックアップするマップ
  const pendingMap = useMemo(() => {
    const m = new Map<string, PropertyValue>();
    for (const edit of pendingEdits) {
      m.set(`${edit.path}::${edit.key}`, edit.newValue);
    }
    return m;
  }, [pendingEdits]);

  // ソート適用済みノートリスト
  const sortedNotes = useMemo(() => {
    if (sortState.direction === "none" || !sortState.column) return notes;
    return [...notes].sort((a, b) => {
      const va = String(a.properties[sortState.column] ?? "");
      const vb = String(b.properties[sortState.column] ?? "");
      return sortState.direction === "asc"
        ? va.localeCompare(vb)
        : vb.localeCompare(va);
    });
  }, [notes, sortState]);

  const getCellValue = (note: NoteProperties, key: string): PropertyValue => {
    const pending = pendingMap.get(`${note.path}::${key}`);
    if (pending !== undefined) return pending;
    return note.properties[key] ?? null;
  };

  const displayValue = (val: PropertyValue): string => {
    if (val === null || val === undefined) return "";
    if (Array.isArray(val)) return val.join(", ");
    return String(val);
  };

  const startEdit = (path: string, key: string, currentVal: PropertyValue) => {
    setEditingCell({ path, key });
    setEditValue(displayValue(currentVal));
  };

  const commitEdit = (path: string, key: string, oldValue: PropertyValue) => {
    const parsed = parseValue(editValue, oldValue);
    onCellEdit({ path, key, oldValue, newValue: parsed });
    setEditingCell(null);
  };

  const parseValue = (raw: string, originalValue: PropertyValue): PropertyValue => {
    if (raw === "") return null;
    if (Array.isArray(originalValue)) {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (typeof originalValue === "number") {
      const n = Number(raw);
      return isNaN(n) ? raw : n;
    }
    if (typeof originalValue === "boolean") {
      return raw.toLowerCase() === "true";
    }
    // リスト形式（カンマ区切り）を自動検出
    if (raw.includes(",")) {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return raw;
  };

  const toggleRow = (path: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const toggleAllRows = () => {
    if (selectedRows.size === notes.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(notes.map((n) => n.path)));
    }
  };

  const handleSort = (col: string) => {
    setSortState((prev) => {
      if (prev.column !== col) return { column: col, direction: "asc" };
      if (prev.direction === "asc") return { column: col, direction: "desc" };
      return { column: "", direction: "none" };
    });
  };

  const handleBulkSet = () => {
    if (!bulkKey) return;
    onBulkSet(bulkKey, bulkValue || null);
    setBulkKey("");
    setBulkValue("");
  };

  const handleAddProperty = () => {
    if (!newPropertyKey.trim()) return;
    onAddProperty(newPropertyKey.trim());
    setNewPropertyKey("");
  };

  const hasPendingEdits = pendingEdits.length > 0;
  const sortArrow = (col: string) => {
    if (sortState.column !== col) return " ↕";
    return sortState.direction === "asc" ? " ↑" : " ↓";
  };

  return (
    <div className="bulk-properties-container">
      {/* ツールバー */}
      <div className="bulk-properties-toolbar">
        <div className="toolbar-left">
          <span className="note-count">{notes.length} notes</span>
          {hasPendingEdits && (
            <span className="pending-badge">{pendingEdits.length} unsaved</span>
          )}
        </div>
        <div className="toolbar-right">
          <button
            className="mod-cta"
            onClick={onSaveAll}
            disabled={!hasPendingEdits || isSaving}
          >
            {isSaving ? "Saving…" : "Save All"}
          </button>
          <button onClick={() => setShowBulkPanel((v) => !v)}>
            Bulk Set
          </button>
          <button onClick={onExportCSV}>Export CSV</button>
        </div>
      </div>

      {/* 一括設定パネル */}
      {showBulkPanel && (
        <div className="bulk-set-panel">
          <strong>Bulk Set Property</strong>
          <div className="bulk-set-row">
            <select
              value={bulkKey}
              onChange={(e) => setBulkKey(e.target.value)}
            >
              <option value="">— select key —</option>
              {columns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="new value (empty = delete)"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
            />
            <button
              className="mod-cta"
              onClick={handleBulkSet}
              disabled={!bulkKey}
            >
              Apply to {selectedRows.size > 0 ? `${selectedRows.size} selected` : "all"}
            </button>
          </div>
          <div className="add-property-row">
            <input
              type="text"
              placeholder="new property key"
              value={newPropertyKey}
              onChange={(e) => setNewPropertyKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddProperty()}
            />
            <button onClick={handleAddProperty} disabled={!newPropertyKey.trim()}>
              Add Property
            </button>
            {columns.map((col) => (
              <button
                key={col}
                className="delete-prop-btn"
                title={`Delete property "${col}" from all notes`}
                onClick={() => onDeleteProperty(col)}
              >
                ✕ {col}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* テーブル本体 */}
      <div className="bulk-properties-table-wrapper">
        <table className="bulk-properties-table">
          <thead>
            <tr>
              <th className="checkbox-col">
                <input
                  type="checkbox"
                  checked={selectedRows.size === notes.length && notes.length > 0}
                  onChange={toggleAllRows}
                />
              </th>
              <th
                className="name-col sortable"
                onClick={() => handleSort("__name__")}
              >
                Name{sortArrow("__name__")}
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="prop-col sortable"
                  onClick={() => handleSort(col)}
                >
                  {col}{sortArrow(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedNotes.map((note) => {
              const isSelected = selectedRows.has(note.path);
              return (
                <tr
                  key={note.path}
                  className={isSelected ? "row-selected" : ""}
                >
                  <td className="checkbox-col">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(note.path)}
                    />
                  </td>
                  <td
                    className="name-col"
                    title={note.path}
                  >
                    <span className="note-name">{note.name}</span>
                  </td>
                  {columns.map((col) => {
                    const cellVal = getCellValue(note, col);
                    const isPending = pendingMap.has(`${note.path}::${col}`);
                    const isEditing =
                      editingCell?.path === note.path &&
                      editingCell?.key === col;

                    return (
                      <td
                        key={col}
                        className={`prop-cell ${isPending ? "cell-pending" : ""}`}
                        onClick={() =>
                          !isEditing && startEdit(note.path, col, cellVal)
                        }
                      >
                        {isEditing ? (
                          <input
                            autoFocus
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitEdit(note.path, col, cellVal)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitEdit(note.path, col, cellVal);
                              if (e.key === "Escape") setEditingCell(null);
                            }}
                            className="cell-input"
                          />
                        ) : (
                          <span className="cell-display">
                            {displayValue(cellVal)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {notes.length === 0 && (
          <div className="empty-state">
            No notes found. Use the filter above to select a folder or tag.
          </div>
        )}
      </div>
    </div>
  );
};

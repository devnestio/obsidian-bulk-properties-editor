import React, { useState, useEffect } from "react";
import { App, TFolder } from "obsidian";
import { FilterOptions } from "../types";

interface FilterBarProps {
  app: App;
  filter: FilterOptions;
  onChange: (filter: FilterOptions) => void;
  onLoad: () => void;
  isLoading: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  app,
  filter,
  onChange,
  onLoad,
  isLoading,
}) => {
  const [folders, setFolders] = useState<string[]>([]);

  useEffect(() => {
    // Vault内のフォルダ一覧を収集
    const folderList: string[] = ["/"];
    const walk = (folder: TFolder) => {
      if (folder.path !== "/") folderList.push(folder.path);
      folder.children.forEach((child) => {
        if (child instanceof TFolder) walk(child);
      });
    };
    walk(app.vault.getRoot());
    setFolders(folderList);
  }, [app]);

  return (
    <div className="bulk-properties-filter-bar">
      <div className="filter-group">
        <label>Folder</label>
        <select
          value={filter.folder}
          onChange={(e) =>
            onChange({ ...filter, folder: e.target.value })
          }
        >
          <option value="">All folders</option>
          {folders.map((f) => (
            <option key={f} value={f}>
              {f === "/" ? "/ (root)" : f}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label>Tag</label>
        <input
          type="text"
          placeholder="#tag or tag"
          value={filter.tag}
          onChange={(e) => onChange({ ...filter, tag: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && onLoad()}
        />
      </div>

      <div className="filter-group">
        <label>Search</label>
        <input
          type="text"
          placeholder="note name…"
          value={filter.searchQuery}
          onChange={(e) =>
            onChange({ ...filter, searchQuery: e.target.value })
          }
          onKeyDown={(e) => e.key === "Enter" && onLoad()}
        />
      </div>

      <button
        className="mod-cta load-btn"
        onClick={onLoad}
        disabled={isLoading}
      >
        {isLoading ? "Loading…" : "Load Notes"}
      </button>
    </div>
  );
};

export type PropertyValue = string | number | boolean | string[] | null;

export interface NoteProperties {
  /** ファイルパス（行のキー） */
  path: string;
  /** ファイル名（表示用） */
  name: string;
  /** プロパティのキー→値マップ */
  properties: Record<string, PropertyValue>;
}

export interface FilterOptions {
  folder: string;
  tag: string;
  searchQuery: string;
}

export type SortDirection = "asc" | "desc" | "none";

export interface SortState {
  column: string;
  direction: SortDirection;
}

export interface BulkPropertiesSettings {
  defaultFolder: string;
  maxNotesPerLoad: number;
  showHiddenProperties: boolean;
  confirBulkDelete: boolean;
}

export const DEFAULT_SETTINGS: BulkPropertiesSettings = {
  defaultFolder: "",
  maxNotesPerLoad: 500,
  showHiddenProperties: false,
  confirBulkDelete: true,
};

/** セル変更の差分レコード */
export interface CellEdit {
  path: string;
  key: string;
  oldValue: PropertyValue;
  newValue: PropertyValue;
}

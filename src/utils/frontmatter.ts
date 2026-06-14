import { App, TFile } from "obsidian";
import { PropertyValue, NoteProperties } from "../types";

/**
 * ファイル一覧からプロパティを読み込む
 */
export async function loadNoteProperties(
  app: App,
  files: TFile[]
): Promise<NoteProperties[]> {
  const results: NoteProperties[] = [];

  for (const file of files) {
    const cache = app.metadataCache.getFileCache(file);
    const props: Record<string, PropertyValue> = {};

    if (cache?.frontmatter) {
      for (const [key, value] of Object.entries(cache.frontmatter)) {
        if (key === "position") continue; // Obsidian内部キーをスキップ
        props[key] = value as PropertyValue;
      }
    }

    results.push({
      path: file.path,
      name: file.basename,
      properties: props,
    });
  }

  return results;
}

/**
 * 単一ノートのプロパティを更新する
 * app.fileManager.processFrontMatter を使って安全に書き込む
 */
export async function updateNoteProperty(
  app: App,
  path: string,
  key: string,
  value: PropertyValue
): Promise<void> {
  const file = app.vault.getAbstractFileByPath(path);
  if (!(file instanceof TFile)) {
    throw new Error(`File not found: ${path}`);
  }

  await app.fileManager.processFrontMatter(file, (fm) => {
    if (value === null || value === undefined) {
      delete fm[key];
    } else {
      fm[key] = value;
    }
  });
}

/**
 * 複数ノートに同じプロパティ値を一括セットする
 */
export async function bulkSetProperty(
  app: App,
  paths: string[],
  key: string,
  value: PropertyValue
): Promise<{ success: number; errors: string[] }> {
  let success = 0;
  const errors: string[] = [];

  for (const path of paths) {
    try {
      await updateNoteProperty(app, path, key, value);
      success++;
    } catch (e) {
      errors.push(`${path}: ${(e as Error).message}`);
    }
  }

  return { success, errors };
}

/**
 * 複数ノートから特定プロパティを一括削除する
 */
export async function bulkDeleteProperty(
  app: App,
  paths: string[],
  key: string
): Promise<{ success: number; errors: string[] }> {
  return bulkSetProperty(app, paths, key, null);
}

/**
 * テーブルデータをCSV文字列に変換する
 */
export function exportToCSV(
  notes: NoteProperties[],
  columns: string[]
): string {
  const headers = ["path", "name", ...columns];
  const rows = notes.map((note) => {
    return headers.map((h) => {
      let val: PropertyValue;
      if (h === "path") val = note.path;
      else if (h === "name") val = note.name;
      else val = note.properties[h] ?? "";

      const str = Array.isArray(val)
        ? val.join(";")
        : String(val ?? "");

      // カンマや改行を含む場合はクオート
      if (str.includes(",") || str.includes("\n") || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    });
  });

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

/**
 * フォルダパスでファイルをフィルタリングする
 */
export function filterByFolder(files: TFile[], folder: string): TFile[] {
  if (!folder) return files;
  const normalized = folder.endsWith("/") ? folder : folder + "/";
  return files.filter(
    (f) => f.path === folder || f.path.startsWith(normalized)
  );
}

/**
 * タグでファイルをフィルタリングする（metadataCacheを使用）
 */
export function filterByTag(app: App, files: TFile[], tag: string): TFile[] {
  if (!tag) return files;
  const normalizedTag = tag.startsWith("#") ? tag.slice(1) : tag;

  return files.filter((file) => {
    const cache = app.metadataCache.getFileCache(file);
    if (!cache) return false;
    const tags = (cache.tags ?? []).map((t) => t.tag.replace(/^#/, ""));
    const fmTags: string[] = [];
    if (cache.frontmatter?.tags) {
      const raw = cache.frontmatter.tags;
      if (Array.isArray(raw)) fmTags.push(...raw);
      else if (typeof raw === "string") fmTags.push(raw);
    }
    return [...tags, ...fmTags].includes(normalizedTag);
  });
}

/**
 * 全ノートから使用されているプロパティキーを収集する
 */
export function collectAllKeys(notes: NoteProperties[]): string[] {
  const keySet = new Set<string>();
  for (const note of notes) {
    Object.keys(note.properties).forEach((k) => keySet.add(k));
  }
  return Array.from(keySet).sort();
}

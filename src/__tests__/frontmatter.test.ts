/**
 * フロントマターユーティリティの単体テスト
 * 評価エージェント #3 の正解装置
 */
import { TFile } from "obsidian";
import {
  exportToCSV,
  filterByFolder,
  collectAllKeys,
} from "../utils/frontmatter";
import { NoteProperties } from "../types";

// ─────────────────────────────────────────────────────────────
// テストヘルパー
// ─────────────────────────────────────────────────────────────
function makeFile(path: string): TFile {
  return new TFile(path);
}

function makeNote(path: string, props: Record<string, any>): NoteProperties {
  return {
    path,
    name: path.split("/").pop()?.replace(/\.md$/, "") ?? path,
    properties: props,
  };
}

// ─────────────────────────────────────────────────────────────
// filterByFolder
// ─────────────────────────────────────────────────────────────
describe("filterByFolder", () => {
  const files = [
    makeFile("projects/alpha.md"),
    makeFile("projects/beta.md"),
    makeFile("archive/old.md"),
    makeFile("root.md"),
  ];

  test("フォルダ指定なしで全ファイルを返す", () => {
    expect(filterByFolder(files, "")).toHaveLength(4);
  });

  test("指定フォルダ内のファイルだけを返す", () => {
    const result = filterByFolder(files, "projects");
    expect(result).toHaveLength(2);
    expect(result.map((f) => f.path)).toEqual([
      "projects/alpha.md",
      "projects/beta.md",
    ]);
  });

  test("存在しないフォルダなら空配列", () => {
    expect(filterByFolder(files, "nonexistent")).toHaveLength(0);
  });

  test("末尾スラッシュ付きでも同じ結果", () => {
    const a = filterByFolder(files, "projects");
    const b = filterByFolder(files, "projects/");
    expect(a.map((f) => f.path)).toEqual(b.map((f) => f.path));
  });
});

// ─────────────────────────────────────────────────────────────
// collectAllKeys
// ─────────────────────────────────────────────────────────────
describe("collectAllKeys", () => {
  test("全ノートのプロパティキーを重複なしで収集する", () => {
    const notes = [
      makeNote("a.md", { status: "todo", priority: 1 }),
      makeNote("b.md", { status: "done", tags: ["work"] }),
      makeNote("c.md", { author: "alice" }),
    ];
    const keys = collectAllKeys(notes);
    expect(keys).toEqual(["author", "priority", "status", "tags"]);
  });

  test("ノートなしで空配列", () => {
    expect(collectAllKeys([])).toEqual([]);
  });

  test("プロパティなしのノートは無視される", () => {
    const notes = [makeNote("a.md", {}), makeNote("b.md", { key: "val" })];
    expect(collectAllKeys(notes)).toEqual(["key"]);
  });
});

// ─────────────────────────────────────────────────────────────
// exportToCSV
// ─────────────────────────────────────────────────────────────
describe("exportToCSV", () => {
  const notes = [
    makeNote("folder/note-a.md", { status: "todo", priority: 1 }),
    makeNote("note-b.md", { status: "done", priority: null }),
  ];

  test("ヘッダー行が正しく出力される", () => {
    const csv = exportToCSV(notes, ["status", "priority"]);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("path,name,status,priority");
  });

  test("データ行の値が正しく出力される", () => {
    const csv = exportToCSV(notes, ["status", "priority"]);
    const lines = csv.split("\n");
    expect(lines[1]).toBe("folder/note-a.md,note-a,todo,1");
  });

  test("null値は空文字として出力される", () => {
    const csv = exportToCSV(notes, ["status", "priority"]);
    const lines = csv.split("\n");
    expect(lines[2]).toBe("note-b.md,note-b,done,");
  });

  test("カンマを含む値はクオートされる", () => {
    const notes2 = [makeNote("x.md", { title: "Hello, World" })];
    const csv = exportToCSV(notes2, ["title"]);
    const lines = csv.split("\n");
    expect(lines[1]).toContain('"Hello, World"');
  });

  test("配列値はセミコロン区切りで出力される", () => {
    const notes3 = [makeNote("x.md", { tags: ["a", "b", "c"] })];
    const csv = exportToCSV(notes3, ["tags"]);
    const lines = csv.split("\n");
    expect(lines[1]).toContain("a;b;c");
  });

  test("ノートなしで1行（ヘッダーのみ）", () => {
    const csv = exportToCSV([], ["status"]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe("path,name,status");
  });
});

// ─────────────────────────────────────────────────────────────
// エッジケース: プロパティなしノート
// ─────────────────────────────────────────────────────────────
describe("エッジケース", () => {
  test("プロパティなしのノートをCSV出力しても崩れない", () => {
    const notes = [makeNote("empty.md", {})];
    const csv = exportToCSV(notes, ["status"]);
    const lines = csv.split("\n");
    expect(lines[1]).toBe("empty.md,empty,");
  });

  test("フォルダ名にスペースが含まれてもフィルタが動作する", () => {
    const files = [
      makeFile("my notes/todo.md"),
      makeFile("archive/done.md"),
    ];
    const result = filterByFolder(files, "my notes");
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe("my notes/todo.md");
  });
});

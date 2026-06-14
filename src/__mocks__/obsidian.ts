// Obsidian API モック（テスト用）

export class TFile {
  path: string;
  basename: string;
  extension: string;

  constructor(path: string) {
    this.path = path;
    this.basename = path.split("/").pop()?.replace(/\.md$/, "") ?? path;
    this.extension = "md";
  }
}

export class TFolder {
  path: string;
  children: (TFile | TFolder)[] = [];

  constructor(path: string) {
    this.path = path;
  }
}

export class Notice {
  constructor(public message: string) {}
}

export class Plugin {}
export class ItemView {}
export class PluginSettingTab {}
export class Setting {
  setName() { return this; }
  setDesc() { return this; }
  addText(cb: (t: any) => void) {
    cb({ setPlaceholder: () => ({ setValue: () => ({ onChange: () => {} }) }) });
    return this;
  }
  addToggle(cb: (t: any) => void) {
    cb({ setValue: () => ({ onChange: () => {} }) });
    return this;
  }
}

export function createRoot() {
  return { render: () => {}, unmount: () => {} };
}

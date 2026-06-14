# Bulk Properties Editor

Edit YAML frontmatter properties across multiple Obsidian notes at once — using a clean spreadsheet-style interface.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Obsidian minimum version](https://img.shields.io/badge/Obsidian-%3E%3D1.4.0-purple)

---

## The Problem

If you manage a large Obsidian vault with structured notes, you've probably run into this:

- You need to set `status: done` on 30 project notes at once
- You want to add a new `reviewed` property to every note in a folder
- You'd like to see all your notes' metadata side-by-side to spot inconsistencies

**Current workarounds fall short:**
- **Dataview** — read-only queries, no editing
- **Metadata Menu** — powerful but complex to configure
- **Bases** — good for display, limited bulk editing across folders
- **Standard Obsidian** — one note at a time, every time

## The Solution

Bulk Properties Editor opens a table view — notes as rows, properties as columns — and lets you click any cell to edit it. Zero configuration required.

---

## Features

### Free (v0.x)

| Feature | Description |
|---------|-------------|
| **Table View** | See all your notes' frontmatter properties in a spreadsheet layout |
| **Inline Editing** | Click any cell to edit; changes are staged before saving |
| **Batch Save** | Review all pending changes, then save in one click |
| **Filter by Folder** | Scope the table to a specific folder |
| **Filter by Tag** | Show only notes with a given tag |
| **Bulk Set** | Apply the same value to a property across all loaded notes |
| **Add Property** | Add a new property key to all loaded notes at once |
| **Delete Property** | Remove a property from all loaded notes |
| **CSV Export** | Export the current table to CSV for use in spreadsheets |

---

## Usage

### Opening the Editor

1. Click the **table icon** in the left ribbon, or
2. Run the command: `Bulk Properties Editor: Open`

### Loading Notes

1. Optionally set a **Folder** or **Tag** filter
2. Click **Load Notes**
3. The table populates with all matching notes

### Editing

- **Single cell**: Click any property cell to edit it inline. Press `Enter` or click away to stage the change. Staged (unsaved) cells are highlighted.
- **Save**: Click **Save All** in the toolbar to write all staged changes to disk.
- **Undo staged**: Reload notes to discard unsaved changes.

### Bulk Set

1. Click **Bulk Set** to open the panel
2. Select a property key from the dropdown
3. Enter the new value (leave blank to delete the property)
4. Click **Apply**

### Adding / Deleting Properties

In the Bulk Set panel:
- Type a new key and click **Add Property** to add it to all loaded notes
- Click **✕ [key]** buttons to delete a property from all loaded notes

### Export CSV

Click **Export CSV** to download the current table as a `.csv` file.

---

## Installation

### Via BRAT (recommended for early access)

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat)
2. Open BRAT settings → Add Beta Plugin
3. Enter: `obsidian-labs/obsidian-bulk-properties`

### Via Obsidian Community Plugins *(coming soon)*

Search for **Bulk Properties Editor** in Settings → Community Plugins.

---

## Development

```bash
# Install dependencies
npm install

# Dev build with watch
npm run dev

# Production build
npm run build

# Run tests
npm test
```

### Tech Stack

- **TypeScript** + **React** for the UI
- **esbuild** for bundling
- **Jest** for unit tests
- Uses `app.fileManager.processFrontMatter()` for safe frontmatter writes (no raw string manipulation)

---

## Roadmap

### v0.x (current — free, open source)
- [x] Table view with inline editing
- [x] Folder & tag filtering
- [x] Bulk set / add / delete properties
- [x] CSV export

### v1.x (planned)
- [ ] Computed fields (`age = today - created_at`)
- [ ] Property schema (required fields, types, defaults)
- [ ] Bulk rename properties across the vault
- [ ] Property statistics (value distribution, missing rates)

---

## Contributing

Issues and PRs are welcome. Please open an issue before submitting a large change.

---

## License

MIT © obsidian-labs

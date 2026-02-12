---
name: diagram-workflow
description: Bootstrap + run an Excalidraw → SVG/PNG/Gliffy diagram workflow in the current repo
compatibility: opencode
metadata:
  upstreamRepo: https://github.com/strax-hacks/excalidraw-gliffy-diagram
---

## What this skill does

This skill has two modes:

1) **Bootstrap** (if the repo does NOT already have the toolchain)
2) **Render/export** (once the toolchain exists)

### Bootstrap: add the toolchain into the current repo

Goal: make these paths exist in the current repo:

- `tools/diagrams/render-diagrams.sh`
- `tools/diagrams/format-excalidraw.mjs`
- `tools/diagrams/excalidraw-export.mjs`
- `tools/diagrams/theme.json`
- `tools/diagrams/package.json` + `package-lock.json`
- `docs/diagrams/README.md`

Also ensure `.gitignore` ignores generated outputs:

- `docs/diagrams-rendered/`
- `docs/diagrams-drawio/`
- `tools/diagrams/node_modules/`

Bootstrap procedure (safe default):

1. Copy `tools/diagrams/` from this repo into the current repo.
2. Copy `docs/diagrams/README.md` from this repo into the current repo.
3. Ensure `docs/diagrams/` exists (create it if missing).
4. Append the `.gitignore` entries above if they aren’t present.

Do NOT overwrite existing files without asking.

### Authoring diagrams (Excalidraw)

Source-of-truth:

- `docs/diagrams/*.excalidraw`

Workflow:

1. Edit/create the `.excalidraw` in Excalidraw (https://excalidraw.com)
2. Save the `.excalidraw` file into `docs/diagrams/`
3. Render/export:

```bash
./tools/diagrams/render-diagrams.sh
```

Outputs:

- SVG: `docs/diagrams-rendered/svg/*.svg`
- PNG: `docs/diagrams-rendered/png/*.png`
- Gliffy: `docs/diagrams-drawio/*.gliffy`

### Prereqs / gotchas

- Node 18+ recommended.
- If SVG/PNG export fails due to Playwright browsers:

```bash
(cd tools/diagrams && npx playwright install firefox)
```

- Gliffy export requires the `excalidraw-converter` binary:

```bash
brew install excalidraw-converter
```

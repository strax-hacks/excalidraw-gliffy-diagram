# Diagrams (Excalidraw → SVG/PNG/Gliffy)

Source of truth:

- `docs/diagrams/*.excalidraw`

This repo includes a small toolchain to:

1. Apply a consistent, professional “IKEA-muted modern” theme (no wonky/hand-drawn look).
2. Export diagrams to **SVG** and **PNG**.
3. Export **Gliffy** files that can be imported into **draw.io**.

## Theme

Theme config:

- `tools/diagrams/theme.json`

Formatter:

- `tools/diagrams/format-excalidraw.mjs`

## Prerequisites

### Node

Node 18+ recommended.

### SVG/PNG export

Uses a small Playwright-based exporter:

- `tools/diagrams/excalidraw-export.mjs`

It installs its own Node dependency under `tools/diagrams/` (does not affect the main project build).

If export fails due to missing browsers, install Playwright browsers:

```bash
npx playwright install firefox
```

### Gliffy export (draw.io import)

`excalidraw-converter` is a Go binary (not an npm package).

macOS (Homebrew):

```bash
brew install excalidraw-converter
```

Or download from:

- https://github.com/sindrel/excalidraw-converter/releases

## One-command workflow

```bash
./tools/diagrams/render-diagrams.sh
```

Outputs:

- `docs/diagrams-rendered/svg/*.svg`
- `docs/diagrams-rendered/png/*.png`
- `docs/diagrams-drawio/*.gliffy`

## Export tuning

Environment variables:

```bash
EXPORT_SCALE=2 ./tools/diagrams/render-diagrams.sh
EXPORT_BACKGROUND=true ./tools/diagrams/render-diagrams.sh
EXPORT_DARK_MODE=false ./tools/diagrams/render-diagrams.sh
EXPORT_URL=https://excalidraw.com/ ./tools/diagrams/render-diagrams.sh
EXPORT_HEADLESS=true ./tools/diagrams/render-diagrams.sh
```

## Editing diagrams

1. Edit the `.excalidraw` file in Excalidraw.
2. Re-run `./tools/diagrams/render-diagrams.sh`.

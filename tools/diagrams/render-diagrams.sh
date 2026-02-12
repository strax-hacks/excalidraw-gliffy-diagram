#!/usr/bin/env bash

set -euo pipefail

# macOS ships Bash 3.x by default; avoid Bash 4+ features (e.g. mapfile).
shopt -s nullglob

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

DIAGRAMS_DIR="$ROOT_DIR/docs/diagrams"
OUT_DIR_SVG="$ROOT_DIR/docs/diagrams-rendered/svg"
OUT_DIR_PNG="$ROOT_DIR/docs/diagrams-rendered/png"
OUT_DIR_GLIFFY="$ROOT_DIR/docs/diagrams-drawio"

THEME="$ROOT_DIR/tools/diagrams/theme.json"

EXPORT_SCALE="${EXPORT_SCALE:-2}"
EXPORT_BACKGROUND="${EXPORT_BACKGROUND:-true}"
EXPORT_DARK_MODE="${EXPORT_DARK_MODE:-false}"
EXPORT_URL="${EXPORT_URL:-https://excalidraw.com/}"
EXPORT_HEADLESS="${EXPORT_HEADLESS:-true}"

mkdir -p "$OUT_DIR_SVG" "$OUT_DIR_PNG" "$OUT_DIR_GLIFFY"

FILES=("$DIAGRAMS_DIR"/*.excalidraw)
if [[ ${#FILES[@]} -eq 0 ]]; then
  echo "No diagrams found in $DIAGRAMS_DIR" >&2
  exit 1
fi

echo "Formatting Excalidraw diagrams..."
node "$ROOT_DIR/tools/diagrams/format-excalidraw.mjs" --theme "$THEME" --write "${FILES[@]}"

echo "Installing diagram export dependencies (tools/diagrams)..."
(cd "$ROOT_DIR/tools/diagrams" && npm install)

echo "Exporting SVG..."
for f in "${FILES[@]}"; do
  base="$(basename "$f" .excalidraw)"
  node "$ROOT_DIR/tools/diagrams/excalidraw-export.mjs" \
    --input "$f" \
    --output "$OUT_DIR_SVG/$base.svg" \
    --format svg \
    --scale "$EXPORT_SCALE" \
    --background "$EXPORT_BACKGROUND" \
    --dark-mode "$EXPORT_DARK_MODE" \
    --embed-scene false \
    --url "$EXPORT_URL" \
    --headless "$EXPORT_HEADLESS"
done

echo "Exporting PNG..."
for f in "${FILES[@]}"; do
  base="$(basename "$f" .excalidraw)"
  node "$ROOT_DIR/tools/diagrams/excalidraw-export.mjs" \
    --input "$f" \
    --output "$OUT_DIR_PNG/$base.png" \
    --format png \
    --scale "$EXPORT_SCALE" \
    --background "$EXPORT_BACKGROUND" \
    --dark-mode "$EXPORT_DARK_MODE" \
    --embed-scene false \
    --url "$EXPORT_URL" \
    --headless "$EXPORT_HEADLESS"
done

echo "Exporting Gliffy (draw.io import)..."
if ! command -v excalidraw-converter >/dev/null 2>&1; then
  echo "Missing required tool: excalidraw-converter" >&2
  echo "Install (macOS): brew install excalidraw-converter" >&2
  echo "Or download from: https://github.com/sindrel/excalidraw-converter/releases" >&2
  exit 1
fi

for f in "${FILES[@]}"; do
  base="$(basename "$f" .excalidraw)"
  tmpdir="$(mktemp -d)"
  (
    cd "$tmpdir"
    excalidraw-converter gliffy -i "$f"
    # excalidraw-converter writes to CWD; capture the first .gliffy output.
    gliffy_file="$(ls -1 *.gliffy | head -n 1)"
    if [[ -z "${gliffy_file:-}" ]]; then
      echo "No .gliffy output produced for $f" >&2
      exit 1
    fi
    mv "$gliffy_file" "$OUT_DIR_GLIFFY/$base.gliffy"
  )
  rm -rf "$tmpdir"
done

echo "Done."

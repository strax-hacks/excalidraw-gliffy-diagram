#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    write: false,
    themePath: path.resolve("tools/diagrams/theme.json"),
    files: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") {
      args.write = true;
      continue;
    }
    if (a === "--theme") {
      const p = argv[++i];
      if (!p) fail("--theme requires a path");
      args.themePath = path.resolve(p);
      continue;
    }
    if (a.startsWith("-")) {
      fail(`Unknown arg: ${a}`);
    }
    args.files.push(path.resolve(a));
  }

  if (args.files.length === 0) {
    fail(
      "Usage: node tools/diagrams/format-excalidraw.mjs [--theme path] [--write] <file1.excalidraw> [file2...]",
    );
  }

  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, obj) {
  fs.writeFileSync(filePath, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

function mapColor(map, value) {
  if (!value || typeof value !== "string") return value;
  const k = value.toLowerCase();
  return map[k] ?? value;
}

function isContainerLike(element) {
  return (
    element?.type === "rectangle" &&
    typeof element?.width === "number" &&
    typeof element?.height === "number" &&
    element.width >= 550 &&
    element.height >= 250
  );
}

function applyThemeToElement(el, theme) {
  if (!el || typeof el !== "object") return el;
  if (el.isDeleted) return el;

  const next = { ...el };

  const strokeMap = theme.mapping?.stroke ?? {};
  const fillMap = theme.mapping?.fill ?? {};

  // Global style normalization
  if (typeof next.strokeColor === "string") {
    next.strokeColor = mapColor(strokeMap, next.strokeColor);
  }

  if (typeof next.backgroundColor === "string") {
    if (next.backgroundColor !== "transparent") {
      next.backgroundColor = mapColor(fillMap, next.backgroundColor);
    }
  }

  next.fillStyle = theme.defaults.fillStyle;
  next.strokeStyle = theme.defaults.strokeStyle;
  next.roughness = theme.defaults.roughness;

  // Element type specifics
  if (next.type === "text") {
    next.strokeColor = theme.colors.text;
    next.fontFamily = theme.defaults.fontFamily.default;
    // Keep existing fontSize unless it's obviously inconsistent
    if (typeof next.fontSize !== "number") next.fontSize = theme.defaults.fontSize.body;
    next.strokeWidth = theme.defaults.strokeWidth.text;
    // Text fill style/roughness mostly irrelevant but keep consistent
    return next;
  }

  if (next.type === "arrow" || next.type === "line") {
    next.strokeWidth = theme.defaults.strokeWidth.line;
    if (next.type === "arrow") {
      next.endArrowhead = theme.defaults.arrow.endArrowhead;
      next.startArrowhead = theme.defaults.arrow.startArrowhead;
    }
    // Ensure no background fill on connectors
    next.backgroundColor = "transparent";
    return next;
  }

  // Shapes
  if (typeof next.strokeWidth === "number") {
    next.strokeWidth = theme.defaults.strokeWidth.shape;
  }

  // Make container/grouping rectangles visually lighter
  if (isContainerLike(next)) {
    next.backgroundColor = "transparent";
    next.strokeColor = theme.colors.strokeSecondary;
  }

  // Rounded rectangles
  if (next.type === "rectangle") {
    next.roundness = { type: theme.defaults.rectangleRoundnessType };
  }

  return next;
}

function formatExcalidraw(doc, theme) {
  if (!doc || typeof doc !== "object") fail("Invalid Excalidraw JSON: not an object");
  if (doc.type !== "excalidraw") fail(`Unexpected doc.type: ${doc.type}`);
  if (!Array.isArray(doc.elements)) fail("Invalid Excalidraw JSON: elements missing/invalid");

  const out = { ...doc };
  out.elements = doc.elements.map((el) => applyThemeToElement(el, theme));
  out.appState = {
    ...(doc.appState ?? {}),
    viewBackgroundColor: theme.canvas.viewBackgroundColor,
  };
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const theme = readJson(args.themePath);

  let changedCount = 0;
  for (const file of args.files) {
    const before = fs.readFileSync(file, "utf8");
    const doc = JSON.parse(before);
    const formatted = formatExcalidraw(doc, theme);
    const after = JSON.stringify(formatted, null, 2) + "\n";

    const changed = before !== after;
    if (changed) changedCount++;

    if (args.write) {
      if (changed) fs.writeFileSync(file, after, "utf8");
    } else {
      process.stdout.write(`--- ${file} (${changed ? "changed" : "unchanged"})\n`);
    }
  }

  if (!args.write) {
    process.stdout.write(`\nWould change ${changedCount}/${args.files.length} files. Re-run with --write to apply.\n`);
  }
}

main();

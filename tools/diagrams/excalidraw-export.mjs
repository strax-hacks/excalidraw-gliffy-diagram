#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { firefox } from "playwright";

function parseBool(v) {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "1" || v === "yes") return true;
  if (v === "false" || v === "0" || v === "no") return false;
  throw new Error(`Invalid boolean: ${JSON.stringify(v)}`);
}

function parseArgs(argv) {
  const out = {
    url: "https://excalidraw.com/",
    headless: true,
    screenshots: "",
    timeoutMs: 60_000,
    embedScene: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];

    const take = () => {
      if (next == null || next.startsWith("--")) {
        throw new Error(`Missing value for --${key}`);
      }
      i++;
      return next;
    };

    switch (key) {
      case "input":
        out.input = take();
        break;
      case "output":
        out.output = take();
        break;
      case "format":
        out.format = take();
        break;
      case "scale":
        out.scale = Number(take());
        break;
      case "background":
        out.background = parseBool(take());
        break;
      case "dark-mode":
        out.darkMode = parseBool(take());
        break;
      case "embed-scene":
        out.embedScene = parseBool(take());
        break;
      case "url":
        out.url = take();
        break;
      case "headless":
        out.headless = parseBool(take());
        break;
      case "screenshots":
        out.screenshots = take();
        break;
      case "timeout-ms":
        out.timeoutMs = Number(take());
        break;
      default:
        throw new Error(`Unknown arg: --${key}`);
    }
  }

  if (!out.input || !out.output || !out.format || !out.scale) {
    throw new Error(
      "Missing required args: --input --output --format (png|svg) --scale (1|2|3)",
    );
  }
  if (out.format !== "png" && out.format !== "svg") {
    throw new Error(`Invalid --format: ${JSON.stringify(out.format)}`);
  }
  if (![1, 2, 3].includes(out.scale)) {
    throw new Error(`Invalid --scale: ${JSON.stringify(out.scale)}`);
  }
  if (typeof out.background !== "boolean") out.background = true;
  if (typeof out.darkMode !== "boolean") out.darkMode = false;

  return out;
}

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

async function maybeScreenshot(page, screenshotsPath, name) {
  if (!screenshotsPath) return;
  await ensureDir(screenshotsPath);
  const file = path.join(screenshotsPath, `${String(name).padStart(2, "0")}.png`);
  await page.screenshot({ path: file, fullPage: true });
}

async function waitForFileChooser({ page, trigger, timeoutMs }) {
  const fileChooserPromise = page.waitForEvent("filechooser", { timeout: timeoutMs });
  await trigger();
  return await fileChooserPromise;
}

async function openFile({ page, input, timeoutMs }) {
  const mod = process.platform === "darwin" ? "Meta" : "Control";

  // Attempt 1: keyboard shortcut.
  try {
    return await waitForFileChooser({
      page,
      timeoutMs: Math.min(10_000, timeoutMs),
      trigger: async () => {
        await page.keyboard.press(`${mod}+O`);
      },
    });
  } catch {
    // continue
  }

  // Attempt 2: welcome screen button ("Open Cmd+O" / "Open Ctrl+O").
  return await waitForFileChooser({
    page,
    timeoutMs,
    trigger: async () => {
      const openButton = page.getByRole("button", { name: /\bOpen\b/i }).first();
      await openButton.click({ timeout: 5_000 });
    },
  });
}

async function openExportModal({ page, timeoutMs }) {
  const mod = process.platform === "darwin" ? "Meta" : "Control";
  // Excalidraw shortcut: Cmd/Ctrl + Shift + E
  await page.keyboard.press(`${mod}+Shift+E`);
  // Wait for the export modal switches to appear.
  await page.locator("#exportBackgroundSwitch").waitFor({ timeout: timeoutMs });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  const browser = await firefox.launch({ headless: opts.headless });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    await page.goto(opts.url, { waitUntil: "domcontentloaded", timeout: opts.timeoutMs });
    await page.waitForTimeout(50);
    await maybeScreenshot(page, opts.screenshots, 0);

    const fileChooser = await openFile({ page, input: opts.input, timeoutMs: opts.timeoutMs });
    await fileChooser.setFiles(opts.input);
    await page.waitForTimeout(150);
    await maybeScreenshot(page, opts.screenshots, 1);

    await openExportModal({ page, timeoutMs: opts.timeoutMs });
    await maybeScreenshot(page, opts.screenshots, 2);

    const exportBackgroundSwitch = page.locator("#exportBackgroundSwitch");
    const exportDarkModeSwitch = page.locator("#exportDarkModeSwitch");
    const exportEmbedSwitch = page.locator("#exportEmbedSwitch");
    const exportScaleElements = page.locator('input[name="exportScale"]');
    const exportFileName = page.locator(".ImageExportModal input.TextInput");
    const savePNG = page.locator("button[aria-label='Export to PNG']");
    const saveSVG = page.locator("button[aria-label='Export to SVG']");

    if (opts.background) await exportBackgroundSwitch.check();
    else await exportBackgroundSwitch.uncheck();

    if (opts.darkMode) await exportDarkModeSwitch.check();
    else await exportDarkModeSwitch.uncheck();

    if (opts.embedScene) await exportEmbedSwitch.check();
    else await exportEmbedSwitch.uncheck();

    // Pick scale by reading label text next to each radio input.
    const scale2Element = {};
    for (const scaleChoiceElement of await exportScaleElements.all()) {
      let scale = (await scaleChoiceElement.locator("xpath=..").textContent()).trim();
      if (scale.endsWith("×")) scale = scale.slice(0, -1);
      scale2Element[scale] = scaleChoiceElement;
    }
    if (!Object.prototype.hasOwnProperty.call(scale2Element, String(opts.scale))) {
      throw new Error(
        `Invalid scale ${opts.scale}; valid: ${Object.keys(scale2Element).join(", ")}`,
      );
    }
    await scale2Element[String(opts.scale)].click();

    const outputFileName = path.basename(opts.output);
    await exportFileName.fill(outputFileName);
    await maybeScreenshot(page, opts.screenshots, 3);

    await ensureDir(path.dirname(opts.output));

    const downloadPromise = page.waitForEvent("download", { timeout: opts.timeoutMs });
    if (opts.format === "svg") await saveSVG.click();
    else await savePNG.click();
    const download = await downloadPromise;
    await download.saveAs(opts.output);

    await maybeScreenshot(page, opts.screenshots, 4);
  } finally {
    await page.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

await main();

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { buildDiagramHtml } from "./templates.js";
import type { DiagramSpec } from "./templates.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH } from "./theme.js";

type ConvertToJpeg = (pngPath: string, outPath: string) => Promise<void>;

interface RenderOptions {
  htmlOnly: boolean;
  outDir?: string;
}

interface SharpInstance {
  jpeg(options: { chromaSubsampling: string; progressive: boolean; quality: number }): SharpInstance;
  toFile(filePath: string): Promise<unknown>;
}

type SharpFactory = (input: string) => SharpInstance;

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

const PLAYWRIGHT_HEADLESS_CANDIDATES: readonly [sub: string, bin: string][] = [
  ["chrome-headless-shell-win64", "chrome-headless-shell.exe"],
  ["chrome-headless-shell-win32", "chrome-headless-shell.exe"],
  ["chrome-win", "headless_shell.exe"],
  ["chrome-headless-shell-mac-arm64", "chrome-headless-shell"],
  ["chrome-headless-shell-mac-x64", "chrome-headless-shell"],
  ["chrome-headless-shell-linux-arm64", "chrome-headless-shell"],
  ["chrome-headless-shell-linux64", "chrome-headless-shell"],
];

const PLAYWRIGHT_CHROMIUM_CANDIDATES: readonly [sub: string, bin: string][] = [
  ["chrome-win64", "chrome.exe"],
  ["chrome-win", "chrome.exe"],
  ["chrome-mac-arm64", "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"],
  ["chrome-mac-x64", "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"],
  ["chrome-mac", "Chromium.app/Contents/MacOS/Chromium"],
  ["chrome-linux64", "chrome"],
  ["chrome-linux", "chrome"],
];

function playwrightCacheDirs(): string[] {
  const dirs: string[] = [];
  const custom = process.env["PLAYWRIGHT_BROWSERS_PATH"];
  if (custom !== undefined && custom.length > 0 && custom !== "0") dirs.push(custom);
  if (process.platform === "win32") {
    const localAppData = process.env["LOCALAPPDATA"] ?? path.join(os.homedir(), "AppData/Local");
    dirs.push(path.join(localAppData, "ms-playwright"));
  } else if (process.platform === "darwin") {
    dirs.push(path.join(os.homedir(), "Library/Caches/ms-playwright"));
  }
  dirs.push(path.join(os.homedir(), ".cache/ms-playwright"));
  return dirs;
}

function findPlaywrightBinary(
  cacheDir: string,
  prefix: string,
  candidates: readonly [sub: string, bin: string][],
): string | undefined {
  let dirs: string[];
  try {
    if (!fs.existsSync(cacheDir)) return undefined;
    dirs = fs
      .readdirSync(cacheDir)
      .filter((name) => name.startsWith(prefix))
      .toSorted()
      .toReversed();
  } catch {
    return undefined;
  }
  for (const dir of dirs) {
    for (const [sub, bin] of candidates) {
      const candidate = path.join(cacheDir, dir, sub, bin);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

function systemChromeCandidates(): string[] {
  if (process.platform === "win32") {
    const roots = [process.env["ProgramFiles"], process.env["ProgramFiles(x86)"], process.env["LOCALAPPDATA"]].filter(
      (dir): dir is string => dir !== undefined && dir.length > 0,
    );
    return roots.flatMap((root) => [
      path.join(root, "Google/Chrome/Application/chrome.exe"),
      path.join(root, "Chromium/Application/chrome.exe"),
      path.join(root, "Microsoft/Edge/Application/msedge.exe"),
    ]);
  }
  if (process.platform === "darwin") {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ];
  }
  return [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ];
}

function findHeadlessChrome(): string {
  const override = process.env["CHROME_BIN"];
  if (override !== undefined && override.length > 0) return override;
  for (const cacheDir of playwrightCacheDirs()) {
    const shell = findPlaywrightBinary(cacheDir, "chromium_headless_shell-", PLAYWRIGHT_HEADLESS_CANDIDATES);
    if (shell !== undefined) return shell;
    const chromium = findPlaywrightBinary(cacheDir, "chromium-", PLAYWRIGHT_CHROMIUM_CANDIDATES);
    if (chromium !== undefined) return chromium;
  }
  for (const candidate of systemChromeCandidates()) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("Could not find headless Chromium/Chrome/Edge. Set CHROME_BIN to a Chromium binary.");
}

function createJpegConverter(): ConvertToJpeg {
  const docsPackage = path.join(REPO_ROOT, "documentation/package.json");
  try {
    const docsRequire = createRequire(docsPackage);
    const sharp = docsRequire("sharp") as SharpFactory;
    return async (pngPath: string, outPath: string): Promise<void> => {
      await sharp(pngPath).jpeg({ chromaSubsampling: "4:4:4", progressive: true, quality: 94 }).toFile(outPath);
    };
  } catch {
    const sharpEntry = createRequire(docsPackage).resolve("sharp");
    const script =
      "const sharp = require(process.argv[1]); sharp(process.argv[2]).jpeg({ chromaSubsampling: '4:4:4', progressive: true, quality: 94 }).toFile(process.argv[3]).catch((e) => { console.error(e); process.exit(1); });";
    return (pngPath: string, outPath: string): Promise<void> => {
      execFileSync("node", ["-e", script, sharpEntry, pngPath, outPath], { stdio: "inherit" });
      return Promise.resolve();
    };
  }
}

function chromeArgs(chromeBin: string, profileDir: string, pngPath: string, htmlPath: string): string[] {
  const isHeadlessShell = /headless[_-]shell/i.test(path.basename(chromeBin));
  return [
    ...(isHeadlessShell ? [] : ["--headless=new"]),
    "--no-sandbox",
    "--disable-gpu",
    "--force-device-scale-factor=1",
    `--user-data-dir=${profileDir}`,
    "--hide-scrollbars",
    `--window-size=${PHOTO_WIDTH},${PHOTO_HEIGHT}`,
    `--screenshot=${pngPath}`,
    pathToFileURL(htmlPath).href,
  ];
}

function collectSpecFiles(target: string): string[] {
  const resolved = path.resolve(process.cwd(), target);
  const stat = fs.statSync(resolved);
  if (stat.isFile()) return [resolved];
  return fs
    .readdirSync(resolved)
    .filter((file) => file.endsWith(".json"))
    .toSorted()
    .map((file) => path.join(resolved, file));
}

function resolveOutputPath(spec: DiagramSpec, outDir: string | undefined): string {
  if (outDir !== undefined) {
    return path.resolve(process.cwd(), outDir, path.basename(spec.output));
  }
  return path.resolve(REPO_ROOT, spec.output);
}

/** Renders one or more JSON diagram specs to 1344x756 progressive JPEGs. */
export async function renderSpecs(target: string, options: RenderOptions): Promise<string[]> {
  const specFiles = collectSpecFiles(target);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-works-photo-pattern-"));
  const profileDir = path.join(tempDir, "chrome-profile");
  const chromeBin = options.htmlOnly ? "" : findHeadlessChrome();
  const toJpeg = options.htmlOnly ? undefined : createJpegConverter();
  const written: string[] = [];

  try {
    for (const specFile of specFiles) {
      const spec = JSON.parse(fs.readFileSync(specFile, "utf8")) as DiagramSpec;
      const outPath = resolveOutputPath(spec, options.outDir);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      const html = buildDiagramHtml(spec);

      if (options.htmlOnly) {
        const htmlOut = outPath.replace(/\.jpe?g$/i, ".html");
        fs.writeFileSync(htmlOut, html, "utf8");
        written.push(htmlOut);
        continue;
      }

      const stem = path.basename(specFile, ".json");
      const htmlPath = path.join(tempDir, `${stem}.html`);
      const pngPath = path.join(tempDir, `${stem}.png`);
      fs.writeFileSync(htmlPath, html, "utf8");
      execFileSync(chromeBin, chromeArgs(chromeBin, profileDir, pngPath, htmlPath), { stdio: "pipe" });
      await toJpeg?.(pngPath, outPath);
      written.push(outPath);
    }
  } finally {
    fs.rmSync(tempDir, { force: true, recursive: true });
  }
  return written;
}

function parseCliArgs(argv: string[]): { options: RenderOptions; target: string } {
  let target = "";
  let outDir: string | undefined;
  let htmlOnly = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    if (arg === "--html-only") {
      htmlOnly = true;
    } else if (arg === "--out") {
      outDir = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith("-")) {
      target = arg;
    }
  }

  if (target.length === 0) {
    throw new Error("Usage: bun ai-tools/photo-pattern/render.ts <spec.json | dir> [--out <dir>] [--html-only]");
  }
  return { options: outDir === undefined ? { htmlOnly } : { htmlOnly, outDir }, target };
}

/** CLI entrypoint for rendering photo pattern JSON specs. */
export async function runCli(argv: string[] = process.argv.slice(2)): Promise<void> {
  const { options, target } = parseCliArgs(argv);
  const files = await renderSpecs(target, options);
  for (const file of files) console.log(`Rendered: ${file}`);
}

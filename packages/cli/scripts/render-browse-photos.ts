import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { formatLanguageList, renderScreen } from "../src/browse-model.js";
import type { BrowseState, ScreenSize } from "../src/browse-model.js";
import { createPaint } from "../src/browse-style.js";
import { createBrowsePhotoFixture } from "./fixture.js";
import type { BrowsePhotoFixture } from "./fixture.js";
import { ansiToHtml, buildTerminalHtml, highlightJson } from "./template.js";
import type { ShotSpec } from "./template.js";

interface SharpInstance {
  jpeg(options: { chromaSubsampling: string; progressive: boolean; quality: number }): SharpInstance;
  toFile(filePath: string): Promise<unknown>;
}

type SharpFactory = (input: string) => SharpInstance;

interface TuiShotConfig {
  badge: string;
  filename: string;
  fontSizePx: number;
  lineHeight: number;
  size: ScreenSize;
  state: BrowseState;
  windowHeightPx: number;
}

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const OUTPUT_DIR = path.join(REPO_ROOT, "documentation/src/assets/i18n-works/browse");

const TUI_SHOTS: readonly TuiShotConfig[] = [
  {
    badge: "Language List",
    filename: "languages.jpg",
    fontSizePx: 19.5,
    lineHeight: 1.62,
    size: { height: 22, width: 108 },
    state: { selected: 2, view: "languages" },
    windowHeightPx: 590,
  },
  {
    badge: "Compare · Details",
    filename: "compare.jpg",
    fontSizePx: 17.5,
    lineHeight: 1.46,
    size: { height: 23, width: 122 },
    state: { left: 2, preview: true, right: 1, row: 1, view: "compare" },
    windowHeightPx: 676,
  },
  {
    badge: "Costs Report",
    filename: "costs.jpg",
    fontSizePx: 18.5,
    lineHeight: 1.44,
    size: { height: 21, width: 112 },
    state: { row: 0, selected: 2, view: "costs" },
    windowHeightPx: 668,
  },
  {
    badge: "Confirm Action",
    filename: "force-translate.jpg",
    fontSizePx: 19.5,
    lineHeight: 1.62,
    size: { height: 22, width: 108 },
    state: { selected: 2, view: "force-translate" },
    windowHeightPx: 590,
  },
];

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
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs
    .readdirSync(cacheDir)
    .filter((name) => name.startsWith(prefix))
    .toSorted()
    .toReversed();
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
  throw new Error(
    "Could not find a headless Chromium binary (Playwright cache or system Chrome/Chromium/Edge). Set CHROME_BIN to a Chromium binary.",
  );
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
    "--window-size=1344,756",
    `--screenshot=${pngPath}`,
    pathToFileURL(htmlPath).href,
  ];
}

function buildShots(fixture: BrowsePhotoFixture): ShotSpec[] {
  const paint = createPaint(true);
  const { costs, inspector, jsonPreview, languages, notice, report } = fixture;
  const prompt = '<span class="prompt-user">~/my-app</span> <span class="prompt-sym">$</span> ';
  const listHtml = [
    `${prompt}<span class="prompt-cmd">npx i18n-works browse --list</span>`,
    ansiToHtml(formatLanguageList(languages, "en", report, paint).join("\n")),
    "",
    `${prompt}<span class="prompt-cmd">npx i18n-works browse --list --json</span>`,
    highlightJson(jsonPreview),
    `${prompt}<span style="background:#7ab3f0;color:#0e141d"> </span>`,
  ].join("\n");

  const tuiSpecs = TUI_SHOTS.map(
    ({ badge, filename, fontSizePx, lineHeight, size, state, windowHeightPx }): ShotSpec => ({
      badge,
      contentHtml: ansiToHtml(
        renderScreen(state, languages, "en", size, paint, inspector, notice, report, undefined, costs),
      ),
      filename,
      fontSizePx,
      lineHeight,
      windowHeightPx,
      windowTitle: "npx i18n-works browse — ~/my-app",
    }),
  );

  return [
    ...tuiSpecs,
    {
      badge: "CI · --list",
      contentHtml: listHtml,
      filename: "list-ci.jpg",
      fontSizePx: 18,
      lineHeight: 1.48,
      windowHeightPx: 676,
      windowTitle: "zsh — ~/my-app",
    },
  ];
}

type ConvertToJpeg = (pngPath: string, outPath: string) => Promise<void>;

function createJpegConverter(): ConvertToJpeg {
  const docsPackage = path.join(REPO_ROOT, "documentation/package.json");
  try {
    const docsRequire = createRequire(docsPackage);
    const sharp = docsRequire("sharp") as SharpFactory;
    return async (pngPath: string, outPath: string): Promise<void> => {
      await sharp(pngPath).jpeg({ chromaSubsampling: "4:4:4", progressive: true, quality: 94 }).toFile(outPath);
    };
  } catch {
    // When Bun and Node run different CPU architectures (for example arm64 Bun with x64 sharp), delegate to Node.
    const sharpEntry = createRequire(docsPackage).resolve("sharp");
    const script =
      "const sharp = require(process.argv[1]); sharp(process.argv[2]).jpeg({ chromaSubsampling: '4:4:4', progressive: true, quality: 94 }).toFile(process.argv[3]).catch((e) => { console.error(e); process.exit(1); });";
    return (pngPath: string, outPath: string): Promise<void> => {
      execFileSync("node", ["-e", script, sharpEntry, pngPath, outPath], { stdio: "inherit" });
      return Promise.resolve();
    };
  }
}

/** Regenerates the `browse` CLI terminal screenshots under `documentation/src/assets/i18n-works/browse/`. */
export async function renderBrowsePhotos(): Promise<string[]> {
  const chromeBin = findHeadlessChrome();
  const toJpeg = createJpegConverter();
  const shots = buildShots(createBrowsePhotoFixture(process.cwd()));
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-works-browse-photos-"));
  const profileDir = path.join(tempDir, "chrome-profile");
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const written: string[] = [];
  try {
    for (const shot of shots) {
      const htmlPath = path.join(tempDir, `${shot.filename}.html`);
      const pngPath = path.join(tempDir, `${shot.filename}.png`);
      const outPath = path.join(OUTPUT_DIR, shot.filename);
      fs.writeFileSync(htmlPath, buildTerminalHtml(shot), "utf8");
      execFileSync(chromeBin, chromeArgs(chromeBin, profileDir, pngPath, htmlPath), { stdio: "pipe" });
      await toJpeg(pngPath, outPath);
      written.push(outPath);
    }
  } finally {
    fs.rmSync(tempDir, { force: true, recursive: true });
  }
  return written;
}

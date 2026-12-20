import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { collectTranslatableStrings, translateDiagramSpec } from "./i18n.js";
import { INSTALL_BUNDLER_SPECS } from "./specs-install-bundlers.js";
import { INSTALL_FRAMEWORK_SPECS } from "./specs-install-frameworks.js";
import { ROOT_SPECS_A } from "./specs-root-a.js";
import { ROOT_SPECS_B } from "./specs-root-b.js";
import { ROOT_SPECS_C } from "./specs-root-c.js";
import { ROOT_SPECS_D } from "./specs-root-d.js";
import { ROOT_SPECS_E } from "./specs-root-e.js";
import { buildDiagramHtml } from "./template.js";
import type { DiagramSpec } from "./template.js";

interface SharpInstance {
  jpeg(options: { chromaSubsampling: string; progressive: boolean; quality: number }): SharpInstance;
  toFile(filePath: string): Promise<unknown>;
}

type SharpFactory = (input: string) => SharpInstance;
type ConvertToJpeg = (pngPath: string, outPath: string) => Promise<void>;

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const OUTPUT_DIR = path.join(REPO_ROOT, "documentation/src/assets/i18n-works");
const LOCALIZED_OUTPUT_DIR = path.join(OUTPUT_DIR, "localized");
const LOCALES_DIR = path.join(REPO_ROOT, "documentation/.i18n-works/locales");
const LOGO_PATH = path.join(OUTPUT_DIR, "logo.svg");
const STRINGS_FILE = path.join(REPO_ROOT, "documentation/src/lib/diagram-strings.ts");
const SOURCE_LOCALE = "en";

const ALL_DIAGRAM_SPECS: readonly DiagramSpec[] = [
  ...ROOT_SPECS_A,
  ...ROOT_SPECS_B,
  ...ROOT_SPECS_C,
  ...ROOT_SPECS_D,
  ...ROOT_SPECS_E,
  ...INSTALL_FRAMEWORK_SPECS,
  ...INSTALL_BUNDLER_SPECS,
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

function loadLocaleMap(locale: string): Map<string, string> {
  const filePath = path.join(LOCALES_DIR, `${locale}.json`);
  const map = new Map<string, string>();
  if (!fs.existsSync(filePath)) return map;
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as {
    messages?: Record<string, string>;
    sources?: Record<string, string>;
  };
  for (const [id, source] of Object.entries(raw.sources ?? {})) {
    const translated = raw.messages?.[id];
    if (typeof translated === "string" && translated.length > 0) {
      map.set(source, translated);
    }
  }
  return map;
}

function listAvailableLocales(): string[] {
  if (!fs.existsSync(LOCALES_DIR)) return [SOURCE_LOCALE];
  const locales = fs
    .readdirSync(LOCALES_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .toSorted();
  return [SOURCE_LOCALE, ...locales.filter((locale) => locale !== SOURCE_LOCALE)];
}

/** Writes `documentation/src/lib/diagram-strings.ts` with `t()` calls for `i18n-works` extraction. */
export function writeDiagramStringsFile(): string {
  const strings = collectTranslatableStrings(ALL_DIAGRAM_SPECS);
  const lines = [
    "// Generated by `bun run docs:diagram-strings`. Do not edit by hand.",
    "// Scanned by `i18n-works` so diagram text is extracted and translated during `dev`/`build`.",
    'import { t } from "virtual:i18n-works";',
    "",
    "export const DIAGRAM_STRINGS = [",
    ...strings.map((value) => `  t(${JSON.stringify(value)}),`),
    "] as const;",
    "",
  ];
  fs.writeFileSync(STRINGS_FILE, lines.join("\n"), "utf8");
  return STRINGS_FILE;
}

export interface RenderDocsPhotosOptions {
  allLocales?: boolean;
  filters?: readonly string[];
  includeBrowse?: boolean;
  includeDiagrams?: boolean;
  locales?: readonly string[];
}

/** Regenerates documentation diagram JPEGs (and optionally localized variants & `browse` screenshots). */
export async function renderDocsPhotos(options: RenderDocsPhotosOptions = {}): Promise<string[]> {
  const includeDiagrams = options.includeDiagrams ?? true;
  const includeBrowse = options.includeBrowse ?? true;
  const filters = options.filters ?? [];
  const written: string[] = [];

  if (includeDiagrams) {
    const chromeBin = findHeadlessChrome();
    const toJpeg = createJpegConverter();
    const logoSvg = fs.readFileSync(LOGO_PATH, "utf8");
    const specs =
      filters.length === 0
        ? ALL_DIAGRAM_SPECS
        : ALL_DIAGRAM_SPECS.filter((spec) => filters.some((filter) => spec.filename.includes(filter)));
    const targetLocales = options.allLocales === true ? listAvailableLocales() : (options.locales ?? [SOURCE_LOCALE]);

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-works-docs-photos-"));
    const profileDir = path.join(tempDir, "chrome-profile");

    try {
      for (const locale of targetLocales) {
        const isSource = locale === SOURCE_LOCALE;
        const localeMap = isSource ? new Map<string, string>() : loadLocaleMap(locale);
        const tr = (text: string): string => localeMap.get(text) ?? text;
        const outBase = isSource ? OUTPUT_DIR : path.join(LOCALIZED_OUTPUT_DIR, locale);

        for (const spec of specs) {
          const localizedSpec = isSource ? spec : translateDiagramSpec(spec, tr);
          const safeName = `${locale}__${spec.filename.replaceAll("/", "__")}`;
          const htmlPath = path.join(tempDir, `${safeName}.html`);
          const pngPath = path.join(tempDir, `${safeName}.png`);
          const outPath = path.join(outBase, spec.filename);
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(htmlPath, buildDiagramHtml(localizedSpec, logoSvg), "utf8");
          execFileSync(chromeBin, chromeArgs(chromeBin, profileDir, pngPath, htmlPath), { stdio: "pipe" });
          await toJpeg(pngPath, outPath);
          written.push(outPath);
        }
      }
    } finally {
      fs.rmSync(tempDir, { force: true, recursive: true });
    }
  }

  if (includeBrowse && filters.length === 0) {
    execFileSync("bun", ["run", "docs:browse-photos"], { cwd: REPO_ROOT, stdio: "inherit" });
  }

  return written;
}

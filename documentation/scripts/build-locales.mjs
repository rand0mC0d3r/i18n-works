import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LOCALES, SOURCE_LOCALE } from "../src/lib/i18n-locales.mjs";
import { generateDocumentationSitemap } from "./generate-sitemap.mjs";

const docsRoot = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = path.resolve(docsRoot, "..");
const distRoot = path.join(docsRoot, "dist");
const sourceStagingDir = path.join(docsRoot, ".dist-en");
const astroBin = path.join(docsRoot, "node_modules", "astro", "bin", "astro.mjs");
const sourceI18nDir = path.join(docsRoot, ".i18n-works");
const localeBuildsDir = path.join(sourceI18nDir, "locale-builds");

const REQUIRED_WORKSPACE_ARTIFACTS = [
  "packages/i18n-works/dist/vite.js",
  "packages/astro/dist/index.js",
  "packages/build/dist/index.js",
  "packages/cli/dist/index.js",
  "packages/compiler/dist/index.js",
  "packages/core/dist/index.js",
  "packages/providers/dist/index.js",
  "packages/runtime/dist/index.js",
  "packages/unplugin/dist/index.js",
];

function ensureWorkspacePackagesBuilt() {
  const missing = REQUIRED_WORKSPACE_ARTIFACTS.filter((relPath) => !existsSync(path.join(repoRoot, relPath)));
  if (missing.length === 0) {
    return;
  }
  console.log(`[docs] Missing workspace build artifacts (${missing[0]}). Building workspace packages...`);
  const result =
    process.platform === "win32"
      ? spawnSync('pnpm --filter "./packages/*" build', {
          cwd: repoRoot,
          stdio: "inherit",
          shell: true,
        })
      : spawnSync("pnpm", ["--filter", "./packages/*", "build"], {
          cwd: repoRoot,
          stdio: "inherit",
        });
  if (result.error) {
    console.error(`[docs] Failed to run pnpm to build workspace packages: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

process.on("exit", () => {
  rmSync(localeBuildsDir, { force: true, recursive: true });
  rmSync(sourceStagingDir, { force: true, recursive: true });
});

function prepareLocaleI18nDirectory(locale) {
  const targetDir = path.join(localeBuildsDir, locale);
  const targetLocalesDir = path.join(targetDir, "locales");
  rmSync(targetDir, { force: true, recursive: true });
  mkdirSync(targetLocalesDir, { recursive: true });
  cpSync(path.join(sourceI18nDir, "registry.json"), path.join(targetDir, "registry.json"));
  const neededLocales = locale === SOURCE_LOCALE ? [SOURCE_LOCALE] : [SOURCE_LOCALE, locale];
  for (const code of neededLocales) {
    const file = path.join(sourceI18nDir, "locales", `${code}.json`);
    if (existsSync(file)) {
      cpSync(file, path.join(targetLocalesDir, `${code}.json`));
    }
  }
  return path.relative(docsRoot, targetDir);
}

// Parse optional --concurrency=<n> flag and locale arguments.
let concurrencyArg;
/** @type {string[]} */
const requested = [];
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--concurrency=")) {
    concurrencyArg = Number.parseInt(arg.slice("--concurrency=".length), 10);
  } else {
    requested.push(arg);
  }
}

// Build the source locale first because Astro clears dist/ for its output directory,
// then build each additional locale into its own dist/<locale>/ subdirectory in parallel.
const orderedLocales = [SOURCE_LOCALE, ...LOCALES.filter((locale) => locale !== SOURCE_LOCALE)];
const targets = requested.length > 0 ? requested : orderedLocales;

for (const locale of targets) {
  if (!LOCALES.includes(locale)) {
    console.error(`Unknown locale "${locale}". Expected one of: ${LOCALES.join(", ")}`);
    process.exit(1);
  }
}

const envConcurrency = process.env.DOCS_BUILD_CONCURRENCY
  ? Number.parseInt(process.env.DOCS_BUILD_CONCURRENCY, 10)
  : undefined;
const defaultConcurrency = Math.max(1, Math.min(4, os.availableParallelism() - 1));
const parsedConcurrency = concurrencyArg ?? envConcurrency ?? defaultConcurrency;
const concurrency =
  Number.isFinite(parsedConcurrency) && parsedConcurrency > 0 ? parsedConcurrency : defaultConcurrency;

/**
 * Runs `astro build` directly for a single locale without the `bun run` wrapper or `shell: true`.
 *
 * @param {string} locale
 * @param {{ stream: boolean; outDir?: string }} options
 * @returns {Promise<{ locale: string; durationMs: number; status: number }>}
 */
function buildLocale(locale, { stream, outDir }) {
  const i18nDirectory = prepareLocaleI18nDirectory(locale);
  const startedAt = performance.now();
  return new Promise((resolve) => {
    /** @type {string[]} */
    const chunks = [];
    const child = spawn(process.execPath, [astroBin, "build"], {
      cwd: docsRoot,
      stdio: stream ? "inherit" : ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        I18N_WORKS_LOCALE: locale,
        I18N_WORKS_DIRECTORY: i18nDirectory,
        ...(outDir ? { DOCS_OUT_DIR: outDir } : {}),
        DOCS_SKIP_SITEMAP: "1",
        ASTRO_TELEMETRY_DISABLED: process.env.ASTRO_TELEMETRY_DISABLED ?? "1",
      },
    });
    if (!stream) {
      child.stdout?.on("data", (data) => chunks.push(data.toString()));
      child.stderr?.on("data", (data) => chunks.push(data.toString()));
    }
    child.on("close", (code) => {
      const status = code ?? 1;
      const durationMs = Math.round(performance.now() - startedAt);
      if (status !== 0 && !stream && chunks.length > 0) {
        process.stderr.write(`\n[docs] Failed output for locale "${locale}":\n${chunks.join("")}\n`);
      }
      resolve({ locale, durationMs, status });
    });
    child.on("error", (err) => {
      const durationMs = Math.round(performance.now() - startedAt);
      process.stderr.write(`\n[docs] Failed to spawn build for locale "${locale}": ${err.message}\n`);
      resolve({ locale, durationMs, status: 1 });
    });
  });
}

function mergeSourceStagingIntoDist() {
  mkdirSync(distRoot, { recursive: true });
  for (const entry of readdirSync(sourceStagingDir)) {
    const src = path.join(sourceStagingDir, entry);
    const dest = path.join(distRoot, entry);
    rmSync(dest, { force: true, recursive: true });
    renameSync(src, dest);
  }
  rmSync(sourceStagingDir, { force: true, recursive: true });
}

const totalStartedAt = performance.now();
const hasSourceLocale = targets.includes(SOURCE_LOCALE);
const stageSourceLocale = hasSourceLocale && targets.length > 1;

ensureWorkspacePackagesBuilt();

if (stageSourceLocale) {
  rmSync(distRoot, { force: true, recursive: true });
  mkdirSync(distRoot, { recursive: true });
  rmSync(sourceStagingDir, { force: true, recursive: true });
}

if (targets.length === 1) {
  const onlyLocale = targets[0];
  console.log(`\n[docs] Building locale "${onlyLocale}"...`);
  const result = await buildLocale(onlyLocale, { stream: true });
  if (result.status !== 0) {
    process.exit(result.status);
  }
  console.log(`[docs] Built "${onlyLocale}" in ${(result.durationMs / 1000).toFixed(2)}s`);
} else {
  const workers = Math.min(concurrency, targets.length);
  console.log(`\n[docs] Building ${targets.length} locale(s) with concurrency ${workers}: ${targets.join(", ")}`);
  let nextIndex = 0;
  let failedStatus = 0;
  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (nextIndex < targets.length && failedStatus === 0) {
        const locale = targets[nextIndex];
        nextIndex += 1;
        const result = await buildLocale(locale, {
          stream: workers === 1,
          outDir: stageSourceLocale && locale === SOURCE_LOCALE ? path.relative(docsRoot, sourceStagingDir) : undefined,
        });
        if (result.status !== 0) {
          failedStatus = result.status;
          return;
        }
        console.log(`[docs] Built "${result.locale}" in ${(result.durationMs / 1000).toFixed(2)}s`);
      }
    }),
  );
  if (failedStatus !== 0) {
    process.exit(failedStatus);
  }
  if (stageSourceLocale) {
    mergeSourceStagingIntoDist();
  }
}

const sitemapSourceDir = hasSourceLocale ? distRoot : path.join(distRoot, targets[0]);
const sitemapResult = await generateDocumentationSitemap({
  outputDirs: [distRoot],
  distRoot: sitemapSourceDir,
});
console.log(
  `[docs] Generated sitemap-index.xml and ${sitemapResult.localeCount} locale sitemaps (${sitemapResult.routeCount} routes, ${sitemapResult.urlCount} URLs) in dist/.`,
);

const totalSeconds = ((performance.now() - totalStartedAt) / 1000).toFixed(2);
console.log(`\n[docs] Built ${targets.length} locale(s) in ${totalSeconds}s: ${targets.join(", ")}`);

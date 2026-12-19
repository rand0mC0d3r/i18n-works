// @ts-check
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { LOCALES, SOURCE_LOCALE, toBcp47Locale } from "../src/lib/i18n-locales.mjs";

const EXCLUDED_DIRS = new Set(["_astro", "pagefind", "previews"]);
const EXCLUDED_ROUTES = new Set(["/404/", "/404.html/"]);

/**
 * Escapes special XML characters for safe inclusion in text nodes and attribute values.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Maps repository locale codes to valid BCP 47 `hreflang` values.
 *
 * @param {string} locale
 * @returns {string}
 */
export function toHreflang(locale) {
  return toBcp47Locale(locale);
}

/**
 * Normalizes a route pathname to start and end with `/`.
 *
 * @param {string} pathname
 * @returns {string}
 */
function normalizeRoutePath(pathname) {
  const cleaned = pathname.replace(/^\/+|\/+$/g, "");
  return cleaned ? `/${cleaned}/` : "/";
}

/**
 * Builds the absolute URL for a documentation page in the given locale.
 *
 * @param {string} siteUrl
 * @param {string} rootBase
 * @param {string} locale
 * @param {string} sourceLocale
 * @param {string} routePath
 * @returns {string}
 */
function buildPageUrl(siteUrl, rootBase, locale, sourceLocale, routePath) {
  const origin = siteUrl.replace(/\/+$/, "");
  const base = rootBase.replace(/\/+$/, "");
  const localePrefix = locale === sourceLocale ? "" : `/${locale}`;
  return `${origin}${base}${localePrefix}${routePath}`;
}

/**
 * Resolves the canonical site origin and base prefix for the active deployment environment.
 *
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ siteUrl: string; rootBase: string }}
 */
export function resolveSiteTarget(env = process.env) {
  const isVercel = env.VERCEL === "1";
  return {
    siteUrl: isVercel ? "https://www.i18n-works.com" : "https://rand0mc0d3r.github.io",
    rootBase: isVercel ? "" : "/i18n-works",
  };
}

/**
 * Collects documentation route paths by scanning `index.html` files inside the source locale output directory.
 *
 * @param {string} distRoot
 * @param {readonly string[]} locales
 * @param {string} sourceLocale
 * @returns {Promise<string[]>}
 */
async function discoverRoutesFromDist(distRoot, locales, sourceLocale) {
  const nonSourceLocales = new Set(locales.filter((locale) => locale !== sourceLocale));
  /** @type {Set<string>} */
  const routes = new Set();

  /**
   * @param {string} currentDir
   * @param {string} relativeDir
   */
  async function walk(currentDir, relativeDir) {
    const entries = await readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (relativeDir === "" && (nonSourceLocales.has(entry.name) || EXCLUDED_DIRS.has(entry.name))) {
          continue;
        }
        const nextRelative = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
        await walk(path.join(currentDir, entry.name), nextRelative);
      } else if (entry.name === "index.html") {
        const routePath = normalizeRoutePath(relativeDir);
        if (!EXCLUDED_ROUTES.has(routePath)) {
          routes.add(routePath);
        }
      }
    }
  }

  await walk(distRoot, "");
  return [...routes].sort((a, b) => a.localeCompare(b));
}

/**
 * Renders the XML urlset sitemap for a single locale, including `xhtml:link` alternates for every locale.
 *
 * @param {{
 *   routes: readonly string[];
 *   locale: string;
 *   locales: readonly string[];
 *   sourceLocale: string;
 *   siteUrl: string;
 *   rootBase: string;
 * }} options
 * @returns {string}
 */
function renderLocaleSitemap({ routes, locale, locales, sourceLocale, siteUrl, rootBase }) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];

  for (const routePath of routes) {
    const loc = buildPageUrl(siteUrl, rootBase, locale, sourceLocale, routePath);
    const defaultHref = buildPageUrl(siteUrl, rootBase, sourceLocale, sourceLocale, routePath);
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(loc)}</loc>`);
    for (const altLocale of locales) {
      const altHref = buildPageUrl(siteUrl, rootBase, altLocale, sourceLocale, routePath);
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(toHreflang(altLocale))}" href="${escapeXml(altHref)}"/>`,
      );
    }
    lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultHref)}"/>`);
    lines.push("  </url>");
  }

  lines.push("</urlset>", "");
  return lines.join("\n");
}

/**
 * Renders `sitemap-index.xml` referencing each locale sitemap file.
 *
 * @param {{
 *   locales: readonly string[];
 *   siteUrl: string;
 *   rootBase: string;
 * }} options
 * @returns {string}
 */
function renderSitemapIndex({ locales, siteUrl, rootBase }) {
  const origin = siteUrl.replace(/\/+$/, "");
  const base = rootBase.replace(/\/+$/, "");
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const locale of locales) {
    const sitemapLoc = `${origin}${base}/sitemap-${locale}.xml`;
    lines.push("  <sitemap>");
    lines.push(`    <loc>${escapeXml(sitemapLoc)}</loc>`);
    lines.push("  </sitemap>");
  }

  lines.push("</sitemapindex>", "");
  return lines.join("\n");
}

/**
 * Generates `sitemap-index.xml` and one `sitemap-<locale>.xml` per configured locale in every target directory. Every
 * URL entry includes self-referencing and cross-locale `xhtml:link` alternate references plus `x-default`.
 *
 * @param {{
 *   outputDirs: readonly string[];
 *   distRoot?: string;
 *   siteUrl?: string;
 *   rootBase?: string;
 *   locales?: readonly string[];
 *   sourceLocale?: string;
 *   routes?: readonly string[];
 * }} options
 * @returns {Promise<{ routeCount: number; localeCount: number; urlCount: number; files: string[] }>}
 */
export async function generateDocumentationSitemap({
  outputDirs,
  distRoot,
  siteUrl,
  rootBase,
  locales = LOCALES,
  sourceLocale = SOURCE_LOCALE,
  routes,
}) {
  const target = resolveSiteTarget();
  const resolvedSiteUrl = siteUrl ?? target.siteUrl;
  const resolvedRootBase = rootBase ?? target.rootBase;

  const routeSourceDir = distRoot ?? outputDirs[0];
  const normalizedRoutes = routes
    ? [...new Set(routes.map(normalizeRoutePath).filter((route) => !EXCLUDED_ROUTES.has(route)))].sort((a, b) =>
        a.localeCompare(b),
      )
    : await discoverRoutesFromDist(routeSourceDir, locales, sourceLocale);

  /** @type {string[]} */
  const files = [];
  const localeSitemaps = locales.map((locale) => ({
    fileName: `sitemap-${locale}.xml`,
    xml: renderLocaleSitemap({
      routes: normalizedRoutes,
      locale,
      locales,
      sourceLocale,
      siteUrl: resolvedSiteUrl,
      rootBase: resolvedRootBase,
    }),
  }));
  const indexXml = renderSitemapIndex({
    locales,
    siteUrl: resolvedSiteUrl,
    rootBase: resolvedRootBase,
  });

  for (const outputDir of outputDirs) {
    await mkdir(outputDir, { recursive: true });
    for (const { fileName, xml } of localeSitemaps) {
      const outputPath = path.join(outputDir, fileName);
      await writeFile(outputPath, xml, "utf8");
      files.push(outputPath);
    }
    const indexPath = path.join(outputDir, "sitemap-index.xml");
    await writeFile(indexPath, indexXml, "utf8");
    files.push(indexPath);
  }

  return {
    routeCount: normalizedRoutes.length,
    localeCount: locales.length,
    urlCount: normalizedRoutes.length * locales.length,
    files,
  };
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const distRoot = fileURLToPath(new URL("../dist", import.meta.url));
  const publicDir = fileURLToPath(new URL("../public", import.meta.url));
  const result = await generateDocumentationSitemap({
    outputDirs: [publicDir, distRoot],
    distRoot,
  });
  console.log(
    `[sitemap] Generated ${result.localeCount} locale sitemaps (${result.routeCount} routes, ${result.urlCount} URLs) in ${publicDir} and ${distRoot}`,
  );
}

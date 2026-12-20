// @ts-check
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { satteri } from "@astrojs/markdown-satteri";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { defineConfig } from "astro/config";
import i18nWorks from "i18n-works/vite";

import { generateDocumentationSitemap, resolveSiteTarget } from "./scripts/generate-sitemap.mjs";
import { LOCALES, SOURCE_LOCALE, toBcp47Locale } from "./src/lib/i18n-locales.mjs";
import { satteriLightboxImagesPlugin } from "./src/lib/satteri-lightbox-images.mjs";

const { siteUrl, rootBase } = resolveSiteTarget();
const activeLocale = process.env.I18N_WORKS_LOCALE || SOURCE_LOCALE;
if (!LOCALES.includes(activeLocale)) {
  throw new Error(`Unknown I18N_WORKS_LOCALE "${activeLocale}". Expected one of: ${LOCALES.join(", ")}`);
}
const isSourceLocale = activeLocale === SOURCE_LOCALE;
const basePrefix = isSourceLocale ? rootBase : `${rootBase}/${activeLocale}`;
const outDir = isSourceLocale ? "./dist" : `./dist/${activeLocale}`;
const htmlLang = toBcp47Locale(activeLocale);
const socialImageUrl = `${siteUrl}${rootBase}/social-card.svg`;

const PREVIEW_TEXT_EXTENSIONS = new Set([".css", ".html", ".js", ".json", ".mjs"]);

const STATIC_MIME_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "application/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".mjs", "application/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".wasm", "application/wasm"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
  [".xml", "application/xml; charset=utf-8"],
]);

/**
 * Serves built non-source locale editions from `dist/<locale>/` during `astro dev` so the locale switcher works locally
 * without returning 404.
 *
 * @returns {import("astro").AstroIntegration}
 */
function serveBuiltLocalesInDev() {
  const nonSourceLocales = LOCALES.filter((locale) => locale !== SOURCE_LOCALE);
  const distRoot = fileURLToPath(new URL("./dist", import.meta.url));
  return {
    name: "serve-built-locales-in-dev",
    hooks: {
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url?.split("?")[0];
          if (!url) {
            next();
            return;
          }
          for (const locale of nonSourceLocales) {
            const prefix = `${rootBase}/${locale}`;
            if (url === prefix) {
              res.writeHead(302, { Location: `${prefix}/` });
              res.end();
              return;
            }
            if (!url.startsWith(`${prefix}/`)) {
              continue;
            }
            let relPath;
            try {
              relPath = decodeURIComponent(url.slice(prefix.length + 1));
            } catch {
              next();
              return;
            }
            const localeRoot = path.join(distRoot, locale);
            let filePath = path.resolve(localeRoot, relPath);
            if (filePath !== localeRoot && !filePath.startsWith(`${localeRoot}${path.sep}`)) {
              next();
              return;
            }
            try {
              const info = await stat(filePath);
              if (info.isDirectory()) {
                filePath = path.join(filePath, "index.html");
              }
              const data = await readFile(filePath);
              const ext = path.extname(filePath).toLowerCase();
              res.setHeader("Content-Type", STATIC_MIME_TYPES.get(ext) ?? "application/octet-stream");
              res.end(data);
              return;
            } catch {
              next();
              return;
            }
          }
          next();
        });
      },
    },
  };
}

/**
 * Serves `public/previews/<key>/index.html` for `/previews/<key>/` requests in `astro dev` before Starlight's catch-all
 * route intercepts them as missing doc pages.
 *
 * @returns {import("astro").AstroIntegration}
 */
function servePreviewIndexInDev() {
  return {
    name: "serve-preview-index-in-dev",
    hooks: {
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url?.split("?")[0];
          const prefix = `${basePrefix}/previews/`;
          if (!url?.startsWith(prefix)) {
            next();
            return;
          }
          const rest = url.slice(prefix.length);
          const match = /^([a-z0-9-]+)\/?$/.exec(rest);
          if (!match) {
            next();
            return;
          }
          if (!rest.endsWith("/")) {
            res.writeHead(302, { Location: `${url}/` });
            res.end();
            return;
          }
          const indexPath = path.join(
            fileURLToPath(new URL("./public/previews", import.meta.url)),
            match[1],
            "index.html",
          );
          try {
            let html = await readFile(indexPath, "utf8");
            if (basePrefix !== "/i18n-works") {
              html = html.replaceAll("/i18n-works/previews", `${basePrefix}/previews`);
            }
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(html);
          } catch {
            next();
          }
        });
      },
    },
  };
}

/**
 * Rewrites hardcoded `/i18n-works/previews` base paths in built static previews when the active build base differs from
 * `/i18n-works` (on Vercel or for non-source locale builds).
 *
 * @param {string} targetBase
 * @returns {import("astro").AstroIntegration}
 */
function rewritePreviewBase(targetBase) {
  return {
    name: "rewrite-preview-base",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const previewsDir = path.join(fileURLToPath(dir), "previews");
        const stack = [previewsDir];
        while (stack.length > 0) {
          const current = stack.pop();
          if (!current) continue;
          const entries = await readdir(current, { withFileTypes: true });
          for (const entry of entries) {
            const fullPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
              stack.push(fullPath);
            } else if (PREVIEW_TEXT_EXTENSIONS.has(path.extname(entry.name))) {
              const content = await readFile(fullPath, "utf8");
              if (content.includes("/i18n-works/previews")) {
                await writeFile(fullPath, content.replaceAll("/i18n-works/previews", `${targetBase}/previews`), "utf8");
              }
            }
          }
        }
      },
    },
  };
}

const LOCALIZED_IMAGES_VIRTUAL_ID = "virtual:i18n-works-localized-images";
const RESOLVED_LOCALIZED_IMAGES_VIRTUAL_ID = `\0${LOCALIZED_IMAGES_VIRTUAL_ID}`;

/**
 * Recursively collects `.jpg` files relative to `rootDir`, normalized to POSIX separators.
 *
 * @param {string} rootDir
 * @param {string} [prefix]
 * @returns {Promise<string[]>}
 */
async function collectJpgRelPaths(rootDir, prefix = "") {
  if (!existsSync(rootDir)) return [];
  const entries = await readdir(rootDir, { withFileTypes: true });
  /** @type {string[]} */
  const results = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectJpgRelPaths(full, rel)));
    } else if (entry.name.toLowerCase().endsWith(".jpg")) {
      results.push(rel);
    }
  }
  return results;
}

/**
 * Vite plugin exposing only the active locale's localized diagram images so Vite does not emit all 748 localized `.jpg`
 * files (127+ MB) into every locale build.
 *
 * @returns {import("vite").Plugin}
 */
function localizedImagesPlugin() {
  const assetsRoot = fileURLToPath(new URL("./src/assets/i18n-works", import.meta.url));
  return {
    name: "i18n-works-localized-images",
    resolveId(id) {
      if (id === LOCALIZED_IMAGES_VIRTUAL_ID) return RESOLVED_LOCALIZED_IMAGES_VIRTUAL_ID;
      return undefined;
    },
    async load(id) {
      if (id !== RESOLVED_LOCALIZED_IMAGES_VIRTUAL_ID) return undefined;
      if (isSourceLocale) {
        return "export const localizedByBaseSrc = new Map();\n";
      }
      const localeRoot = path.join(assetsRoot, "localized", activeLocale);
      const relPaths = await collectJpgRelPaths(localeRoot);
      /** @type {string[]} */
      const imports = [];
      /** @type {string[]} */
      const entries = [];
      let index = 0;
      for (const relPath of relPaths) {
        const basePath = path.join(assetsRoot, ...relPath.split("/"));
        const localizedPath = path.join(localeRoot, ...relPath.split("/"));
        if (!existsSync(basePath)) continue;
        const baseId = `base${index}`;
        const locId = `loc${index}`;
        imports.push(`import ${baseId} from ${JSON.stringify(basePath.replaceAll("\\", "/"))};`);
        imports.push(`import ${locId} from ${JSON.stringify(localizedPath.replaceAll("\\", "/"))};`);
        entries.push(`  [${baseId}.src, ${locId}],`);
        index += 1;
      }
      return `${imports.join("\n")}\nexport const localizedByBaseSrc = new Map([\n${entries.join("\n")}\n]);\n`;
    },
  };
}

/**
 * Suppresses Starlight's automatic `@astrojs/sitemap` integration (which Starlight skips when an integration with that
 * name is already registered) because this site generates custom multi-locale sitemaps.
 *
 * @returns {import("astro").AstroIntegration}
 */
function disableStarlightSitemap() {
  return {
    name: "@astrojs/sitemap",
    hooks: {},
  };
}

/**
 * Generates `sitemap-index.xml` and one `sitemap-<locale>.xml` for every configured locale in `dist/`. Runs once on the
 * source-locale build (unless skipped by `build-locales.mjs`, which runs it once after all locales finish) without
 * mutating `public/`.
 *
 * @returns {import("astro").AstroIntegration}
 */
function generateAllLocalesSitemap() {
  return {
    name: "generate-all-locales-sitemap",
    hooks: {
      "astro:build:done": async ({ dir, pages, logger }) => {
        if (!isSourceLocale || process.env.DOCS_SKIP_SITEMAP === "1") {
          return;
        }
        const outPath = fileURLToPath(dir);
        const distRoot = isSourceLocale ? outPath : path.resolve(outPath, "..");
        const routes = pages.map((page) => page.pathname);
        const result = await generateDocumentationSitemap({
          outputDirs: [distRoot],
          distRoot,
          siteUrl,
          rootBase,
          locales: LOCALES,
          sourceLocale: SOURCE_LOCALE,
          routes,
        });
        logger.info(
          `Generated sitemap-index.xml and ${result.localeCount} locale sitemaps (${result.routeCount} routes, ${result.urlCount} URLs) in dist/.`,
        );
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  base: basePrefix || "/",
  outDir,
  markdown: {
    processor: satteri({
      hastPlugins: [satteriLightboxImagesPlugin()],
    }),
  },
  integrations: [
    // Must come before starlight so Mermaid blocks are rendered.
    mermaid(),
    disableStarlightSitemap(),
    starlight({
      title: "i18n-works",
      favicon: "/favicon.svg",
      locales: {
        root: {
          label: htmlLang,
          lang: htmlLang,
        },
      },
      logo: {
        src: "./src/assets/i18n-works/logo.svg",
        alt: "i18n-works",
      },
      description:
        "AI-powered build-time and runtime localization for JavaScript applications, with stable message IDs and support for Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2, Turbopack and major frameworks.",
      head: [
        { tag: "meta", attrs: { name: "robots", content: "index, follow" } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
        { tag: "meta", attrs: { name: "twitter:image", content: socialImageUrl } },
        { tag: "meta", attrs: { name: "twitter:image:alt", content: "i18n-works documentation" } },
        { tag: "meta", attrs: { property: "og:image", content: socialImageUrl } },
        { tag: "meta", attrs: { property: "og:image:alt", content: "i18n-works localization engine" } },
        { tag: "meta", attrs: { name: "theme-color", content: "#111827" } },
        {
          tag: "script",
          attrs: { type: "application/ld+json" },
          content: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${siteUrl}/#website`,
                url: `${siteUrl}${basePrefix}/`,
                name: "i18n-works",
                description: "AI-powered build-time and runtime localization for JavaScript applications.",
              },
              {
                "@type": "SoftwareSourceCode",
                "@id": `${siteUrl}/#software`,
                name: "i18n-works",
                url: `${siteUrl}${basePrefix}/`,
                codeRepository: "https://github.com/rand0mC0d3r/i18n-works",
                programmingLanguage: ["JavaScript", "TypeScript"],
              },
            ],
          }),
        },
      ],
      customCss: ["./src/styles/custom.css"],
      routeMiddleware: "./src/route-middleware.ts",
      components: {
        Header: "./src/components/Header.astro",
        Hero: "./src/components/Hero.astro",
        MarkdownContent: "./src/components/MarkdownContent.astro",
        MobileMenuFooter: "./src/components/MobileMenuFooter.astro",
        PageTitle: "./src/components/PageTitle.astro",
        Sidebar: "./src/components/Sidebar.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
        ThemeProvider: "./src/components/ThemeProvider.astro",
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/rand0mC0d3r/i18n-works" }],
      sidebar: [
        {
          label: "Getting started",
          items: [
            { label: "Overview", slug: "getting-started/overview" },
            { label: "Installation", slug: "getting-started/installation" },
            { label: "Installation with AI", slug: "getting-started/installation-with-ai" },
            {
              label: "Install by framework",
              items: [
                { label: "AnalogJS", slug: "getting-started/installation/analog" },
                { label: "Astro", slug: "getting-started/installation/astro" },
                { label: "Next.js", slug: "getting-started/installation/next" },
                { label: "Plain TypeScript", slug: "getting-started/installation/typescript" },
                { label: "Preact", slug: "getting-started/installation/preact" },
                { label: "React", slug: "getting-started/installation/react" },
                { label: "React Router 8", slug: "getting-started/installation/react-router" },
                { label: "Solid", slug: "getting-started/installation/solid" },
                { label: "Svelte", slug: "getting-started/installation/svelte" },
                { label: "TanStack Start", slug: "getting-started/installation/tanstack-start" },
                { label: "Vue", slug: "getting-started/installation/vue" },
                { label: "Web Components", slug: "getting-started/installation/web-components" },
              ],
            },
            {
              label: "Install by bundler",
              items: [
                { label: "Vite", slug: "getting-started/installation/vite" },
                { label: "esbuild", slug: "getting-started/installation/esbuild" },
                { label: "Rollup", slug: "getting-started/installation/rollup" },
                { label: "webpack", slug: "getting-started/installation/webpack" },
                { label: "rspack", slug: "getting-started/installation/rspack" },
                { label: "Bun", slug: "getting-started/installation/bun" },
                { label: "Parcel 2", slug: "getting-started/installation/parcel" },
                { label: "Turbopack", slug: "getting-started/installation/turbopack" },
              ],
            },
            {
              label: "CMS integrations",
              items: [{ label: "WordPress REST", slug: "getting-started/installation/cms-wordpress" }],
            },
          ],
        },
        {
          label: "How it works",
          items: [
            { label: "Overview", slug: "how-it-works/overview" },
            { label: "Phase 0 - Writing strings", slug: "how-it-works/writing-strings" },
            { label: "Phase 1 - Extract and identify", slug: "how-it-works/extract-and-identify" },
            { label: "Phase 2 - Translate", slug: "how-it-works/translate" },
            { label: "Phase 3 - Transform", slug: "how-it-works/transform" },
            { label: "Dev server", slug: "how-it-works/dev-server" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Delivery modes", slug: "guides/delivery-modes" },
            { label: "CI builds per locale", slug: "guides/ci-builds" },
            { label: "Runtime locale switcher", slug: "guides/runtime-locale-switcher" },
            { label: "Locale groups", slug: "guides/locale-groups" },
            { label: "WordPress REST API", slug: "guides/wordpress-rest" },
          ],
        },
        {
          label: "API examples",
          items: [
            {
              label: "virtual:i18n-works",
              items: [
                { label: "t()", slug: "api/t" },
                { label: "tt()", slug: "api/tt" },
                { label: "tauto()", slug: "api/tauto" },
                { label: "locales", slug: "api/locales" },
                { label: "getLocale()", slug: "api/get-locale" },
                { label: "setLocale()", slug: "api/set-locale" },
                { label: "getVersion()", slug: "api/get-version" },
                { label: "subscribe()", slug: "api/subscribe" },
                { label: "resolveSupported()", slug: "api/resolve-supported" },
              ],
            },
            {
              label: "i18n-works/runtime",
              items: [
                { label: "tpick()", slug: "api/tpick" },
                { label: "formatMessage()", slug: "api/format-message" },
                { label: "formatAutoPluralMessage()", slug: "api/format-auto-plural-message" },
                { label: "createLocaleLoader()", slug: "api/create-locale-loader" },
                { label: "resolveLocale()", slug: "api/resolve-locale" },
                { label: "unwrapDefault()", slug: "api/unwrap-default" },
              ],
            },
          ],
        },
        {
          label: "Configuration",
          items: [
            { label: "Plugin options", slug: "configuration/plugin-options" },
            { label: "Configuration examples", slug: "configuration/examples" },
          ],
        },
        {
          label: "Providers",
          items: [
            { label: "Choosing a provider", slug: "providers/choosing-a-provider" },
            { label: "Provider options", slug: "providers/provider-options" },
            { label: "Multiple providers and fallback", slug: "providers/multiple-providers" },
            { label: "Custom providers", slug: "providers/custom-providers" },
          ],
        },
        {
          label: "Maintenance",
          items: [
            { label: "Orphans and retention", slug: "maintenance/orphans-and-retention" },
            { label: "Command-line tool", slug: "maintenance/cli" },
            { label: "Prune command", slug: "maintenance/prune-cli" },
            { label: "Browse command", slug: "maintenance/browse-cli" },
            { label: "Debugging", slug: "debugging" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "Reliability", slug: "reliability" },
            { label: "Upgrading", slug: "upgrading" },
            { label: "Packages", slug: "reference/packages" },
            { label: "Dist & bundle footprint", slug: "reference/dist-footprint" },
            { label: "Versioning and releases", slug: "reference/versioning" },
            { label: "Framework support", slug: "reference/framework-support" },
            { label: "Bundler matrix", slug: "reference/bundler-matrix" },
            { label: "Adapters", slug: "reference/adapters" },
            { label: "Version notes", slug: "reference/version-notes" },
            { label: "Known limitations", slug: "reference/known-limitations" },
            { label: "Design rules", slug: "reference/design-rules" },
            { label: "Comparison", slug: "reference/comparison" },
          ],
        },
        {
          label: "Contributing",
          items: [
            { label: "Monorepo architecture", slug: "contributing/monorepo-architecture" },
            { label: "Test coverage and release", slug: "contributing/test-coverage-and-release" },
          ],
        },
      ],
    }),
    serveBuiltLocalesInDev(),
    servePreviewIndexInDev(),
    ...(basePrefix !== "/i18n-works" ? [rewritePreviewBase(basePrefix)] : []),
    generateAllLocalesSitemap(),
  ],
  vite: {
    plugins: [i18nWorks(), localizedImagesPlugin()],
  },
});

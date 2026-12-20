import type { DiagramSpec } from "./template.js";

export const ROOT_SPECS_D: readonly DiagramSpec[] = [
  {
    badge: "Reliability",
    cardMinHeightPx: 150,
    cards: [
      {
        blocks: [{ kind: "note", text: "batchSize: 40 · concurrency: 4 · exponential backoff" }],
        icon: "layers",
        title: "Batching & Retries",
      },
      {
        blocks: [{ kind: "note", text: "Rejects missing/extra {vars}, invalid ICU & empty output" }],
        icon: "shield",
        title: "Placeholder Checks",
      },
      {
        blocks: [{ kind: "note", text: "Keeps valid batches · Falls back to source text" }],
        icon: "refresh",
        title: "Partial Failures",
      },
      {
        blocks: [{ kind: "note", text: "No truncated JSON · Backs up corrupt files safely" }],
        icon: "file",
        title: "Atomic Writes",
      },
      {
        blocks: [{ kind: "note", text: "Logs HTTP status only · Discards API response bodies" }],
        icon: "key",
        title: "Privacy in Logs",
      },
      {
        blocks: [{ kind: "note", text: "Re-reads changed files only · Writes only on diff" }],
        icon: "chip",
        title: "Incremental Cache",
      },
    ],
    columns: 3,
    filename: "reliability.svg",
    footer:
      "Set <code>failOnMissingProvider: true</code> for strict CI · <code>validation: true</code> for extra checks",
    subtitle: "Resilient batching, placeholder validation, and atomic catalogue writes.",
    title: "Built for Safe, Predictable Builds",
  },
  {
    arrows: true,
    badge: "Runtime Switcher",
    cards: [
      {
        blocks: [
          {
            code: 'export default {\n  locales: ["en", "de", "fr"],\n  delivery: "runtime"\n}',
            fontSizePx: 12,
            kind: "code",
          },
        ],
        icon: "gear",
        subtitle: "i18n-works.config.js",
        title: "1. Enable Runtime",
      },
      {
        blocks: [
          {
            code: "useSyncExternalStore(\n  subscribe,\n  getVersion,\n  getVersion\n)",
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "refresh",
        subtitle: "LocaleSwitcher.tsx",
        title: "2. Subscribe",
      },
      {
        blocks: [
          {
            code: "<select value={getLocale()}\n  onChange={e =>\n    setLocale(e.target.value)\n  }>",
            fontSizePx: 12,
            kind: "code",
          },
        ],
        icon: "code",
        subtitle: "User picks language",
        title: "3. Switch Locale",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "EN", label: "Hello World" },
              { badge: "DE", label: "Hallo Welt" },
            ],
          },
        ],
        icon: "sparkle",
        subtitle: "Catalogue loaded on demand",
        title: "4. Live Re-render",
      },
    ],
    columns: 4,
    filename: "runtime-locale-switcher.svg",
    footer:
      "Works with React, Vue, Svelte, Solid, and Preact · Module-level calls persist in <code>localStorage</code>",
    subtitle: "Reactive language switching powered by virtual:i18n-works.",
    title: "In-Browser Locale Switching",
  },
  {
    badge: "Phase 3",
    cards: [
      {
        blocks: [
          {
            code: 'import { t } from "virtual:i18n-works"\n\n<button>\n  {t("Save")}\n</button>',
            fontSizePx: 13,
            kind: "code",
          },
        ],
        icon: "code",
        subtitle: "src/Doc.tsx",
        title: "Source Code",
      },
      {
        blocks: [
          { code: '<button>\n  {"Speichern"}\n</button>', fontSizePx: 13, kind: "code" },
          { kind: "note", text: "Zero runtime overhead" },
        ],
        icon: "box",
        subtitle: "Text baked directly into bundle (DE)",
        title: 'delivery: "build"',
      },
      {
        blocks: [
          {
            code: 'import { lookup as __t } ...\n<button>\n  {__t("msg_a2", "Save")}\n</button>',
            fontSizePx: 13,
            kind: "code",
          },
          { kind: "note", text: "Switches language in browser" },
        ],
        icon: "globe",
        subtitle: "ID lookup with source fallback",
        title: 'delivery: "runtime"',
      },
    ],
    columns: 3,
    filename: "transform.svg",
    footer: "Missing translations always show the source text · Nothing breaks while translations catch up",
    subtitle: "How t() calls are rewritten for build-time bundles or runtime lookups.",
    title: "Transform · Before & After",
  },
  {
    arrows: true,
    badge: "Phase 2",
    cards: [
      {
        blocks: [
          {
            items: ["New IDs → queued", "Changed text → queued", "Unchanged → skipped", "Never overwrites silently"],
            kind: "lines",
          },
        ],
        icon: "file",
        subtitle: "Compare against cache",
        title: "1. Diff Sources",
      },
      {
        blocks: [
          { code: "batchSize: 40\nconcurrency: 4", fontSizePx: 13, kind: "code" },
          { kind: "note", text: "Retries + per-batch multi-provider fallback" },
        ],
        icon: "translate",
        subtitle: "Parallel & resilient",
        title: "2. Provider Batch",
      },
      {
        blocks: [
          {
            items: [
              "Exact {placeholder} match",
              "Valid ICU MessageFormat",
              "Non-empty + tt() plurals",
              "Optional length & copy check",
            ],
            kind: "lines",
          },
        ],
        icon: "shield",
        subtitle: "Before storing",
        title: "3. Validate",
      },
      {
        blocks: [
          {
            code: '"messages": {\n  "msg_a2": "Speichern"\n},\n"sources": {\n  "msg_a2": "Save"\n}',
            fontSizePx: 12,
            kind: "code",
          },
        ],
        icon: "box",
        subtitle: ".i18n-works/locales/de.json",
        title: "4. Store JSON",
      },
    ],
    columns: 4,
    filename: "translate.svg",
    footer: "Rejected translations fall back to source text · Requested again automatically on the next build",
    subtitle: "Only new or changed source strings are sent to providers, validated, and stored per locale.",
    title: "Translate & Validate Catalogues",
  },
  {
    arrows: true,
    badge: "CMS Guide",
    cards: [
      {
        blocks: [
          {
            code: 'const wp = createWordPressRestClient({\n  baseUrl: "https://example.com",\n  headers: { Authorization },\n})',
            fontSizePx: 12.5,
            kind: "code",
          },
          { kind: "note", text: "Accepts site root or /wp-json · Subdirectory URLs" },
        ],
        icon: "globe",
        subtitle: "@i18n-works/cms-wordpress",
        title: "1. WordPress Client",
      },
      {
        blocks: [
          {
            code: 'wp.getPosts({ lang: "fr" })\nwp.getPostBySlug("hello-world")\nwp.getPageBySlug("about")\nwp.getCollection("wp/v2/projects")',
            fontSizePx: 12,
            kind: "code",
          },
          { kind: "note", text: "Returns { items, total, totalPages }" },
        ],
        icon: "layers",
        subtitle: "Posts, pages & custom types",
        title: "2. Query Content",
      },
      {
        blocks: [
          {
            code: 'import { t } from "virtual:i18n-works"\nconst heading = t("Latest posts")',
            fontSizePx: 12,
            kind: "code",
          },
          { kind: "note", text: "Keep locale in route or URL state · Sanitize content.rendered HTML safely" },
        ],
        icon: "translate",
        subtitle: "UI copy via virtual:i18n-works",
        title: "3. Localize App UI",
      },
    ],
    columns: 3,
    filename: "wordpress-rest.svg",
    footer: "No PHP tooling required · Keep private tokens server-side and configure CORS for browser requests",
    subtitle: "Keep CMS entries from WordPress REST separate from i18n-works UI strings.",
    title: "WordPress REST Integration",
  },
  {
    badge: "Phase 0",
    cards: [
      {
        blocks: [{ code: 't("Save")\n\nt("Hello {name}", { name })', fontSizePx: 12.5, kind: "code" }],
        icon: "code",
        subtitle: "Plain text & ICU",
        title: "t()",
      },
      {
        blocks: [
          { code: 'tt("{count} items",\n  { count },\n  "Use \'Now\' when 0")', fontSizePx: 12.5, kind: "code" },
        ],
        icon: "translate",
        subtitle: "Smart plurals",
        title: "tt()",
      },
      {
        blocks: [{ code: 'tauto("Hello {name}",\n  { name },\n  "Be very formal")', fontSizePx: 12.5, kind: "code" }],
        icon: "sparkle",
        subtitle: "Tone & context",
        title: "tauto()",
      },
      {
        blocks: [
          {
            code: 'tpick({ role }, {\n  admin: t("Admin"),\n  editor: t("Editor")\n})',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "layers",
        subtitle: "Conditional pick",
        title: "tpick()",
      },
    ],
    columns: 4,
    filename: "writing-strings.svg",
    footer:
      'Import <code>t</code>, <code>tt</code>, <code>tauto</code> from <code>"virtual:i18n-works"</code> · Import <code>tpick</code> from <code>"i18n-works/runtime"</code>',
    subtitle: "Four helpers for plain copy, plurals, tone hints, and conditional picks.",
    title: "Writing Translatable Strings",
  },
];

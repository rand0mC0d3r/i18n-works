import type { DiagramSpec } from "./template.js";

export const ROOT_SPECS_B: readonly DiagramSpec[] = [
  {
    badge: "Delivery Modes",
    cards: [
      {
        blocks: [
          { code: "I18N_WORKS_LOCALE=de vite build", kind: "code" },
          { items: ["dist/en/", "dist/de/", "dist/fr/"], kind: "pills", mono: true },
          { kind: "note", text: "Text baked as literals · Zero runtime lookup · Only chosen locale translated" },
        ],
        icon: "box",
        subtitle: "One compiled bundle per locale",
        title: 'delivery: "build" (Default)',
      },
      {
        blocks: [
          { code: 'setLocale("de") // switch in browser', kind: "code" },
          { items: ["dist/app.js", "locales/*.json"], kind: "pills", mono: true },
          { kind: "note", text: "All locales shipped · Live switcher via subscribe() · Source text fallback" },
        ],
        icon: "globe",
        subtitle: "One bundle with on-demand catalogues",
        title: 'delivery: "runtime"',
      },
    ],
    columns: 2,
    filename: "delivery-modes.svg",
    footer:
      "Switch modes in <code>i18n-works.config.js</code> · Both modes share the same <code>.i18n-works/</code> catalogues",
    subtitle: "Choose zero-overhead per-locale bundles or instant in-browser language switching.",
    title: "Build vs Runtime Delivery",
  },
  {
    arrows: true,
    badge: "Dev Server",
    cards: [
      {
        blocks: [{ code: 'src/Doc.tsx\nt("Save draft")', kind: "code" }],
        icon: "file",
        subtitle: "Developer edits code",
        title: "1. Save File",
      },
      {
        blocks: [{ items: ["Re-read 1 file", "Reuse cached extractions"], kind: "lines" }],
        icon: "refresh",
        subtitle: "Incremental scan",
        title: "2. Re-extract",
      },
      {
        blocks: [{ items: ["Update registry.json", "Write changed locales"], kind: "lines" }],
        icon: "sparkle",
        subtitle: "Only new / changed",
        title: "3. Translate Delta",
      },
      {
        blocks: [{ items: ["i18n-works:update", "Changed locales only", "No page reload"], kind: "lines" }],
        icon: "globe",
        subtitle: "Browser updates live",
        title: "4. HMR Push",
      },
    ],
    columns: 4,
    filename: "dev-server.svg",
    footer: "Unchanged locales are skipped · Adding or removing files runs a 150 ms debounced scan",
    subtitle: "Save a file to re-read only what changed and push updated catalogues without a reload.",
    title: "Dev Server · Incremental HMR",
  },
  {
    arrows: true,
    badge: "Phase 1",
    cards: [
      {
        blocks: [
          {
            code: 'import { t } from "virtual:i18n-works"\n\n<button>{t("Save")}</button>\n\n// fingerprint: "1509f561..."',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "code",
        subtitle: "src/Doc.tsx",
        title: "1. Extract",
      },
      {
        blocks: [
          {
            code: '"msg_a1": {\n  "source": "Save",\n  "status": "active",\n  "fingerprint": "1509f561..."\n}',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "key",
        subtitle: ".i18n-works/registry.json",
        title: "2. Identify",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "active", label: "In source code" },
              { badge: "orphaned", label: "Removed · ID kept 30d" },
              { badge: "restored", label: "Same text = same ID" },
            ],
          },
        ],
        icon: "refresh",
        subtitle: "Stable ID states",
        title: "3. Lifecycle",
      },
    ],
    columns: 3,
    filename: "extract-and-identify.svg",
    footer: "Fingerprints hash source text only · Moving or renaming files keeps existing IDs",
    subtitle: "AST extraction paired with text-only fingerprints that survive moves and renames.",
    title: "Extract & Persistent Identity",
  },
  {
    arrows: true,
    badge: "Pipeline",
    cards: [
      {
        blocks: [{ items: ["Parse AST & find marked strings", "Skip non-literal calls safely"], kind: "lines" }],
        icon: "code",
        subtitle: 'Source files · t("...")',
        title: "1. Extract",
      },
      {
        blocks: [{ items: ["Assign stable message IDs", "Track active & orphaned keys"], kind: "lines" }],
        icon: "key",
        subtitle: "registry.json",
        title: "2. Identify",
      },
      {
        blocks: [{ items: ["Send new or changed batches", "Merge with existing catalogues"], kind: "lines" }],
        icon: "translate",
        subtitle: "locales/*.json · AI Provider",
        title: "3. Translate",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "build", label: "One bundle per locale" },
              { badge: "runtime", label: "One bundle + catalogues" },
            ],
          },
        ],
        icon: "refresh",
        subtitle: "Build or Runtime delivery",
        title: "4. Transform",
      },
    ],
    columns: 4,
    filename: "flow.svg",
    footer: "Same 4 phases on every build and dev save · Commit <code>.i18n-works/</code> to reuse translations",
    subtitle: 'From t("...") strings to localized bundles across four deterministic phases.',
    title: "The Translation Pipeline",
  },
  {
    arrows: true,
    badge: "Installation",
    cards: [
      {
        blocks: [{ code: "pnpm add -D i18n-works", fontSizePx: 13, kind: "code" }],
        icon: "terminal",
        subtitle: "Package manager",
        title: "1. Install",
      },
      {
        blocks: [{ code: "OPENAI_API_KEY=...\nANTHROPIC_API_KEY=...", fontSizePx: 12.5, kind: "code" }],
        icon: "key",
        subtitle: ".env.local",
        title: "2. API Key",
      },
      {
        blocks: [{ code: 'locales: ["en", "de", "fr"]\nprovider: { ... }', fontSizePx: 12.5, kind: "code" }],
        icon: "gear",
        subtitle: "i18n-works.config.js",
        title: "3. Configure",
      },
      {
        blocks: [
          {
            code: "plugins: [i18nWorks()]\n// commit registry.json\n// + locales/*.json",
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "box",
        subtitle: "Framework + .i18n-works/",
        title: "4. Plug In & Commit",
      },
    ],
    columns: 4,
    filename: "installation-overview.svg",
    footer: "Requires <code>Node.js 22.18+</code> · Works with 8 bundlers and 13 frameworks",
    subtitle: "One shared setup across every supported framework and bundler.",
    title: "Installation · 5 Simple Steps",
  },
  {
    arrows: true,
    badge: "AI Setup",
    cards: [
      {
        blocks: [
          {
            items: ["Agent reads llms.txt", "Checks Node 22.18+ & bundler", "Installs i18n-works"],
            kind: "lines",
          },
        ],
        icon: "terminal",
        subtitle: "In project root",
        title: "1. Paste Prompt",
      },
      {
        blocks: [
          { code: '[...locales.EUROPE]\n[...locales.NORDIC, "et"]\n["en", "de", "fr"]', fontSizePx: 12, kind: "code" },
          { kind: "note", text: "Never guesses your languages" },
        ],
        icon: "globe",
        subtitle: "Agent asks you first",
        title: "2. Pick Locales",
      },
      {
        blocks: [
          {
            items: [
              "i18n-works.config.js",
              "vite.config.ts / framework",
              ".env.local (empty keys)",
              ".gitignore updated",
            ],
            kind: "lines",
          },
        ],
        icon: "code",
        subtitle: "Safe local templates",
        title: "3. Writes Config",
      },
      {
        blocks: [
          {
            items: ["1. Review config diff", "2. Paste API key in .env.local", "3. Build & commit .i18n-works/"],
            kind: "lines",
          },
          { kind: "note", text: "No keys ever enter chat" },
        ],
        icon: "key",
        subtitle: "You stay in control",
        title: "4. Add Key & Build",
      },
    ],
    columns: 4,
    filename: "installation-with-ai.svg",
    footer: "Or run the bundled script: <code>node install-i18n-works.mjs --dry-run</code>",
    subtitle: "Paste one prompt into your coding agent to install, configure, and verify i18n-works.",
    title: "Installation with an AI Agent",
  },
];

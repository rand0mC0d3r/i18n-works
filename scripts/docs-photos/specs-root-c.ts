import type { DiagramSpec } from "./template.js";

export const ROOT_SPECS_C: readonly DiagramSpec[] = [
  {
    badge: "Locale Groups",
    cards: [
      {
        blocks: [
          {
            items: ["EU", "EUROPE", "NORDIC", "BALTIC", "BALKANS", "BENELUX"],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "globe",
        subtitle: "6 regional groups",
        title: "Europe",
      },
      {
        blocks: [
          {
            items: ["ASIA", "EAST_ASIA", "SOUTH_ASIA", "SOUTHEAST_ASIA", "CENTRAL_ASIA", "CAUCASUS"],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "globe",
        subtitle: "6 regional groups",
        title: "Asia",
      },
      {
        blocks: [
          {
            items: ["AMERICAS", "NORTH_AMERICA", "SOUTH_AMERICA", "CENTRAL_AMERICA_CARIBBEAN", "OCEANIA"],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "globe",
        subtitle: "5 regional groups",
        title: "Americas & Oceania",
      },
      {
        blocks: [
          {
            items: [
              "WORLDWIDE_POPULAR",
              "MIDDLE_EAST",
              "AFRICA",
              "ASEAN",
              "MERCOSUR",
              "GCC",
              "CIS",
              "G7",
              "FRANCOPHONE",
            ],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "layers",
        subtitle: "9 groups",
        title: "Global & Blocs",
      },
    ],
    columns: 4,
    filename: "locales.svg",
    footer: "26 BCP 47 locale groups · Spread with <code>...locales.GROUP</code> and mix with custom codes",
    subtitle: "Spread predefined regional, economic, and language lists directly into locales.",
    title: "26 Ready-Made Locale Groups",
  },
  {
    arrows: true,
    badge: "Maintenance",
    cards: [
      {
        blocks: [
          { code: 'id: "msg_a1"\nstatus: "active"\n\n// Tracked in registry.json', fontSizePx: 13, kind: "code" },
        ],
        icon: "check",
        subtitle: "Found in source code",
        title: "1. Active",
      },
      {
        blocks: [
          {
            code: 'status: "orphaned"\norphanRetentionMinutes\n\n// Default: 43200 (30 days)',
            fontSizePx: 13,
            kind: "code",
          },
        ],
        icon: "refresh",
        subtitle: "Kept during retention window",
        title: "2. Orphaned",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "Returns", label: "Restored as active · Same ID" },
              { badge: "Expired", label: "Deleted from registry & locales" },
            ],
          },
        ],
        icon: "layers",
        subtitle: "Restore or prune",
        title: "3. Resolution",
      },
    ],
    columns: 3,
    filename: "orphans-retention.svg",
    footer:
      "Set <code>0</code> to delete immediately or <code>Infinity</code> to keep forever · Run <code>npx i18n-works prune</code> anytime",
    subtitle: "Removed strings stay in registry.json so IDs are reused if copy returns.",
    title: "Orphans & Retention Lifecycle",
  },
  {
    badge: "Architecture",
    cards: [
      {
        blocks: [
          {
            items: [
              "i18n-works",
              "./vite",
              "./esbuild",
              "./rollup",
              "./webpack",
              "./rspack",
              "./bun",
              "./runtime",
              "./client",
              "./cli",
            ],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "box",
        subtitle: "i18n-works subpath exports",
        title: "Umbrella Package",
      },
      {
        blocks: [
          {
            items: [
              "@i18n-works/unplugin",
              "@i18n-works/core",
              "@i18n-works/compiler",
              "@i18n-works/providers",
              "@i18n-works/runtime",
              "@i18n-works/cli",
            ],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "layers",
        subtitle: "Layered core stack · 6 packages",
        title: "Shared Engine",
      },
      {
        blocks: [
          {
            items: [
              "@i18n-works/svelte",
              "@i18n-works/vue",
              "@i18n-works/astro",
              "@i18n-works/analog",
              "@i18n-works/next",
              "@i18n-works/parcel",
              "@i18n-works/cms-wordpress",
            ],
            kind: "pills",
            mono: true,
            wrapPanel: true,
          },
        ],
        icon: "gear",
        subtitle: "Install only when needed · 7 packages",
        title: "Optional & CMS",
      },
    ],
    columns: 3,
    filename: "packages-architecture.svg",
    footer: "All 14 packages share one locked version · Optional integrations install only when needed",
    subtitle: "14 focused npm packages — one bundler-neutral umbrella, clean core layers, optional integrations.",
    title: "Modular Package Architecture",
  },
  {
    badge: "Configuration",
    cards: [
      {
        blocks: [
          {
            code: 'locales: ["en", "de"]\nsourceLocale: "en"\ndelivery: "build"\nlocale: "de"',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "globe",
        subtitle: "Targets & delivery",
        title: "Locales & Mode",
      },
      {
        blocks: [
          {
            code: 'include: ["src/**/*"]\nexclude: ["*.test.*"]\ndirectory: ".i18n-works"\norphanRetentionMinutes',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "file",
        subtitle: "Scan & retention",
        title: "Files & Storage",
      },
      {
        blocks: [
          {
            code: 'provider: { primary }\nlocaleConcurrency: 2\ninstructions: "Tone..."\nguidance: "Brand..."',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "sparkle",
        subtitle: "AI & concurrency",
        title: "Providers & Tone",
      },
      {
        blocks: [
          {
            code: 'validation: true\nfailOnMissingProvider\nonAmbiguous: "error"\ndebug: true, costs: true',
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "shield",
        subtitle: "Guards & observability",
        title: "Checks & Logs",
      },
    ],
    columns: 4,
    filename: "plugin-options.svg",
    footer: "<code>i18nWorks()</code> takes no arguments · Put all options in <code>i18n-works.config.js</code>",
    subtitle:
      "One bundler-independent options file shared across Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2 & Turbopack.",
    title: "Anatomy of i18n-works.config.js",
  },
  {
    arrows: true,
    badge: "Fallback",
    cards: [
      {
        blocks: [{ code: 'batchSize: 40\nlocale: "de"', fontSizePx: 13, kind: "code" }],
        icon: "layers",
        subtitle: "New or changed strings",
        title: "1. Message Batch",
      },
      {
        blocks: [{ code: "anthropic: hosted(...)\n// Tries first · Auto retries", fontSizePx: 12.5, kind: "code" }],
        icon: "sparkle",
        subtitle: "provider.primary",
        title: "2. Primary Provider",
      },
      {
        blocks: [
          {
            code: "openai: hosted(...)\nollama: local(...)\n// Only missing IDs move on",
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "refresh",
        subtitle: "Declaration order",
        title: "3. Next Providers",
      },
      {
        blocks: [
          { items: ["Keep translated entries", "Fallback to source text", "Retry missing next build"], kind: "lines" },
        ],
        icon: "check",
        subtitle: ".i18n-works/locales/",
        title: "4. Safe Result",
      },
    ],
    columns: 4,
    filename: "provider-fallback.svg",
    footer:
      "Configure with <code>hosted()</code> and <code>local()</code> helpers · Unset API keys are skipped automatically",
    subtitle: "Combine hosted and local providers with automatic per-batch failover.",
    title: "Multi-Provider Fallback",
  },
];

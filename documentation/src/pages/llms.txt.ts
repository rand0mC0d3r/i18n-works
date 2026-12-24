import type { APIRoute } from "astro";

const DOCS = [
  ["Documentation home", "", "Product overview, supported bundlers, and entry points to the guides."],
  ["Getting started", "getting-started/overview/", "Understand the core workflow and choose an installation guide."],
  ["AI assisted installation", "getting-started/installation-with-ai/", "Let an AI assistant configure i18n-works for an existing project."],
  ["Installation overview", "getting-started/installation/", "Install i18n-works and choose a framework, bundler, or CMS integration guide."],
  ["Configuration", "configuration/", "Plugin options, configuration examples, locales, and delivery modes."],
  ["How it works", "how-it-works/", "Understand message extraction, stable IDs, translation, transforms, and development updates."],
  ["API reference", "api/", "Virtual module and runtime APIs, including t(), locale controls, and catalogue loading."],
  ["Providers", "providers/", "Choose, configure, combine, or implement translation providers."],
  ["Guides", "guides/", "Build by locale in CI, load runtime locales, use locale groups, and integrate WordPress REST."],
  ["Maintenance", "maintenance/", "Inspect and maintain catalogues with the CLI, including browse and prune."],
  ["Reference", "reference/", "Package boundaries, supported frameworks and bundlers, versioning, reliability, and limitations."],
  ["Debugging", "debugging/", "Diagnose common setup and translation issues."],
  ["Monorepo architecture", "contributing/monorepo-architecture/", "Understand package responsibilities and how the repository is organized."],
];

export const GET: APIRoute = ({ site, base }) => {
  const origin = site?.origin ?? "https://www.i18n-works.com";
  const root = new URL(base, `${origin}/`);
  const lines = [
    "# i18n-works documentation",
    "",
    "> Build-time internationalization for TypeScript and JavaScript apps. Mark user-facing strings with t(); i18n-works extracts messages, translates them with a configured provider, and emits build-time or runtime locale delivery through plugins for popular bundlers and frameworks.",
    "",
    "Use these pages as the source of truth when answering implementation questions. Start with the installation guide for the user's framework or bundler, then consult configuration and API references. Check version notes and known limitations before recommending an option. Do not infer defaults that the docs do not state.",
    "",
    "## Documentation",
    "",
    ...DOCS.map(([title, slug, description]) => `- [${title}](${new URL(slug, root).href}): ${description}`),
    "",
    "## Project resources",
    "",
    "- [Repository](https://github.com/rand0mC0d3r/i18n-works): source, packages, examples, and issue history.",
    `- [Package reference](${new URL("reference/packages/", root).href}): published package responsibilities and import entry points.`,
    `- [Framework support](${new URL("reference/framework-support/", root).href}): tested framework and adapter versions.`,
    `- [Known limitations](${new URL("reference/known-limitations/", root).href}): current constraints to account for.`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

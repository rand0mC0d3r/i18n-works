import type { DiagramSpec } from "./template.js";

const MATRIX_LOCALE = `${String.fromCodePoint(36)}{{ matrix.locale }}`;

export const ROOT_SPECS_A: readonly DiagramSpec[] = [
  {
    badge: "Providers",
    cards: [
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { label: "Anthropic", right: "AnthropicProvider", rightDim: true, rightMono: true },
              { label: "Gemini", right: "GeminiProvider", rightDim: true, rightMono: true },
            ],
          },
        ],
        icon: "sparkle",
        subtitle: "Dedicated SDK clients",
        title: "Native APIs",
      },
      {
        blocks: [
          {
            items: [
              "OpenAI",
              "Mistral",
              "Groq",
              "DeepSeek",
              "OpenRouter",
              "xAI",
              "Cerebras",
              "Together AI",
              "Perplexity",
              "Fireworks AI",
              "Hugging Face",
              "DeepInfra",
            ],
            kind: "pills",
            wrapPanel: true,
          },
        ],
        icon: "cloud",
        subtitle: "OpenAICompatibleProvider",
        title: "Hosted OpenAI-API",
      },
      {
        blocks: [
          {
            items: ["Ollama", "LM Studio", "llama.cpp", "vLLM", "LocalAI", "Docker Model Runner"],
            kind: "lines",
            mono: true,
          },
        ],
        icon: "chip",
        subtitle: "No API key needed",
        title: "Local Runtimes",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { label: "translate({ messages })", labelMono: true },
              { label: "Multi-provider failover" },
              { label: "Batched + auto retries" },
            ],
          },
        ],
        icon: "code",
        subtitle: "Extensible & resilient",
        title: "Custom & Fallback",
      },
    ],
    columns: 4,
    filename: "ai.svg",
    footer: "Only new or changed messages are sent · Source text is always the fallback",
    subtitle: "Native APIs, OpenAI-compatible hosted services, local runtimes, or your own custom provider.",
    title: "Translate with Any AI Provider",
  },
  {
    badge: "CLI",
    cards: [
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "1", label: "Speichern" },
              { badge: "2", label: "Dokument speichern" },
              { badge: "3", label: "(missing)", right: "needs AI", rightDim: true },
            ],
          },
        ],
        icon: "terminal",
        subtitle: "npx i18n-works browse",
        title: "DE (target)",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "1", label: "Save" },
              { badge: "2", label: "Save the current document" },
              { badge: "3", label: "Delete draft" },
            ],
          },
        ],
        icon: "translate",
        subtitle: "Side-by-side comparison",
        title: "EN (source)",
      },
      {
        blocks: [
          {
            code: 'component: Doc\nstatus:    active\nfile:      src/Doc.tsx:15\n15 | <button>{t("Save")}</button>',
            fontSizePx: 12.5,
            kind: "code",
          },
          { items: ["t translate", "f force", "x prune", "c costs", "p details", "q quit"], kind: "pills", mono: true },
        ],
        icon: "file",
        subtitle: "Active inspection",
        title: "Details & Hotkeys",
      },
    ],
    columns: 3,
    filename: "browse-cli.svg",
    footer: "Default command for <code>npx i18n-works</code> · Use <code>--list --json</code> for CI stats reports",
    subtitle: "Inspect translations side by side, prune orphans, and track AI usage in your terminal.",
    title: "Interactive Browse & Costs CLI",
  },
  {
    badge: "CI Matrix",
    cards: [
      {
        blocks: [
          {
            code: `strategy:\n  matrix:\n    locale: [en, de, fr]\nrun: I18N_WORKS_LOCALE=${MATRIX_LOCALE}\n  npx vite build --outDir dist/${MATRIX_LOCALE}`,
            kind: "code",
          },
        ],
        icon: "layers",
        subtitle: ".github/workflows/build.yml",
        title: "GitHub Actions Matrix",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "EN", label: "Job: locale = en → dist/en/", labelMono: true, right: "Hello World" },
              { badge: "DE", label: "Job: locale = de → dist/de/", labelMono: true, right: "Hallo Welt" },
              { badge: "FR", label: "Job: locale = fr → dist/fr/", labelMono: true, right: "Bonjour le monde" },
            ],
          },
        ],
        icon: "box",
        subtitle: "One compiled bundle per job",
        title: "Parallel Output Bundles",
      },
    ],
    columns: 2,
    filename: "ci-builds.svg",
    footer: "Set <code>failOnMissingProvider: true</code> to guard CI · Only the selected locale is translated per job",
    subtitle: "Run parallel matrix jobs that translate and compile one target locale each.",
    title: "CI Builds Per Locale",
  },
  {
    arrows: true,
    badge: "Custom Provider",
    cards: [
      {
        blocks: [
          {
            code: '{\n  sourceLocale: "en",\n  targetLocale: "de",\n  messages: [{\n    id, source, context\n  }]\n}',
            fontSizePx: 13,
            kind: "code",
          },
        ],
        icon: "file",
        subtitle: "TranslationRequest[]",
        title: "1. Request Input",
      },
      {
        blocks: [
          {
            code: "const custom = {\n  async translate({ messages }) {\n    const out = {};\n    for (const m of messages)\n      out[m.id] = await callAPI(m);\n    return out;\n  }\n}",
            fontSizePx: 12.5,
            kind: "code",
          },
        ],
        icon: "code",
        subtitle: "TranslationProvider",
        title: "2. translate()",
      },
      {
        blocks: [
          { code: '{\n  "msg_a1": "Speichern"\n}', fontSizePx: 13, kind: "code" },
          {
            kind: "note",
            text: "Omitted IDs stay in source text · throw PartialTranslationError to preserve partial batches",
          },
        ],
        icon: "check",
        subtitle: "Record<string, string>",
        title: "3. Return Map",
      },
    ],
    columns: 3,
    filename: "custom-providers.svg",
    footer:
      "Pass as <code>provider: custom</code> or inside a multi-provider map · Empty or non-string values are dropped",
    subtitle: "Implement a single translate() method to connect any translation API or in-house service.",
    title: "Bring Your Own Provider",
  },
  {
    badge: "Debugging",
    cards: [
      {
        blocks: [
          {
            code: '[i18n-works debug]\nsent msg_a1 -> de\n"Save document"\nreceived msg_a1 <- de\n"Dokument speichern"',
            fontSizePx: 13,
            kind: "code",
          },
        ],
        icon: "terminal",
        subtitle: "Console exchange log",
        title: "debug: true",
      },
      {
        blocks: [
          {
            code: '"call_01": {\n  "model": "gpt-4.1-mini",\n  "inputTokens": 412,\n  "outputTokens": 298,\n  "cost": 0.00064\n}',
            fontSizePx: 13,
            kind: "code",
          },
        ],
        icon: "file",
        subtitle: "Stored in registry.json",
        title: "costs: true",
      },
      {
        blocks: [
          {
            items: [
              "Totals: calls · tokens · USD",
              "Table grouped per model",
              "Table grouped per UTC month",
              "Shows +N unpriced or unknown",
              "Read-only interactive summary",
            ],
            kind: "lines",
          },
        ],
        icon: "sparkle",
        subtitle: "Press c in i18n-works browse",
        title: "Browse Costs View",
      },
    ],
    columns: 3,
    filename: "debugging.svg",
    footer: "Both options are off by default · Enable during prompt tuning; estimates use built-in model price tables",
    subtitle: "Trace every provider exchange in the console and record token and USD costs in registry.json.",
    title: "Debug & Cost Observability",
  },
];

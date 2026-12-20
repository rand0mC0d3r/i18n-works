import type { DiagramSpec } from "./template.js";

/** Returns true for strings that are purely code, filenames, CLI commands, or versioned symbols. */
function isNonTranslatable(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return true;
  if (/^(npx|npm|bun|node|rollup|rspack|webpack|I18N_WORKS_|@i18n-works\/|virtual:|\.?\/|\.i18n-works)/.test(trimmed)) {
    return true;
  }
  if (/^[\w./@-]+\.(ts|tsx|js|mjs|cjs|json|astro|svelte|vue|yml|yaml|parcelrc)$/.test(trimmed)) return true;
  if (/^[\w.]+\(\)$/.test(trimmed)) return true;
  if (/^(i18n-works\.config\.js|registry\.json|locales\/\*\.json|\.env\.local|dist\/)/.test(trimmed)) return true;
  if (
    /^(delivery:|provider\.|OpenAICompatibleProvider|TranslationRequest\[\]|TranslationProvider|Record<string, string>)/.test(
      trimmed,
    )
  ) {
    return true;
  }
  return /^(debug: true|costs: true|Hello World|Hallo Welt|Bonjour le monde)$/.test(trimmed);
}

type CardBlock = DiagramSpec["cards"][number]["blocks"][number];

function collectBlockStrings(block: CardBlock, add: (value: string | undefined) => void): void {
  if (block.kind === "note") {
    add(block.text);
    return;
  }
  if (block.kind === "lines" && block.mono !== true) {
    for (const item of block.items) add(item);
    return;
  }
  if (block.kind !== "rows") return;
  for (const row of block.rows) {
    if (row.labelMono !== true) add(row.label);
    if (row.right !== undefined && row.rightMono !== true) add(row.right);
  }
}

function mapBlock(block: CardBlock, map: (value: string) => string): CardBlock {
  if (block.kind === "note") return { ...block, text: map(block.text) };
  if (block.kind === "lines" && block.mono !== true) return { ...block, items: block.items.map(map) };
  if (block.kind !== "rows") return block;
  return {
    ...block,
    rows: block.rows.map((row) => {
      const label = row.labelMono === true ? row.label : map(row.label);
      if (row.right === undefined) return { ...row, label };
      const right = row.rightMono === true ? row.right : map(row.right);
      return { ...row, label, right };
    }),
  };
}

/** Collects every unique translatable string from a list of diagram specs in deterministic order. */
export function collectTranslatableStrings(specs: readonly DiagramSpec[]): string[] {
  const seen = new Set<string>();
  const add = (value: string | undefined): void => {
    if (value === undefined || isNonTranslatable(value)) return;
    seen.add(value);
  };

  for (const spec of specs) {
    add(spec.badge);
    add(spec.title);
    add(spec.subtitle);
    add(spec.footer);
    for (const card of spec.cards) {
      add(card.title);
      add(card.subtitle);
      for (const block of card.blocks) collectBlockStrings(block, add);
    }
  }

  return [...seen];
}

/** Returns a copy of `spec` with every translatable field mapped through `tr`. */
export function translateDiagramSpec(spec: DiagramSpec, tr: (text: string) => string): DiagramSpec {
  const map = (value: string): string => (isNonTranslatable(value) ? value : tr(value));
  const mapOpt = (value: string | undefined): string | undefined => (value === undefined ? undefined : map(value));

  return {
    ...spec,
    badge: map(spec.badge),
    cards: spec.cards.map((card) => {
      const subtitle = mapOpt(card.subtitle);
      return {
        ...card,
        blocks: card.blocks.map((block) => mapBlock(block, map)),
        ...(subtitle === undefined ? {} : { subtitle }),
        title: map(card.title),
      };
    }),
    footer: map(spec.footer),
    subtitle: map(spec.subtitle),
    title: map(spec.title),
  };
}

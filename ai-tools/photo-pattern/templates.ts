import { LOGO_SVG, renderArrow, renderIcon } from "./icons.js";
import type { IconName } from "./icons.js";
import { PATTERN_CSS } from "./theme.js";

export type CardBlock =
  | { code: string; highlight?: boolean; type: "code" }
  | { items: KvItem[]; type: "kv" }
  | { items: string[]; type: "bullets" }
  | { items: string[]; type: "chips" }
  | { text: string; type: "note" };

export interface CardSpec {
  blocks: CardBlock[];
  icon?: IconName;
  subtitle?: string;
  title: string;
}

export interface DiagramSpec {
  badge: string;
  cards?: CardSpec[];
  columns?: 2 | 3 | 4;
  customHtml?: string;
  footer?: string;
  layout: "columns" | "custom" | "steps";
  output: string;
  subtitle: string;
  title: string;
}

export interface KvItem {
  label: string;
  tag?: string;
  value?: string;
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function formatInlineCode(text: string): string {
  return escapeHtml(text).replaceAll(/`([^`]+)`/g, "<code>$1</code>");
}

function highlightCode(code: string): string {
  const escaped = escapeHtml(code);
  return escaped.replaceAll(
    /(&quot;[^&\n]*&quot;|'[^'\n]*'|\b(?:async|await|const|export|for|from|import|new|of|return|throw)\b|\/\/[^\n]*)/g,
    (match) => {
      if (match.startsWith("//")) return `<span class="tok-cm">${match}</span>`;
      if (match.startsWith("&quot;") || match.startsWith("'")) return `<span class="tok-str">${match}</span>`;
      return `<span class="tok-kw">${match}</span>`;
    },
  );
}

function renderKvRow(item: KvItem): string {
  const tagHtml = item.tag === undefined ? "" : `<span class="tag-badge">${escapeHtml(item.tag)}</span>`;
  const valHtml = item.value === undefined ? "" : `<span class="kv-right">${escapeHtml(item.value)}</span>`;
  return `<div class="kv-left-wrap kv-row"><span class="kv-left">${tagHtml}<span>${escapeHtml(item.label)}</span></span>${valHtml}</div>`;
}

function renderBlock(block: CardBlock): string {
  switch (block.type) {
    case "bullets": {
      const items = block.items.map((item) => `<li>${formatInlineCode(item)}</li>`).join("");
      return `<ul class="bullet-list">${items}</ul>`;
    }
    case "chips": {
      const chips = block.items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("");
      return `<div class="chips-panel">${chips}</div>`;
    }
    case "code": {
      const body = block.highlight === false ? escapeHtml(block.code) : highlightCode(block.code);
      return `<pre class="code-block">${body}</pre>`;
    }
    case "kv": {
      const rows = block.items.map(renderKvRow).join("");
      return `<div class="kv-list">${rows}</div>`;
    }
    case "note": {
      return `<p class="note-text">${formatInlineCode(block.text)}</p>`;
    }
    default: {
      const exhaustive: never = block;
      return String(exhaustive);
    }
  }
}

function renderCard(card: CardSpec): string {
  const iconHtml = card.icon === undefined ? "" : renderIcon(card.icon);
  const subtitleHtml =
    card.subtitle === undefined ? "" : `<div class="card-subtitle">${escapeHtml(card.subtitle)}</div>`;
  const blocksHtml = card.blocks.map(renderBlock).join("");
  return `<section class="card"><div class="card-head">${iconHtml}<h2 class="card-title">${escapeHtml(card.title)}</h2></div>${subtitleHtml}${blocksHtml}</section>`;
}

function defaultColumnCount(cardCount: number): 2 | 3 | 4 {
  if (cardCount === 2) return 2;
  if (cardCount === 4) return 4;
  return 3;
}

function renderStage(spec: DiagramSpec): string {
  if (spec.layout === "custom") {
    return spec.customHtml ?? "";
  }
  const cards = spec.cards ?? [];
  if (spec.layout === "steps") {
    const parts = cards.map((card, index) => {
      const cardHtml = renderCard(card);
      if (index === 0) return cardHtml;
      return `<div class="step-arrow-wrap">${renderArrow()}</div>${cardHtml}`;
    });
    return `<div class="steps-row">${parts.join("")}</div>`;
  }
  const colCount = spec.columns ?? defaultColumnCount(cards.length);
  return `<div class="cols-grid cols-${colCount}">${cards.map(renderCard).join("")}</div>`;
}

/** Builds a complete 1344x756 HTML document from a declarative diagram spec. */
export function buildDiagramHtml(spec: DiagramSpec): string {
  const footerHtml =
    spec.footer === undefined
      ? ""
      : `<footer class="footer-wrap"><div class="footer-pill">${formatInlineCode(spec.footer)}</div></footer>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>${PATTERN_CSS}</style>
</head>
<body>
  <main class="canvas">
    <header class="header">
      <div class="brand-row">
        <div class="brand-logo">${LOGO_SVG}</div>
        <span class="brand-name">i18n-works</span>
        <span class="brand-badge">${escapeHtml(spec.badge)}</span>
      </div>
      <h1 class="hero-title">${escapeHtml(spec.title)}</h1>
      <p class="hero-subtitle">${escapeHtml(spec.subtitle)}</p>
    </header>
    <div class="stage">${renderStage(spec)}</div>
    ${footerHtml}
  </main>
</body>
</html>`;
}

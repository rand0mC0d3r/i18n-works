import { DIAGRAM_CSS } from "./styles.js";

type IconName =
  | "box"
  | "check"
  | "chip"
  | "cloud"
  | "code"
  | "file"
  | "gear"
  | "globe"
  | "key"
  | "layers"
  | "refresh"
  | "shield"
  | "sparkle"
  | "terminal"
  | "translate";

interface KvRow {
  badge?: string;
  label: string;
  labelMono?: boolean;
  right?: string;
  rightDim?: boolean;
  rightMono?: boolean;
}

type CardBlock =
  | { code: string; fontSizePx?: number; kind: "code" }
  | { fontSizePx?: number; items: string[]; kind: "lines"; mono?: boolean }
  | { items: string[]; kind: "pills"; mono?: boolean; wrapPanel?: boolean }
  | { kind: "note"; text: string }
  | { kind: "rows"; rows: KvRow[] };

interface DiagramCard {
  blocks: CardBlock[];
  icon: IconName;
  subtitle?: string;
  title: string;
}

export interface DiagramSpec {
  arrows?: boolean;
  badge: string;
  cardMinHeightPx?: number;
  cards: DiagramCard[];
  columns: 2 | 3 | 4;
  /** Output path relative to `documentation/src/assets/i18n-works/`. */
  filename: string;
  /** Footer HTML snippet (safe subset: plain text and `<code>` tags). */
  footer: string;
  subtitle: string;
  title: string;
}

const ICONS: Record<IconName, string> = {
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18z"/>',
  code: '<path d="M9 17l-5-5 5-5M15 7l5 5-5 5"/>',
  file: '<path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l2.5 2.5M18.5 3.5L21 6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
  shield: '<path d="M12 3l8 3.5v5.5c0 4.5-3.2 8.2-8 9.5-4.8-1.3-8-5-8-9.5V6.5L12 3z"/>',
  sparkle:
    '<path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3z"/><path d="M18.5 3.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3z"/>',
  terminal: '<path d="M4 17l6-5-6-5M12 18h8"/>',
  translate:
    '<path d="M4 6h10M9 4v2M6 6c.5 4.5 3.5 8 7.5 10M12 6c-.8 3.5-3.2 7-7 10"/><path d="M13 20l3.5-9 3.5 9M14.3 17h4.4"/>',
};

const ARROW_SVG =
  '<div class="arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M14 7l5 5-5 5"/></svg></div>';

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function renderIcon(name: IconName): string {
  return `<svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function highlightCodeLine(line: string): string {
  const escaped = escapeHtml(line);
  const trimmed = line.trimStart();
  if (trimmed.startsWith("//") || trimmed.startsWith("#")) {
    return `<span class="tok-comment">${escaped}</span>`;
  }
  return escaped
    .replaceAll(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="tok-str">$1</span>')
    .replaceAll(
      /\b(import|export|from|const|let|default|async|await|return|for|of|throw|true|false|new)\b/g,
      '<span class="tok-kw">$1</span>',
    );
}

function renderBlock(block: CardBlock): string {
  if (block.kind === "code") {
    const style = block.fontSizePx === undefined ? "" : ` style="font-size:${String(block.fontSizePx)}px"`;
    const html = block.code.split("\n").map(highlightCodeLine).join("\n");
    return `<div class="code-panel"><pre${style}>${html}</pre></div>`;
  }
  if (block.kind === "lines") {
    const cls = block.mono === true ? "lines-panel mono" : "lines-panel";
    const style = block.fontSizePx === undefined ? "" : ` style="font-size:${String(block.fontSizePx)}px"`;
    const rows = block.items.map((item) => `<div class="line-item">${escapeHtml(item)}</div>`).join("");
    return `<div class="${cls}"${style}>${rows}</div>`;
  }
  if (block.kind === "pills") {
    const pillCls = block.mono === true ? "pill pill-mono" : "pill";
    const inner = block.items.map((item) => `<span class="${pillCls}">${escapeHtml(item)}</span>`).join("");
    return block.wrapPanel === true
      ? `<div class="pills-panel">${inner}</div>`
      : `<div class="pills-row">${inner}</div>`;
  }
  if (block.kind === "rows") {
    const rows = block.rows
      .map((row) => {
        const badgeHtml = row.badge === undefined ? "" : `<span class="row-badge">${escapeHtml(row.badge)}</span>`;
        const labelCls = row.labelMono === true ? "row-label mono" : "row-label";
        const rightCls = ["row-right", row.rightMono === true ? "mono" : "", row.rightDim === true ? "dim" : ""]
          .filter(Boolean)
          .join(" ");
        const rightHtml = row.right === undefined ? "" : `<span class="${rightCls}">${escapeHtml(row.right)}</span>`;
        return `<div class="kv-row"><div class="kv-left">${badgeHtml}<span class="${labelCls}">${escapeHtml(row.label)}</span></div>${rightHtml}</div>`;
      })
      .join("");
    return `<div class="rows-stack">${rows}</div>`;
  }
  return `<div class="card-note">${escapeHtml(block.text)}</div>`;
}

function renderCard(card: DiagramCard, minHeightPx: number): string {
  const subtitleHtml = card.subtitle === undefined ? "" : `<div class="card-sub">${escapeHtml(card.subtitle)}</div>`;
  const blocksHtml = card.blocks.map(renderBlock).join("");
  return `<article class="card" style="min-height:${String(minHeightPx)}px">
    <div class="card-head">
      <div class="card-title-row">${renderIcon(card.icon)}<h2 class="card-title">${escapeHtml(card.title)}</h2></div>
      ${subtitleHtml}
    </div>
    <div class="card-body">${blocksHtml}</div>
  </article>`;
}

export function buildDiagramHtml(spec: DiagramSpec, logoSvg: string): string {
  const minHeight = spec.cardMinHeightPx ?? (spec.cards.length > spec.columns ? 150 : 282);
  const cardsHtml =
    spec.arrows === true
      ? `<div class="cards-flow">${spec.cards.map((card) => renderCard(card, minHeight)).join(ARROW_SVG)}</div>`
      : `<div class="cards-grid cols-${String(spec.columns)}">${spec.cards.map((card) => renderCard(card, minHeight)).join("")}</div>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>${DIAGRAM_CSS}</style>
</head>
<body>
  <main class="canvas">
    <header class="header">
      <div class="brand-row">
        <div class="logo-wrap">${logoSvg}</div>
        <div class="brand-name">i18n-works</div>
        <div class="badge">${escapeHtml(spec.badge)}</div>
      </div>
      <div class="title-block">
        <h1 class="title">${escapeHtml(spec.title)}</h1>
        <p class="subtitle">${escapeHtml(spec.subtitle)}</p>
      </div>
    </header>
    <section class="cards-wrap">${cardsHtml}</section>
    <footer class="footer-wrap"><div class="footer-pill">${spec.footer}</div></footer>
  </main>
</body>
</html>`;
}

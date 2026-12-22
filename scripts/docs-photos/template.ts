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

const XML_ESCAPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const xml = (value: string): string => value.replaceAll(/[&<>"']/gu, (char) => XML_ESCAPE[char] ?? char);

function svgText(text: string, x: number, y: number, size: number, color: string, weight = 400, mono = false): string {
  return `<text x="${x}" y="${y}" fill="${color}" font-family="${mono ? "Consolas,monospace" : "Segoe UI,Arial,sans-serif"}" font-size="${size}" font-weight="${weight}">${xml(text)}</text>`;
}

function svgCodeLine(text: string, x: number, y: number, size: number): string {
  const tokenPattern = /(\/\/.*$|"[^"]*"|'[^']*'|`[^`]*`|\b(?:import|from|export|default|const|let|var|return|true|false|null|undefined|async|await)\b|\b(?:t|tt|tauto|tpick|i18nWorks|useSyncExternalStore|createWordPressRestClient)\b|\b[A-Za-z_$][\w$]*(?=\s*:))/g;
  let cursor = 0;
  let offset = 0;
  const spans: string[] = [];
  for (const match of text.matchAll(tokenPattern)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > cursor) {
      const plain = text.slice(cursor, index);
      spans.push(`<tspan fill="#dce7f5">${xml(plain)}</tspan>`);
      offset += plain.length;
    }
    const color = token.startsWith("//") ? "#7185a0" : token.startsWith('"') || token.startsWith("'") || token.startsWith("`") ? "#a5e3b2" : /^(?:import|from|export|default|const|let|var|return|true|false|null|undefined|async|await)$/u.test(token) ? "#84b9ff" : /^(?:t|tt|tauto|tpick|i18nWorks|useSyncExternalStore|createWordPressRestClient)$/u.test(token) ? "#d2a8ff" : "#f2c879";
    spans.push(`<tspan x="${x + offset * size * 0.602}" fill="${color}"${token.startsWith("//") ? "" : " font-weight=\"600\""}>${xml(token)}</tspan>`);
    offset += token.length;
    cursor = index + token.length;
  }
  if (cursor < text.length) spans.push(`<tspan x="${x + offset * size * 0.602}" fill="#dce7f5">${xml(text.slice(cursor))}</tspan>`);
  return `<text x="${x}" y="${y}" font-family="Consolas,monospace" font-size="${size}">${spans.join("")}</text>`;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/u);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && line.length + word.length + 1 > maxChars) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Builds a portable SVG using native vector text and shapes only. */
export function buildDiagramSvg(spec: DiagramSpec, logoSvg: string): string {
  const logoContent = logoSvg
    .replace(/^<\?xml[^>]*>\s*/u, "")
    .replace(/<svg\b[^>]*>/u, "")
    .replace(/<\/svg>\s*$/u, "")
    .replaceAll(/\bid="([^"]+)"/gu, 'id="brand-logo-$1"')
    .replaceAll(/url\(#([^)]+)\)/gu, "url(#brand-logo-$1)")
    .replaceAll(/\bhref="#([^"]+)"/gu, 'href="#brand-logo-$1"')
    .replaceAll(/\bxlink:href="#([^"]+)"/gu, 'xlink:href="#brand-logo-$1"');
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="756" viewBox="0 0 1344 756">',
    '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#0b1017"/><stop offset=".55" stop-color="#111a27"/><stop offset="1" stop-color="#0c121b"/></linearGradient><linearGradient id="card" x2="0" y2="1"><stop stop-color="#182231"/><stop offset="1" stop-color="#111925"/></linearGradient></defs>',
    '<rect width="1344" height="756" fill="url(#bg)"/>',
    '<circle cx="180" cy="80" r="250" fill="#5e8fc4" opacity=".08"/><circle cx="1160" cy="690" r="260" fill="#a58fd8" opacity=".07"/>',
    `<g transform="translate(56 46) scale(${124 / 965} ${68 / 523}) translate(-147 -363)" role="img" aria-label="i18n-works">${logoContent}</g>`,
    `<rect x="1080" y="58" width="208" height="34" rx="17" fill="#283b55" stroke="#54749c"/>`,
    svgText(spec.badge, 1096, 81, 15, "#a9c7ea", 600),
    svgText(spec.title, 56, 154, 38, "#f4f7fc", 700),
    svgText(spec.subtitle, 56, 190, 18, "#9aaec6"),
  ];
  const n = spec.cards.length;
  const cols = spec.arrows === true ? n : spec.columns;
  const gap = spec.arrows === true ? 14 : 18;
  const cardW = (1232 - gap * (cols - 1)) / cols;
  const rows = spec.arrows === true ? 1 : Math.ceil(n / cols);
  const cardGapY = 14;
  const cardY = 226;
  const cardH = rows > 1 ? Math.min(190, (640 - cardY - cardGapY * (rows - 1)) / rows) : Math.min(spec.cardMinHeightPx ?? 300, 410);
  spec.cards.forEach((card, index) => {
    const column = index % cols;
    const row = Math.floor(index / cols);
    const x = 56 + column * (cardW + gap);
    const yCard = cardY + row * (cardH + cardGapY);
    out.push(`<rect x="${x}" y="${yCard}" width="${cardW}" height="${cardH}" rx="16" fill="url(#card)" stroke="#3a506b" stroke-opacity=".7"/>`);
    const titleLines = wrapText(card.title, Math.max(12, Math.floor((cardW - 40) / 10)));
    titleLines.slice(0, 2).forEach((line, lineIndex) => out.push(svgText(line, x + 18, yCard + 34 + lineIndex * 25, 19, "#f0f5fb", 700)));
    let y = yCard + 50 + Math.min(titleLines.length - 1, 1) * 23;
    if (card.subtitle) {
      for (const line of wrapText(card.subtitle, Math.floor((cardW - 36) / 8)).slice(0, 2)) {
        out.push(svgText(line, x + 18, y, 13, "#879bb5"));
        y += 18;
      }
      y += 8;
    }
    for (const block of card.blocks) {
      if (block.kind === "code") {
        out.push(`<rect x="${x + 12}" y="${y - 16}" width="${cardW - 24}" height="${Math.min(190, block.code.split("\n").length * 19 + 24)}" rx="8" fill="#0b1019" stroke="#29394d"/>`);
        for (const line of block.code.split("\n").slice(0, 9)) {
          out.push(svgCodeLine(line.slice(0, Math.floor((cardW - 48) / 7.5)), x + 24, y, 12));
          y += 19;
        }
        y += 16;
      } else if (block.kind === "lines") {
        for (const item of block.items.slice(0, 7)) {
          for (const line of wrapText(item, Math.floor((cardW - 48) / 7.2)).slice(0, 2)) {
            out.push(svgText(line, x + 20, y, 13, "#cfdbe9", 400, block.mono === true)); y += 19;
          }
        }
        y += 7;
      } else if (block.kind === "pills") {
        let px = x + 18;
        let py = y - 16;
        for (const item of block.items) {
          const w = Math.min(cardW - 36, Math.max(54, item.length * 7.1 + 20));
          if (px + w > x + cardW - 12) { px = x + 18; py += 34; }
          out.push(`<rect x="${px}" y="${py}" width="${w}" height="26" rx="13" fill="#29384e" stroke="#526a89"/>`);
          out.push(svgText(item, px + 10, py + 18, 12, "#dce7f5", 600, block.mono === true));
          px += w + 7;
        }
        y = py + 43;
      } else if (block.kind === "rows") {
        for (const row of block.rows.slice(0, 6)) {
          out.push(`<rect x="${x + 12}" y="${y - 17}" width="${cardW - 24}" height="31" rx="7" fill="#0b1019" stroke="#29394d"/>`);
          out.push(svgText(row.label, x + 22, y + 3, 12, "#edf3fa", 600, row.labelMono === true));
          if (row.right) out.push(svgText(row.right, x + cardW - 22 - row.right.length * 6.4, y + 3, 11, row.rightDim ? "#8397b0" : "#b7c8dd", 400, row.rightMono === true));
          y += 39;
        }
      } else {
        for (const line of wrapText(block.text, Math.floor((cardW - 36) / 7)).slice(0, 4)) {
          out.push(svgText(line, x + 18, y, 12, "#8ba0ba")); y += 17;
        }
      }
    }
    if (spec.arrows === true && index < n - 1) out.push(svgText("›", x + cardW + 1, yCard + cardH / 2, 27, "#7eaee0", 700));
  });
  out.push(`<rect x="270" y="686" width="804" height="40" rx="20" fill="#141d2b" stroke="#3a506b"/>`);
  out.push(svgText(spec.footer.replace(/<[^>]*>/gu, ""), 300, 711, 14, "#b7c8dd"));
  out.push("</svg>");
  return out.join("");
}

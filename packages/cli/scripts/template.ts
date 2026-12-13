const BG_DEFAULT = "#0e141d";
const FG_DEFAULT = "#dce7f5";
const CSI = `${String.fromCodePoint(27)}[`;
const FG_COLORS: Record<number, string> = {
  31: "#f27c8c",
  32: "#6ee7a8",
  33: "#f5c969",
  34: "#7ab3f0",
  35: "#c69df7",
  36: "#67d5f0",
};

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1344px;
    height: 756px;
    overflow: hidden;
    background:
      radial-gradient(760px 440px at 18% 12%, rgba(94, 143, 196, 0.16), transparent 68%),
      radial-gradient(640px 420px at 84% 86%, rgba(165, 143, 216, 0.12), transparent 68%),
      linear-gradient(160deg, #0b1017 0%, #0f151f 50%, #0c121b 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: "Ubuntu Sans", "DejaVu Sans", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .terminal {
    width: 1256px;
    border-radius: 16px;
    border: 1px solid rgba(148, 178, 214, 0.22);
    background: ${BG_DEFAULT};
    box-shadow:
      0 32px 72px rgba(2, 6, 12, 0.72),
      0 8px 24px rgba(2, 6, 12, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.05);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .titlebar {
    height: 44px;
    flex: 0 0 44px;
    padding: 0 18px;
    background: #141c28;
    border-bottom: 1px solid #222e40;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
  }
  .dots { display: flex; align-items: center; gap: 8px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .dot.close { background: #e5645c; }
  .dot.min   { background: #e8b546; }
  .dot.max   { background: #52c065; }
  .win-title {
    font-family: "Ubuntu Sans Mono", "DejaVu Sans Mono", monospace;
    font-size: 13.5px;
    color: #9bb0ca;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .badge-wrap { display: flex; justify-content: flex-end; }
  .badge {
    font-family: "Ubuntu Sans Mono", "DejaVu Sans Mono", monospace;
    font-size: 12px;
    font-weight: 600;
    color: #a4c4e8;
    background: rgba(94, 143, 196, 0.14);
    border: 1px solid rgba(94, 143, 196, 0.34);
    border-radius: 999px;
    padding: 3px 12px;
    letter-spacing: 0.02em;
  }
  .screen { flex: 1; padding: 24px 28px; overflow: hidden; display: flex; align-items: flex-start; }
  pre {
    font-family: "Ubuntu Sans Mono", "DejaVu Sans Mono", monospace;
    color: ${FG_DEFAULT};
    white-space: pre;
    width: 100%;
    font-variant-ligatures: none;
  }
  .prompt-user { color: #6ee7a8; font-weight: 700; }
  .prompt-sym  { color: #7285a0; }
  .prompt-cmd  { color: #eef4fb; font-weight: 600; }
  .json-key    { color: #7ab3f0; }
  .json-str    { color: #6ee7a8; }
  .json-num    { color: #f5c969; }
`;

interface SgrState {
  bold: boolean;
  dim: boolean;
  fg: null | number;
  inverse: boolean;
  italic: boolean;
  underline: boolean;
}

/** Layout and content description for one rendered terminal screenshot. */
export interface ShotSpec {
  badge: string;
  contentHtml: string;
  filename: string;
  fontSizePx: number;
  lineHeight: number;
  windowHeightPx: number;
  windowTitle: string;
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function applySgrCode(state: SgrState, code: number): void {
  if (code === 0) {
    state.bold = false;
    state.dim = false;
    state.fg = null;
    state.inverse = false;
    state.italic = false;
    state.underline = false;
  } else if (code === 1) state.bold = true;
  else if (code === 2) state.dim = true;
  else if (code === 3) state.italic = true;
  else if (code === 4) state.underline = true;
  else if (code === 7) state.inverse = true;
  else if (code === 22) {
    state.bold = false;
    state.dim = false;
  } else if (code === 23) state.italic = false;
  else if (code === 24) state.underline = false;
  else if (code === 27) state.inverse = false;
  else if (code === 39) state.fg = null;
  else if (code >= 30 && code <= 37) state.fg = code;
}

function spanFor(chunk: string, state: SgrState): string {
  if (chunk.length === 0) return "";
  const styles: string[] = [];
  const fgHex = state.fg === null ? FG_DEFAULT : (FG_COLORS[state.fg] ?? FG_DEFAULT);
  if (state.inverse) styles.push(`background-color:${fgHex}`, `color:${BG_DEFAULT}`);
  else if (state.fg !== null) styles.push(`color:${fgHex}`);
  if (state.bold) styles.push("font-weight:700");
  if (state.dim) styles.push(state.inverse ? "opacity:0.65" : "color:#7285a0");
  if (state.italic) styles.push("font-style:italic");
  if (state.underline) styles.push("text-decoration:underline;text-underline-offset:3px");
  const escaped = escapeHtml(chunk);
  return styles.length === 0 ? escaped : `<span style="${styles.join(";")}">${escaped}</span>`;
}

/** Converts ANSI SGR escape sequences produced by `browse-style.ts` into styled HTML spans. */
export function ansiToHtml(ansi: string): string {
  const state: SgrState = { bold: false, dim: false, fg: null, inverse: false, italic: false, underline: false };
  let out = "";
  let cursor = 0;
  while (cursor < ansi.length) {
    const start = ansi.indexOf(CSI, cursor);
    if (start === -1) return out + spanFor(ansi.slice(cursor), state);
    out += spanFor(ansi.slice(cursor, start), state);
    const end = ansi.indexOf("m", start + CSI.length);
    if (end === -1) return out + spanFor(ansi.slice(start), state);
    const raw = ansi.slice(start + CSI.length, end);
    for (const code of (raw === "" ? "0" : raw).split(";").map(Number)) applySgrCode(state, code);
    cursor = end + 1;
  }
  return out;
}

/** Applies lightweight syntax colouring to a JSON snippet inside the shell screenshot. */
export function highlightJson(source: string): string {
  return escapeHtml(source)
    .replaceAll(/"([^"]+)"(?=\s*:)/gu, '<span class="json-key">"$1"</span>')
    .replaceAll(/(:\s*)"([^"]+)"/gu, '$1<span class="json-str">"$2"</span>')
    .replaceAll(/\[(\s*)"([^"]+)"/gu, '[$1<span class="json-str">"$2"</span>')
    .replaceAll(/\b(\d+(?:\.\d+)?)\b/gu, '<span class="json-num">$1</span>');
}

/** Builds a standalone 1344x756 HTML document framing one terminal screenshot. */
export function buildTerminalHtml(spec: ShotSpec): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>${BASE_CSS}
  .terminal { height: ${spec.windowHeightPx}px; }
  pre { font-size: ${spec.fontSizePx}px; line-height: ${spec.lineHeight}; }
</style>
</head>
<body>
  <div class="terminal">
    <div class="titlebar">
      <div class="dots"><span class="dot close"></span><span class="dot min"></span><span class="dot max"></span></div>
      <div class="win-title">${escapeHtml(spec.windowTitle)}</div>
      <div class="badge-wrap"><span class="badge">${escapeHtml(spec.badge)}</span></div>
    </div>
    <div class="screen"><pre>${spec.contentHtml}</pre></div>
  </div>
</body>
</html>`;
}

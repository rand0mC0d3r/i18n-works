import fs from "node:fs";
import path from "node:path";

import { formatLanguageList, renderScreen } from "../src/browse-model.js";
import type { BrowseState, ScreenSize } from "../src/browse-model.js";
import { createPaint } from "../src/browse-style.js";
import { createBrowsePhotoFixture } from "./fixture.js";
import type { BrowsePhotoFixture } from "./fixture.js";
import { ansiToHtml, buildTerminalHtml, highlightJson } from "./template.js";
import type { ShotSpec } from "./template.js";

interface TuiShotConfig {
  badge: string;
  filename: string;
  fontSizePx: number;
  lineHeight: number;
  size: ScreenSize;
  state: BrowseState;
  windowHeightPx: number;
}

const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");
const OUTPUT_DIR = path.join(REPO_ROOT, "documentation/src/assets/i18n-works/browse");

const TUI_SHOTS: readonly TuiShotConfig[] = [
  {
    badge: "Language List",
    filename: "languages.svg",
    fontSizePx: 19.5,
    lineHeight: 1.62,
    size: { height: 22, width: 108 },
    state: { selected: 2, view: "languages" },
    windowHeightPx: 590,
  },
  {
    badge: "Compare · Details",
    filename: "compare.svg",
    fontSizePx: 17.5,
    lineHeight: 1.46,
    size: { height: 23, width: 122 },
    state: { left: 2, preview: true, right: 1, row: 1, view: "compare" },
    windowHeightPx: 676,
  },
  {
    badge: "Costs Report",
    filename: "costs.svg",
    fontSizePx: 18.5,
    lineHeight: 1.44,
    size: { height: 21, width: 112 },
    state: { row: 0, selected: 2, view: "costs" },
    windowHeightPx: 668,
  },
  {
    badge: "Confirm Action",
    filename: "force-translate.svg",
    fontSizePx: 19.5,
    lineHeight: 1.62,
    size: { height: 22, width: 108 },
    state: { selected: 2, view: "force-translate" },
    windowHeightPx: 590,
  },
];

function buildShots(fixture: BrowsePhotoFixture): ShotSpec[] {
  const paint = createPaint(true);
  const { costs, inspector, jsonPreview, languages, notice, report } = fixture;
  const prompt = '<span class="prompt-user">~/my-app</span> <span class="prompt-sym">$</span> ';
  const listHtml = [
    `${prompt}<span class="prompt-cmd">npx i18n-works browse --list</span>`,
    ansiToHtml(formatLanguageList(languages, "en", report, paint).join("\n")),
    "",
    `${prompt}<span class="prompt-cmd">npx i18n-works browse --list --json</span>`,
    highlightJson(jsonPreview),
    `${prompt}<span style="background:#7ab3f0;color:#0e141d"> </span>`,
  ].join("\n");

  const tuiSpecs = TUI_SHOTS.map(
    ({ badge, filename, fontSizePx, lineHeight, size, state, windowHeightPx }): ShotSpec => ({
      badge,
      contentHtml: ansiToHtml(
        renderScreen(state, languages, "en", size, paint, inspector, notice, report, undefined, costs),
      ),
      filename,
      fontSizePx,
      lineHeight,
      windowHeightPx,
      windowTitle: "npx i18n-works browse — ~/my-app",
    }),
  );

  return [
    ...tuiSpecs,
    {
      badge: "CI · --list",
      contentHtml: listHtml,
      filename: "list-ci.svg",
      fontSizePx: 18,
      lineHeight: 1.48,
      windowHeightPx: 676,
      windowTitle: "zsh — ~/my-app",
    },
  ];
}

/** Regenerates the `browse` CLI terminal screenshots under `documentation/src/assets/i18n-works/browse/`. */
export async function renderBrowsePhotos(): Promise<string[]> {
  const shots = buildShots(createBrowsePhotoFixture(process.cwd()));
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const written: string[] = [];
  for (const shot of shots) {
    const outPath = path.join(OUTPUT_DIR, shot.filename);
    fs.writeFileSync(outPath, buildTerminalSvg(shot), "utf8");
    written.push(outPath);
  }
  return written;
}

function xmlText(value: string): string {
  return value.replaceAll(/[&<>"']/gu, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char] ?? char);
}

function htmlEntities(value: string): string {
  return value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
}

function contentLines(html: string): string[][] {
  const lines: string[][] = [[]];
  const re = /<span([^>]*)>|<\/span>|<[^>]*>|([^<]+)/gu;
  let color = "#dce7f5";
  for (const match of html.matchAll(re)) {
    if (match[1] !== undefined) {
      const style = match[1];
      color = style.match(/color:([^;"]+)/u)?.[1] ?? (style.includes("prompt-user") ? "#6ee7a8" : color);
    } else if (match[2] !== undefined) {
      const chunks = htmlEntities(match[2]).split("\n");
      chunks.forEach((chunk, index) => {
        if (chunk) lines.at(-1)?.push(`<tspan fill="${color}">${xmlText(chunk)}</tspan>`);
        if (index < chunks.length - 1) lines.push([]);
      });
    } else if (match[0] === "</span>") color = "#dce7f5";
  }
  return lines;
}

function buildTerminalSvg(spec: ShotSpec): string {
  const top = Math.round((756 - spec.windowHeightPx) / 2);
  const lineHeight = spec.fontSizePx * spec.lineHeight;
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="756" viewBox="0 0 1344 756">',
    '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#0b1017"/><stop offset=".55" stop-color="#111a27"/><stop offset="1" stop-color="#0c121b"/></linearGradient></defs>',
    '<rect width="1344" height="756" fill="url(#bg)"/>',
    `<rect x="44" y="${top}" width="1256" height="${spec.windowHeightPx}" rx="16" fill="#0e141d" stroke="#43566f"/>`,
    `<rect x="44" y="${top}" width="1256" height="44" rx="16" fill="#141c28"/><rect x="44" y="${top + 28}" width="1256" height="16" fill="#141c28"/>`,
    `<circle cx="70" cy="${top + 22}" r="6" fill="#e5645c"/><circle cx="90" cy="${top + 22}" r="6" fill="#e8b546"/><circle cx="110" cy="${top + 22}" r="6" fill="#52c065"/>`,
    `<text x="672" y="${top + 27}" text-anchor="middle" fill="#9bb0ca" font-family="Consolas,monospace" font-size="13">${xmlText(spec.windowTitle)}</text>`,
    `<rect x="1110" y="${top + 10}" width="160" height="24" rx="12" fill="#24354b" stroke="#405c7e"/><text x="1122" y="${top + 27}" fill="#a4c4e8" font-family="Consolas,monospace" font-size="11">${xmlText(spec.badge)}</text>`,
  ];
  const lines = contentLines(spec.contentHtml);
  lines.forEach((chunks, index) => {
    const y = top + 44 + 24 + index * lineHeight;
    if (y < top + spec.windowHeightPx - 12) out.push(`<text x="72" y="${y}" xml:space="preserve" font-family="Consolas,monospace" font-size="${spec.fontSizePx}">${chunks.join("")}</text>`);
  });
  out.push("</svg>");
  return out.join("");
}

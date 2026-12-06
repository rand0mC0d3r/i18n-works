import path from "node:path";

import { parseLocation } from "../identity/registry.js";
import type { RegistryEntry } from "../types.js";
import { comparisonRows, messageTotal, translatedCount } from "./browse-data.js";
import type { ComparisonRow, Language } from "./browse-data.js";
import {
  clamp,
  CURSOR,
  fit,
  hints,
  labelled,
  listRow,
  NO_CURSOR,
  paintSegments,
  plain,
  screenLine,
  title,
  windowAround,
} from "./browse-layout.js";
import type { ScreenSize, Segment } from "./browse-layout.js";
import type { CompareState } from "./browse-reduce.js";
import type { Paint } from "./browse-style.js";

/**
 * What the comparison shows about the selected message beyond its translations, read from the registry and the source
 * files.
 */
export interface Inspector {
  /** The registry entry for a message ID, or `undefined` when the registry does not list it. */
  entry(id: string): RegistryEntry | undefined;
  /** The text of a source file, or `undefined` when it cannot be read. */
  readSource(file: string): string | undefined;
}

/** An inspector with no registry and no source files, used when the browser is given none. */
export const NO_INSPECTOR: Inspector = { entry: () => undefined, readSource: () => undefined };

/** Lines drawn around the comparison rows: column headings, two rules, the source line and the key hints. */
const COMPARE_CHROME = 5;
/** Width of the cursor marker that starts each row. */
const GUTTER = 2;
const SEPARATOR = " │ ";
/** Bounds on the details pane, and the narrowest translation column that still leaves room for it. */
const PANE_MIN = 24;
const PANE_MAX = 48;
const MIN_PANE_COLUMN = 12;
const MISSING = "(missing)";
const cell = (value: string | undefined): Segment[] =>
  value === undefined ? [{ role: "missing", text: MISSING }] : [{ text: value }];
const COMPARE_HINTS: [key: string, label: string][] = [
  ["←/→", " left file"],
  ["Tab/Shift+Tab", " right file"],
  ["↑/↓", " row"],
  ["PgUp/PgDn", " page"],
  ["Esc", " languages"],
  ["q", " quit"],
  ["p", " toggle preview"],
];

/** Widths of the translation columns and the details pane. */
interface ColumnLayout {
  column: number;
  pane: number;
}

/**
 * Widths of the translation columns and the details pane. The pane is 0 wide, and hidden, when it is switched off or
 * when the terminal is too narrow to fit both translation columns beside it.
 */
function columnLayout(width: number, preview: boolean): ColumnLayout {
  const fallback = { column: Math.max(8, Math.floor((width - GUTTER - SEPARATOR.length) / 2)), pane: 0 };
  if (!preview) return fallback;
  const pane = clamp(Math.floor(width * 0.4), PANE_MIN, PANE_MAX);
  const column = Math.floor((width - GUTTER - 2 * SEPARATOR.length - pane) / 2);
  return column >= MIN_PANE_COLUMN ? { column, pane } : fallback;
}

/** Two cells side by side, each fitted to `column` and divided by the separator. */
function columnPair(first: Segment[], second: Segment[], column: number): Segment[] {
  return [...fit(first, column), { role: "rule", text: SEPARATOR }, ...fit(second, column)];
}

/** The details-pane cell beside a row, or nothing when the pane is hidden. */
function paneCell(line: Segment[], pane: number, paint: Paint): string {
  return pane === 0 ? "" : paintSegments([{ role: "rule", text: SEPARATOR }, ...fit(line, pane)], paint);
}

/**
 * The 1-based line that `offset` falls on, or `undefined` when the offset is not inside `text`. Stored locations are
 * character offsets, so the line is found by counting the line breaks before the offset.
 */
function lineAt(text: string, offset: number): number | undefined {
  if (!Number.isInteger(offset) || offset < 0 || offset > text.length) return undefined;
  return text.slice(0, offset).split("\n").length;
}

/** The lines of the source around `line` (1-based), numbered, with the target line marked. */
function previewLines(text: string | undefined, line: number | undefined, count: number): Segment[][] {
  if (text === undefined) return [[{ role: "missing", text: "(source file cannot be read)" }]];
  if (line === undefined) return [[{ role: "missing", text: "(the file is shorter than the recorded location)" }]];
  const lines = text.split("\n");
  const target = line - 1;
  const { end, start } = windowAround(target, lines.length, count);
  const gutter = String(end).length;
  return lines.slice(start, end).map((content, offset): Segment[] => {
    const current = start + offset === target;
    return [
      current ? { role: "focus", text: CURSOR } : { text: NO_CURSOR },
      { role: "hint", text: String(start + offset + 1).padStart(gutter) },
      { text: " " },
      { role: current ? "focus" : undefined, text: content.replace(/\r$/u, "").replaceAll("\t", "  ") },
    ];
  });
}

/** The details pane for the selected row: its registry facts, then the source line its location points at. */
function detailPane(row: ComparisonRow | undefined, inspector: Inspector, height: number): Segment[][] {
  if (row === undefined) return [[{ role: "hint", text: "No message selected." }]];
  const heading = title(row.id);
  const entry = inspector.entry(row.id);
  if (entry === undefined) return [heading, [{ role: "missing", text: "(not in the registry)" }]];

  const { file, start } = parseLocation(entry.location);
  const text = inspector.readSource(file);
  const line = text === undefined ? undefined : lineAt(text, start);
  const details: Segment[][] = [
    heading,
    labelled("component", plain(entry.component)),
    labelled("status", plain(entry.status)),
    labelled("first seen", plain(entry.firstSeen.slice(0, 10))),
    labelled("last seen", plain(entry.lastSeen.slice(0, 10))),
    ...(entry.hint === undefined ? [] : [labelled("hint", plain(entry.hint))]),
    ...(entry.autoPlural === true ? [labelled("plural", plain("automatic"))] : []),
    labelled("file", plain(path.relative(process.cwd(), file))),
    labelled("line", line === undefined ? [{ role: "missing", text: "unknown" }] : plain(String(line))),
  ];
  const room = Math.max(0, height - details.length - 2);
  return [...details, [], title("preview"), ...previewLines(text, line, room)].slice(0, height);
}

/** The translation rows in view, each with its details-pane cell, padded with blank rows to the height of the screen. */
function comparisonBody(
  rows: ComparisonRow[],
  state: CompareState,
  size: ScreenSize,
  layout: ColumnLayout,
  paint: Paint,
  inspector: Inspector,
): string[] {
  const { column, pane } = layout;
  const visible = Math.max(1, size.height - COMPARE_CHROME);
  const { end, start } = windowAround(state.row, rows.length, visible);
  const paneLines = pane === 0 ? [] : detailPane(rows.at(state.row), inspector, visible);
  const rowWidth = size.width - (pane === 0 ? 0 : pane + SEPARATOR.length);
  const rowTexts =
    rows.length === 0
      ? [paintSegments(fit([{ role: "hint", text: "no messages in either file." }], rowWidth), paint)]
      : rows
          .slice(start, end)
          .map((row, offset) =>
            listRow(start + offset === state.row, columnPair(cell(row.left), cell(row.right), column), paint),
          );
  return Array.from(
    { length: visible },
    (_, index) => (rowTexts.at(index) ?? "") + paneCell(paneLines.at(index) ?? [], pane, paint),
  );
}

/** The source text of the current row, with a missing source called out. */
function sourceLine(row: ComparisonRow | undefined): Segment[] {
  if (row === undefined) return [];
  return [
    { role: "source", text: "source: " },
    row.source === undefined ? { role: "missing", text: "(not recorded)" } : { role: "source", text: row.source },
  ];
}

export function renderComparison(
  state: CompareState,
  languages: Language[],
  size: ScreenSize,
  paint: Paint,
  inspector: Inspector,
): string {
  const left = languages[state.left];
  const right = languages[state.right];
  const rows = comparisonRows(left.file, right.file);
  const total = messageTotal(languages);
  const layout = columnLayout(size.width, state.preview);
  const rule = paint("rule", "─".repeat(size.width));
  return [
    listRow(
      false,
      columnPair(
        [{ role: "left", text: `${left.locale} (${translatedCount(left)}/${total})` }],
        [{ role: "right", text: `${right.locale} (${translatedCount(right)}/${total})` }],
        layout.column,
      ),
      paint,
    ) + paneCell(title("Details"), layout.pane, paint),
    rule,
    ...comparisonBody(rows, state, size, layout, paint, inspector),
    rule,
    screenLine(sourceLine(rows.at(state.row)), size.width, paint),
    screenLine(hints(COMPARE_HINTS), size.width, paint),
  ].join("\n");
}

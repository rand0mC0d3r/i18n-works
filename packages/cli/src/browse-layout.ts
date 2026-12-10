import type { Paint, Role } from "./browse-style.js";

export interface ScreenSize {
  height: number;
  width: number;
}

/** A run of text drawn in one role. Segments without a role are drawn as they are. */
export interface Segment {
  role?: Role | undefined;
  text: string;
}

/** Width of the labels in the details pane. */
const LABEL_WIDTH = 11;
export const CURSOR = "› ";
export const NO_CURSOR = "  ";

export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
const flatten = (text: string): string => text.replaceAll(/\s*\r?\n\s*/gu, " ");

/** The `[start, end)` slice of `total` rows that keeps `selected` in view, centred where possible. */
export function windowAround(selected: number, total: number, visible: number): { end: number; start: number } {
  const size = Math.max(1, visible);
  const start = clamp(selected - Math.floor(size / 2), 0, Math.max(0, total - size));
  return { end: Math.min(total, start + size), start };
}

/** Draws the segments with `paint`. With `plainPaint` this is the plain text. */
export const paintSegments = (segments: Segment[], paint: Paint): string =>
  segments.map(({ role, text }) => (role === undefined ? text : paint(role, text))).join("");

const textLength = (segments: Segment[]): number => segments.reduce((sum, { text }) => sum + text.length, 0);

/** Flattens the segments onto one line and shortens them to `width` characters, ending with an ellipsis when cut. */
function clip(segments: Segment[], width: number): Segment[] {
  const flat = segments.map(({ role, text }) => ({ role, text: flatten(text) }));
  if (textLength(flat) <= width) return flat;
  const kept: Segment[] = [];
  let budget = Math.max(0, width - 1);
  for (const segment of flat) {
    const text = segment.text.slice(0, budget);
    if (text.length > 0) kept.push({ role: segment.role, text });
    budget -= text.length;
  }
  return [...kept, { role: kept.at(-1)?.role, text: "…" }];
}

/** Clips the segments to `width` and pads them with spaces, so that a cell always takes exactly `width` columns. */
export function fit(segments: Segment[], width: number): Segment[] {
  const clipped = clip(segments, width);
  const used = textLength(clipped);
  return used < width ? [...clipped, { text: " ".repeat(width - used) }] : clipped;
}

export const screenLine = (segments: Segment[], width: number, paint: Paint): string =>
  paintSegments(clip(segments, width), paint);

/** Key hints: each key is highlighted and its label dimmed. */
export function hints(items: [key: string, label: string][]): Segment[] {
  const segments: Segment[] = [];
  for (const [index, [key, label]] of items.entries()) {
    if (index > 0) segments.push({ role: "hint", text: " · " });
    segments.push({ role: "key", text: key }, { role: "hint", text: label });
  }
  return segments;
}

/** One row of a list. The selected row gets the cursor marker, and its content is drawn inverted. */
export function listRow(selected: boolean, content: Segment[], paint: Paint): string {
  if (!selected) return NO_CURSOR + paintSegments(content, paint);
  return paint("cursor", CURSOR) + paint("selected", paintSegments(content, paint));
}

/** A label and its value on one line of the details pane. */
export const labelled = (label: string, value: Segment[]): Segment[] => [
  { role: "hint", text: label.padEnd(LABEL_WIDTH) },
  ...value,
];

export const plain = (text: string): Segment[] => [{ text }];
export const title = (text: string): Segment[] => [{ role: "title", text }];

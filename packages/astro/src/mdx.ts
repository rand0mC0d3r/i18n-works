import { basename, extname } from "node:path";

import { parseScript } from "@i18n-works/compiler";
import type { SourceRegion } from "@i18n-works/compiler";

const FRONTMATTER_OPEN = /^---(?:\r?\n)/;
const FRONTMATTER_CLOSE = /\r?\n---(?:\r?\n|$)/;
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;
const ESM_START = /^(?:import|export)\s/;

/** Returns the index immediately after a leading YAML frontmatter block, or `0` if none is present. */
export function mdxFrontmatterEnd(code: string): number {
  const open = FRONTMATTER_OPEN.exec(code);
  if (!open) return 0;
  const rest = code.slice(open[0].length);
  const close = FRONTMATTER_CLOSE.exec(rest);
  if (!close) return 0;
  return open[0].length + close.index + close[0].length;
}

/** Finds the end index (exclusive) of a fenced code block starting at `lineStart`. */
function skipFencedBlock(code: string, lineStart: number, fence: string): number {
  const [char] = fence;
  const minLen = fence.length;
  let pos = code.indexOf("\n", lineStart);
  if (pos === -1) return code.length;
  pos += 1;
  const closeRe = new RegExp(`^ {0,3}${char}{${minLen},}[ \\t]*(?:\\r?$)`);
  while (pos < code.length) {
    const nl = code.indexOf("\n", pos);
    const lineEnd = nl === -1 ? code.length : nl;
    if (closeRe.test(code.slice(pos, lineEnd))) {
      return nl === -1 ? code.length : nl + 1;
    }
    if (nl === -1) return code.length;
    pos = nl + 1;
  }
  return code.length;
}

/** Finds the end index (exclusive) of an inline code span starting at `start` (first backtick). */
function skipInlineCode(code: string, start: number): number {
  let end = start;
  while (end < code.length && code[end] === "`") end += 1;
  const tickCount = end - start;
  const needle = "`".repeat(tickCount);
  let pos = end;
  while (pos < code.length) {
    const found = code.indexOf(needle, pos);
    if (found === -1) return end;
    let after = found + tickCount;
    if (code[after] === "`") {
      while (after < code.length && code[after] === "`") after += 1;
      pos = after;
      continue;
    }
    return after;
  }
  return end;
}

/** Advances past a quoted string literal starting at `start`. */
function skipQuoted(code: string, start: number): number {
  const quote = code[start];
  let pos = start + 1;
  while (pos < code.length) {
    const ch = code[pos];
    if (ch === "\\") {
      pos += 2;
      continue;
    }
    if (ch === quote) return pos + 1;
    pos += 1;
  }
  return code.length;
}

/** Advances past a JS comment (`//...` or `/*...*\/`) starting at `start`, or returns `start` if not a comment. */
function skipComment(code: string, start: number): number {
  if (code[start] !== "/") return start;
  const next = code[start + 1];
  if (next === "/") {
    const nl = code.indexOf("\n", start + 2);
    return nl === -1 ? code.length : nl + 1;
  }
  if (next === "*") {
    const close = code.indexOf("*/", start + 2);
    return close === -1 ? code.length : close + 2;
  }
  return start;
}

/** Finds the index of the matching `}` for an expression opening at `openBrace`, or `-1` if unterminated. */
function findMatchingBrace(code: string, openBrace: number): number {
  let depth = 1;
  let pos = openBrace + 1;
  while (pos < code.length) {
    const ch = code[pos];
    if (ch === "'" || ch === '"' || ch === "`") {
      pos = skipQuoted(code, pos);
      continue;
    }
    if (ch === "/") {
      const afterComment = skipComment(code, pos);
      if (afterComment > pos) {
        pos = afterComment;
        continue;
      }
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return pos;
    }
    pos += 1;
  }
  return -1;
}

/**
 * Finds the end index (exclusive) of a top-level ESM `import` or `export` statement starting at `start`. Handles
 * multi-line statements by tracking bracket/brace depth and quotes.
 */
function skipEsmStatement(code: string, start: number): number {
  let depth = 0;
  let pos = start;
  while (pos < code.length) {
    const ch = code[pos];
    if (ch === "'" || ch === '"' || ch === "`") {
      pos = skipQuoted(code, pos);
      continue;
    }
    if (ch === "/") {
      const afterComment = skipComment(code, pos);
      if (afterComment > pos) {
        pos = afterComment;
        continue;
      }
    }
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (ch === ";" && depth === 0) return pos + 1;
    else if (ch === "\n" && depth === 0) return pos + 1;
    pos += 1;
  }
  return code.length;
}

interface MdxScanState {
  atLineStart: boolean;
  component: string;
  filename: string;
  pos: number;
  regions: SourceRegion[];
}

function consumeLineStart(code: string, state: MdxScanState): boolean {
  const nl = code.indexOf("\n", state.pos);
  const line = code.slice(state.pos, nl === -1 ? code.length : nl);
  const fenceMatch = FENCE_OPEN.exec(line);
  if (fenceMatch) {
    state.pos = skipFencedBlock(code, state.pos, fenceMatch[1]);
    state.atLineStart = true;
    return true;
  }
  if (ESM_START.test(line)) {
    const end = skipEsmStatement(code, state.pos);
    state.regions.push({
      component: state.component,
      offset: state.pos,
      root: parseScript(code.slice(state.pos, end), state.filename),
    });
    state.pos = end;
    state.atLineStart = state.pos > 0 && code[state.pos - 1] === "\n";
    return true;
  }
  return false;
}

/**
 * Splits an MDX file into its ESM `import`/`export` statements and its `{...}` JSX/MDX expressions, skipping YAML
 * frontmatter, fenced code blocks, inline code spans, and backslash-escaped braces.
 *
 * @throws SyntaxError if an ESM statement or expression is not valid JavaScript.
 */
export function parseMdx(code: string, filename: string): SourceRegion[] {
  const state: MdxScanState = {
    atLineStart: true,
    component: basename(filename, extname(filename)),
    filename,
    pos: mdxFrontmatterEnd(code),
    regions: [],
  };

  while (state.pos < code.length) {
    if (state.atLineStart && consumeLineStart(code, state)) continue;
    const ch = code[state.pos];
    if (ch === "\\" && state.pos + 1 < code.length) {
      state.atLineStart = false;
      state.pos += 2;
      continue;
    }
    if (ch === "`") {
      state.atLineStart = false;
      state.pos = skipInlineCode(code, state.pos);
      continue;
    }
    if (ch === "{") {
      const close = findMatchingBrace(code, state.pos);
      if (close === -1) throw new SyntaxError(`${filename}: Unterminated JSX expression.`);
      const text = code.slice(state.pos + 1, close);
      if (text.trim() !== "") {
        state.regions.push({
          component: state.component,
          offset: state.pos,
          root: parseScript(`[${text}\n]`, filename),
        });
      }
      state.pos = close + 1;
      state.atLineStart = false;
      continue;
    }
    state.atLineStart = ch === "\n";
    state.pos += 1;
  }

  return state.regions;
}

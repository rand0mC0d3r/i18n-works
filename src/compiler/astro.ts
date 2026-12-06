import { basename, extname } from "node:path";

import type * as AstroCompiler from "@astrojs/compiler/sync";
import type { DiagnosticSeverity } from "@astrojs/compiler/types";

import { parseScript, type SourceRegion } from "./ast.js";
import { loadPeer } from "./peer.js";

/** The subset of Astro's AST that extraction reads. Each field is only present on the node kinds that use it. */
interface AstroNode {
  attributes?: AstroNode[];
  children?: AstroNode[];
  kind: string;
  name: string;
  position: { end: { offset: number }; start: { offset: number } };
  type: string;
  value: string;
}

interface Span {
  end: number;
  start: number;
}

/** Astro's `DiagnosticSeverity.Error`. The enum is type-only in the compiler's declarations, so the value is inlined. */
const ERROR_SEVERITY: DiagnosticSeverity.Error = 1;
/** Length of the opening `---` fence of frontmatter. */
const FENCE_LENGTH = 3;

let compiler: typeof AstroCompiler | undefined;

/**
 * Splits an Astro component into its frontmatter script and its template. Each `{...}` expression in the template is
 * parsed as its own region, and so is each expression attribute, such as `title={t("x")}`. Expressions are not
 * descended into once collected, because the region already covers their nested markup.
 *
 * @throws SyntaxError if Astro reports an error, or a frontmatter or expression is not valid JavaScript.
 */
export function parseAstro(code: string, filename: string): SourceRegion[] {
  compiler ??= loadPeer("@astrojs/compiler/sync", "@astrojs/compiler", "Astro") as typeof AstroCompiler;
  const { ast, diagnostics } = compiler.parse(code, { position: true });
  const error = diagnostics.find((diagnostic) => diagnostic.severity === ERROR_SEVERITY);
  if (error) throw new SyntaxError(`${filename}: ${error.text}`);

  const toIndex = byteIndexMap(code);
  const component = basename(filename, extname(filename));
  const regions: SourceRegion[] = [];

  const addRegion = (start: number, end: number): void => {
    const text = code.slice(start, end);
    if (text.trim() === "") return;
    // Brackets accept a comment-only expression, which parentheses reject. A line break before `]` keeps a trailing line
    // comment from swallowing it. Both are one character, so the offset is the same.
    regions.push({ component, offset: start - 1, root: parseScript(`[${text}\n]`, filename) });
  };

  const addAttribute = (attribute: AstroNode): void => {
    // The position points at the attribute name, and the value is raw text after `={`.
    const nameStart = toIndex(attribute.position.start.offset);
    const valueStart = code.indexOf(attribute.value, nameStart + attribute.name.length);
    addRegion(valueStart, valueStart + attribute.value.length);
  };

  const collect = (node: AstroNode): void => {
    if (node.type === "frontmatter") {
      const valueStart = toIndex(node.position.start.offset) + FENCE_LENGTH;
      regions.push({ component, offset: valueStart, root: parseScript(node.value, filename) });
      return;
    }
    if (node.type === "expression") {
      const span = spanOf(node, toIndex);
      if (span) addRegion(span.start, span.end);
      return;
    }
    for (const attribute of node.attributes ?? []) {
      if (attribute.kind === "expression") addAttribute(attribute);
    }
    for (const child of node.children ?? []) collect(child);
  };

  collect(ast as unknown as AstroNode);
  return regions;
}

/** Source span of a template node, or `undefined` when it has no source text to extract, such as a comment. */
function spanOf(node: AstroNode, toIndex: (offset: number) => number): Span | undefined {
  if (node.type === "comment") return undefined;
  if (node.type === "expression") return spanOfChildren(node.children ?? [], toIndex);
  const start = toIndex(node.position.start.offset);
  // Astro's text end positions are not reliable, but the value is the raw source text.
  if (node.type === "text") return { end: start + node.value.length, start };
  return { end: toIndex(node.position.end.offset), start };
}

/** Span from the first child that has text to the last one, so an expression keeps the markup between its ends. */
function spanOfChildren(children: AstroNode[], toIndex: (offset: number) => number): Span | undefined {
  const spans = children.map((child) => spanOf(child, toIndex)).filter((span): span is Span => span !== undefined);
  if (spans.length === 0) return undefined;
  return { end: spans[spans.length - 1].end, start: spans[0].start };
}

/**
 * Where `import` statements go in an Astro file: just after the opening fence of the frontmatter. Imports are only
 * injected for files that import `t()`, and those always have frontmatter.
 */
export const ASTRO_IMPORT_OFFSET = FENCE_LENGTH;

/**
 * Astro reports UTF-8 byte offsets, while the rest of the plugin uses string indices. This returns a converter from one
 * to the other. ASCII-only source has the same offsets, so it skips the table.
 */
function byteIndexMap(code: string): (offset: number) => number {
  const byteLength = Buffer.byteLength(code);
  if (byteLength === code.length) return (offset) => offset;
  const map = new Uint32Array(byteLength + 1);
  let byte = 0;
  for (let index = 0; index < code.length;) {
    const codePoint = code.codePointAt(index) as number;
    const width = Buffer.byteLength(String.fromCodePoint(codePoint));
    map.fill(index, byte, byte + width);
    byte += width;
    index += codePoint > 0xffff ? 2 : 1;
  }
  map[byte] = code.length;
  return (offset) => map[offset];
}

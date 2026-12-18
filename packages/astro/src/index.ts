import { createRequire } from "node:module";
import { basename, extname } from "node:path";

import type * as AstroCompiler from "@astrojs/compiler/sync";
import type { DiagnosticSeverity } from "@astrojs/compiler/types";
import { loadPeer, parseScript } from "@i18n-works/compiler";
import type { SourceAdapter, SourceRegion } from "@i18n-works/compiler";

import { mdxFrontmatterEnd, parseMdx } from "./mdx.js";

export { parseMdx } from "./mdx.js";

const requireFrom = createRequire(import.meta.url);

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
 * Astro reports UTF-8 byte offsets, while the rest of the plugin uses string indices. This returns a converter from one
 * to the other. ASCII-only source has the same offsets, so it skips the table.
 */
function byteIndexMap(code: string): (offset: number) => number {
  const byteLength = Buffer.byteLength(code);
  if (byteLength === code.length) return (offset) => offset;
  const map = new Uint32Array(byteLength + 1);
  let byte = 0;
  let index = 0;
  for (const char of code) {
    const width = Buffer.byteLength(char);
    map.fill(index, byte, byte + width);
    byte += width;
    index += char.length;
  }
  map[byte] = code.length;
  return (offset) => map[offset];
}

/**
 * Source span of a template node, or `undefined` when it has no source text to extract, such as a comment. An
 * expression spans from its first child that has text to its last one, so it keeps the markup between its ends.
 */
function spanOf(node: AstroNode, toIndex: (offset: number) => number): Span | undefined {
  if (node.type === "comment") return undefined;
  if (node.type === "expression") {
    const spans = (node.children ?? [])
      .map((child) => spanOf(child, toIndex))
      .filter((span): span is Span => span !== undefined);
    const last = spans.at(-1);
    if (last === undefined) return undefined;
    return { end: last.end, start: spans[0].start };
  }
  const start = toIndex(node.position.start.offset);
  // Astro's text end positions are not reliable, but the value is the raw source text.
  if (node.type === "text") return { end: start + node.value.length, start };
  return { end: toIndex(node.position.end.offset), start };
}

/**
 * Splits an Astro component into its frontmatter script and its template. Each `{...}` expression in the template is
 * parsed as its own region, and so is each expression attribute, such as `title={t("x")}`. Expressions are not
 * descended into once collected, because the region already covers their nested markup.
 *
 * @throws SyntaxError if Astro reports an error, or a frontmatter or expression is not valid JavaScript.
 */
export function parseAstro(code: string, filename: string): SourceRegion[] {
  compiler ??= loadPeer("@astrojs/compiler/sync", "@astrojs/compiler", "Astro", requireFrom) as typeof AstroCompiler;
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
    // Comment from swallowing it. Both are one character, so the offset is the same.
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

/**
 * Where `import` statements go in an Astro file: just after the opening fence of the frontmatter. Imports are only
 * injected for files that import `t()`, and those always have frontmatter.
 */
const ASTRO_IMPORT_OFFSET = FENCE_LENGTH;

/**
 * Handles `.astro` components and `.mdx` documents: frontmatter/ESM and markup expressions are searched. Imports go
 * after the opening `---` fence in `.astro` files, and after YAML frontmatter (or at offset `0`) in `.mdx`.
 */
export const astroAdapter: SourceAdapter = {
  extensions: [".astro", ".mdx"],
  importSlot: (code, filename) => {
    if (extname(filename) === ".mdx") {
      const offset = mdxFrontmatterEnd(code);
      return { format: (imports) => (offset === 0 ? `${imports}\n` : `\n${imports}\n`), offset };
    }
    return { format: (imports) => `\n${imports}`, offset: ASTRO_IMPORT_OFFSET };
  },
  parse: (code, filename) => (extname(filename) === ".mdx" ? parseMdx(code, filename) : parseAstro(code, filename)),
};

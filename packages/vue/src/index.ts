import { createRequire } from "node:module";
import { basename, extname } from "node:path";

import { loadPeer, parseScript } from "@i18n-works/compiler";
import type { SourceAdapter, SourceRegion } from "@i18n-works/compiler";
import type * as VueCompiler from "vue/compiler-sfc";

const requireFrom = createRequire(import.meta.url);

/**
 * Node kinds from `@vue/compiler-core`. The enum is not available at runtime without the compiler, so the values are
 * inlined.
 */
const NODE_INTERPOLATION = 5;
const NODE_DIRECTIVE = 7;

/** Opening text of a `v-on` handler wrapped as a function body. Its length is the offset back to the handler's start. */
const STATEMENTS_PREFIX = "(() => {\n";

/** The subset of Vue's template AST that extraction reads. Each field is only present on the node kinds that use it. */
interface TemplateNode {
  children?: TemplateNode[];
  content?: TemplateExpression;
  exp?: TemplateExpression;
  forParseResult?: { source: TemplateExpression };
  loc?: TemplateExpression["loc"];
  name?: string;
  props?: TemplateNode[];
  type: number;
}

interface TemplateExpression {
  loc: { end: { offset: number }; start: { offset: number } };
}

let compiler: typeof VueCompiler | undefined;

/**
 * Parses an SFC with Vue's compiler. The descriptor's block positions and the template's expression positions are
 * offsets into the file.
 *
 * @throws SyntaxError if Vue reports an error in the file.
 */
function parseDescriptor(code: string, filename: string): VueCompiler.SFCDescriptor {
  compiler ??= loadPeer("vue/compiler-sfc", "vue", "Vue", requireFrom) as typeof VueCompiler;
  const { descriptor, errors } = compiler.parse(code, { filename });
  if (errors.length > 0) {
    const [error] = errors;
    throw new SyntaxError(`${filename}: ${typeof error === "string" ? error : error.message}`);
  }
  return descriptor;
}

/** Parses the source of a `<script>` or `<script setup>` block, which is valid JavaScript or TypeScript on its own. */
function scriptRegion(
  code: string,
  block: VueCompiler.SFCScriptBlock,
  filename: string,
  component?: string,
): SourceRegion {
  const { end, start } = block.loc;
  const root = parseScript(code.slice(start.offset, end.offset), filename);
  return component === undefined ? { offset: start.offset, root } : { component, offset: start.offset, root };
}

/**
 * Parses each template expression as its own region. A directive's value is an expression, except `v-on` handlers,
 * which may be statements, and `v-for`, whose source is the only part that is an expression. Slot bindings are not
 * read.
 */
function templateRegions(code: string, template: TemplateNode, filename: string, component: string): SourceRegion[] {
  const regions: SourceRegion[] = [];

  const addExpression = (exp: TemplateExpression | undefined, statements: boolean): void => {
    if (exp === undefined) return;
    const start = exp.loc.start.offset;
    const text = code.slice(start, exp.loc.end.offset);
    if (text.trim() === "") return;
    if (statements) {
      const root = parseScript(`${STATEMENTS_PREFIX}${text}\n})`, filename);
      regions.push({ component, offset: start - STATEMENTS_PREFIX.length, root });
      return;
    }
    // Brackets accept an object literal, which braces would read as a block. The line break keeps a trailing line
    // Comment from swallowing the closing bracket.
    regions.push({ component, offset: start - 1, root: parseScript(`[${text}\n]`, filename) });
  };

  const addDirective = (directive: TemplateNode): void => {
    if (directive.name === "slot") return;
    if (directive.name === "for") {
      addExpression(directive.forParseResult?.source, false);
      return;
    }
    addExpression(directive.exp, directive.name === "on");
  };

  const collect = (node: TemplateNode): void => {
    if (node.type === NODE_INTERPOLATION) addExpression(node.content, false);
    for (const prop of node.props ?? []) {
      if (prop.type === NODE_DIRECTIVE) addDirective(prop);
    }
    for (const child of node.children ?? []) collect(child);
  };

  collect(template);
  return regions;
}

/**
 * Splits a Vue component into its scripts and its template. When a `<script setup>` holds the component, the plain
 * `<script>` is module-level code and is named `<module>`. Otherwise the plain `<script>` defines the component, so it
 * is named after the file.
 *
 * @throws SyntaxError if Vue reports an error in the file, or a script or expression is not valid JavaScript.
 */
export function parseVue(code: string, filename: string): SourceRegion[] {
  const { script, scriptSetup, template } = parseDescriptor(code, filename);
  const component = basename(filename, extname(filename));
  const regions: SourceRegion[] = [];
  if (script) regions.push(scriptRegion(code, script, filename, scriptSetup ? undefined : component));
  if (scriptSetup) regions.push(scriptRegion(code, scriptSetup, filename, component));
  if (template?.ast) {
    regions.push(...templateRegions(code, template.ast as unknown as TemplateNode, filename, component));
  }
  return regions;
}

/**
 * Where `import` statements go in a Vue file: just after the opening tag of `<script setup>`, or of the plain
 * `<script>` when there is no setup block. Imports are only injected for files that import `t()`, and those always have
 * a script.
 */
export function vueImportOffset(code: string, filename: string): number {
  const { script, scriptSetup } = parseDescriptor(code, filename);
  const block = scriptSetup ?? script;
  return block ? block.loc.start.offset : 0;
}

/**
 * Returns the quote that wraps the attribute value holding `offset`, such as `"` in `:title="t('Save')"`, or
 * `undefined` when `offset` is not inside a quoted attribute value.
 */
function attributeQuote(node: TemplateNode, code: string, offset: number): string | undefined {
  for (const prop of node.props ?? []) {
    if (prop.loc === undefined || offset < prop.loc.start.offset || offset >= prop.loc.end.offset) continue;
    return code.slice(prop.loc.start.offset, prop.loc.end.offset).match(/[=]\s*(["'])/u)?.[1];
  }
  for (const child of node.children ?? []) {
    const quote = attributeQuote(child, code, offset);
    if (quote !== undefined) return quote;
  }
  return undefined;
}

/**
 * Escapes an expression that lands inside a quoted attribute value, where a raw quote would end the value. Vue decodes
 * entities in attribute values, so the escaped expression compiles to the same JavaScript.
 */
function fitVueExpression(code: string, filename: string, offset: number, expression: string): string {
  const template = parseDescriptor(code, filename).template?.ast as unknown as TemplateNode | undefined;
  const quote = template === undefined ? undefined : attributeQuote(template, code, offset);
  if (quote === undefined) return expression;
  const [quotePattern, entity] = quote === '"' ? [/"/gu, "&quot;"] : [/'/gu, "&apos;"];
  return expression.replaceAll("&", "&amp;").replaceAll(quotePattern, entity);
}

/** Handles `.vue` components: their scripts and template expressions are searched, and imports go inside the script. */
export const vueAdapter: SourceAdapter = {
  extensions: [".vue"],
  fitExpression: fitVueExpression,
  importSlot: (code, filename) => ({
    format: (imports) => `\n${imports}`,
    offset: vueImportOffset(code, filename),
  }),
  parse: parseVue,
};

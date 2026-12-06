import { argumentNames } from "../icu.js";
import { createFingerprint, normalizeSource } from "../identity/fingerprint.js";
import type { ExtractedMessage } from "../types.js";
import { isStringLiteral, type Node, type ParsedSource, type SourceRegion, walk } from "./ast.js";
import { parseSource } from "./parse.js";
import { RUNTIME_MODULE } from "./transform.js";

// `t("...")`, `tt("...", values)`, `tauto("...", values, hint)` and `tauto("...", hint)` imported from the runtime module mark strings for translation.
const TRANSLATE_FN = "t";
const AUTO_PLURAL_FN = "tt";
const HINTED_FN = "tauto";
/** `component` value for calls outside any function, which run once when the module is imported. */
export const MODULE_SCOPE = "<module>";

const hasLetter = (text: string): boolean => /[A-Za-z]/u.test(text);

/** Throws when a message with values is not valid ICU, naming the file so the build error points at it. */
function checkIcu(source: string, filename: string): void {
  try {
    argumentNames(source);
  } catch (error) {
    throw new SyntaxError(`${filename}: t() message is not valid ICU MessageFormat: ${(error as Error).message}`, {
      cause: error,
    });
  }
}

/**
 * Local names bound to `t` by imports from the runtime module. Only calls through these bindings are extracted, so an
 * unrelated `t()` from another library is left alone. Svelte and Astro files import in their script and call in their
 * markup, so the bindings of every region are merged.
 */
function translateBindings(regions: SourceRegion[]): { t: Set<string>; tauto: Set<string>; tt: Set<string> } {
  const names = { t: new Set<string>(), tauto: new Set<string>(), tt: new Set<string>() };
  for (const { root } of regions) {
    if (root.type !== "Program") continue;
    for (const statement of root.body) {
      if (statement.type !== "ImportDeclaration" || statement.source.value !== RUNTIME_MODULE) continue;
      for (const specifier of statement.specifiers) {
        if (specifier.type !== "ImportSpecifier") continue;
        const imported = specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.imported.value;
        if (imported === TRANSLATE_FN) names.t.add(specifier.local.name);
        if (imported === AUTO_PLURAL_FN) names.tt.add(specifier.local.name);
        if (imported === HINTED_FN) names.tauto.add(specifier.local.name);
      }
    }
  }
  return names;
}

const isFunction = (node: Node, parent: Node | undefined): boolean => {
  if (node.type === "FunctionExpression") {
    // Methods are not function expressions in Babel, so they are skipped here to keep component names identical.
    const isMethod =
      parent?.type === "MethodDefinition" || (parent?.type === "Property" && (parent.method || parent.kind !== "init"));
    return !isMethod;
  }
  return node.type === "FunctionDeclaration" || node.type === "ArrowFunctionExpression";
};

/**
 * Finds `t("...")` calls in a module, where `t` is imported from the runtime module and the first argument is a string
 * literal containing letters. An optional second argument holds values for ICU placeholders, such as `t("{count}
 * files", { count })`; the source is then validated as ICU. `tt()` accepts an optional third string hint describing
 * special count wording for providers. `tauto()` takes an optional third hint as English context for any message, or a
 * string second argument as that hint when there are no values. The calls stay in the source; the transform replaces
 * them later.
 *
 * @param code Source text of the module.
 * @param filename Used for parsing and recorded on each message.
 * @param parsed The module's AST, when the caller already has it.
 * @returns The extracted messages, sorted by their start offset in `code`. A module that does not mention the runtime
 *   module cannot import `t`, so it returns no messages without being parsed.
 * @throws SyntaxError if `code` cannot be parsed, or a message with values is not valid ICU.
 */
export function extractMessages(code: string, filename: string, parsed?: ParsedSource): ExtractedMessage[] {
  if (parsed === undefined && !code.includes(RUNTIME_MODULE)) return [];
  const { regions } = parsed ?? parseSource(code, filename);
  const translateNames = translateBindings(regions);
  const found: ExtractedMessage[] = [];
  for (const region of regions) {
    const { offset, root } = region;
    walk(root, (node, ancestors) => {
      if (node.type !== "CallExpression" || node.callee.type !== "Identifier") return;
      const autoPlural = translateNames.tt.has(node.callee.name);
      const hinted = autoPlural || translateNames.tauto.has(node.callee.name);
      if (!hinted && !translateNames.t.has(node.callee.name)) return;
      // `tauto("...", "hint")` overloads the values argument with a string hint, so the call has no values.
      const hintOnly = translateNames.tauto.has(node.callee.name) && isStringLiteral(node.arguments.at(1));
      if (node.arguments.length > (hinted && !hintOnly ? 3 : 2)) return;
      const [argument] = node.arguments;
      const values = hintOnly ? undefined : node.arguments.at(1);
      const hintArgument = hinted ? node.arguments.at(hintOnly ? 1 : 2) : undefined;
      if (!isStringLiteral(argument) || values?.type === "SpreadElement") return;
      if (hintArgument !== undefined && !isStringLiteral(hintArgument)) return;
      const source = normalizeSource(argument.value);
      if (!source || !hasLetter(source)) return;
      if (values) checkIcu(source, filename);
      const hint = isStringLiteral(hintArgument) ? normalizeSource(hintArgument.value) : undefined;
      found.push({
        autoPlural: autoPlural || undefined,
        component: componentName(ancestors, region.component ?? MODULE_SCOPE),
        end: offset + node.end,
        file: filename,
        fingerprint: createFingerprint({ autoPlural, hint, source }),
        hint: hint !== undefined && hint.length > 0 ? hint : undefined,
        source,
        start: offset + node.start,
        valuesStart: values === undefined ? undefined : offset + values.start,
      });
    });
  }
  return found.toSorted((a, b) => a.start - b.start);
}

/**
 * `ancestors` runs from the root to the parent of the node being inspected, so the enclosing function's parent is one
 * step back. `fallback` names calls outside any function.
 */
function componentName(ancestors: Node[], fallback: string): string {
  let index = ancestors.length - 1;
  while (index >= 0 && !isFunction(ancestors[index], ancestors[index - 1])) index--;
  if (index < 0) return fallback;
  const fn = ancestors[index];
  const parent = index > 0 ? ancestors[index - 1] : undefined;
  if (parent?.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
  if (fn.type === "FunctionDeclaration" && fn.id) return fn.id.name;
  return "<anonymous>";
}

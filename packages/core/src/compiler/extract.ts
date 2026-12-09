import { argumentNames } from "../icu.js";
import { createFingerprint, normalizeSource } from "../identity/fingerprint.js";
import type { ExtractedMessage } from "../types.js";
import type { SourceAdapter } from "./adapter.js";
import { componentName, isStringLiteral, walk } from "./ast.js";
import type { Node, ParsedSource, SourceRegion, StringLiteral } from "./ast.js";
import { RUNTIME_MODULE } from "./modules.js";
import { parseSource } from "./parse.js";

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
 * unrelated `t()` from another library is left alone. Svelte, Vue and Astro files import in their script and call in
 * their markup, so the bindings of every region are merged.
 */
function translateBindings(regions: SourceRegion[]): TranslateNames {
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

/** Local names bound to the translation functions, as returned by {@link translateBindings}. */
interface TranslateNames {
  t: Set<string>;
  tauto: Set<string>;
  tt: Set<string>;
}

/** The arguments of a translation call that the message is built from. */
interface TranslationCall {
  argument: StringLiteral;
  autoPlural: boolean;
  hintArgument: Node | undefined;
  values: Node | undefined;
}

/**
 * The arguments of a translation call, or `undefined` when the node is not one or its arguments do not fit its shape.
 * Calls with spread values are skipped rather than reported.
 */
function translationCall(node: Node, names: TranslateNames): TranslationCall | undefined {
  if (node.type !== "CallExpression" || node.callee.type !== "Identifier") return undefined;
  const autoPlural = names.tt.has(node.callee.name);
  const hinted = autoPlural || names.tauto.has(node.callee.name);
  if (!hinted && !names.t.has(node.callee.name)) return undefined;
  // `tauto("...", "hint")` overloads the values argument with a string hint, so the call has no values.
  const hintOnly = names.tauto.has(node.callee.name) && isStringLiteral(node.arguments.at(1));
  if (node.arguments.length > (hinted && !hintOnly ? 3 : 2)) return undefined;
  const [argument] = node.arguments;
  const values = hintOnly ? undefined : node.arguments.at(1);
  const hintArgument = hinted ? node.arguments.at(hintOnly ? 1 : 2) : undefined;
  if (!isStringLiteral(argument) || values?.type === "SpreadElement") return undefined;
  if (hintArgument !== undefined && !isStringLiteral(hintArgument)) return undefined;
  return { argument, autoPlural, hintArgument, values };
}

/** The message a node contributes, or `undefined` when it is not a translation call with a literal source. */
function messageOf(
  node: Node,
  ancestors: Node[],
  region: SourceRegion,
  names: TranslateNames,
  filename: string,
): ExtractedMessage | undefined {
  const call = translationCall(node, names);
  if (call === undefined) return undefined;
  const { argument, autoPlural, hintArgument, values } = call;
  const source = normalizeSource(argument.value);
  if (!source || !hasLetter(source)) return undefined;
  if (values) checkIcu(source, filename);
  const hint = isStringLiteral(hintArgument) ? normalizeSource(hintArgument.value) : undefined;
  return {
    autoPlural: autoPlural || undefined,
    component: componentName(ancestors, region.component ?? MODULE_SCOPE),
    end: region.offset + node.end,
    file: filename,
    fingerprint: createFingerprint({ autoPlural, hint, source }),
    hint: hint !== undefined && hint.length > 0 ? hint : undefined,
    source,
    start: region.offset + node.start,
    valuesStart: values === undefined ? undefined : region.offset + values.start,
  };
}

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
 * @param adapters Source adapters used to split files they handle, such as Svelte components, into script and markup.
 * @returns The extracted messages, sorted by their start offset in `code`. A module that does not mention the runtime
 *   module cannot import `t`, so it returns no messages without being parsed.
 * @throws SyntaxError if `code` cannot be parsed, or a message with values is not valid ICU.
 */
export function extractMessages(
  code: string,
  filename: string,
  parsed?: ParsedSource,
  adapters: readonly SourceAdapter[] = [],
): ExtractedMessage[] {
  if (parsed === undefined && !code.includes(RUNTIME_MODULE)) return [];
  const { regions } = parsed ?? parseSource(code, filename, adapters);
  const translateNames = translateBindings(regions);
  const found: ExtractedMessage[] = [];
  for (const region of regions) {
    walk(region.root, (node, ancestors) => {
      const message = messageOf(node, ancestors, region, translateNames, filename);
      if (message) found.push(message);
    });
  }
  return found.toSorted((a, b) => a.start - b.start);
}

import type { Catalog, ResolvedMessage } from "@i18n-works/core";
import { MagicString } from "magic-string";
import type { SourceMap } from "magic-string";

import { findAdapter } from "./adapter.js";
import type { ImportSlot, SourceAdapter } from "./adapter.js";
import { FORMAT_MODULE, RUNTIME_MODULE } from "./modules.js";

/** Global name of the translation lookup function injected into transformed code. */
const RUNTIME_LOOKUP = "__i18nWorksT";
/** Global name of the ICU formatter injected into build output for calls with values. */
const FORMAT_FN = "__i18nWorksFormat";
/** Global name of the fallback ICU generator injected for `tt()` calls. */
const FORMAT_AUTO_FN = "__i18nWorksFormatAutoPlural";
/** Matches one leading string-literal statement such as `"use client";`, including its line break. */
const DIRECTIVE_SOURCE = String.raw`\s*(["'])[^"'\n]*\1[ \t]*;?[ \t]*(?:\r?\n|$)`;
const DIRECTIVE = new RegExp(DIRECTIVE_SOURCE, "uy");

/**
 * Returns where injected imports can go: after an optional hashbang line and any directive prologue, which must stay
 * first in the module.
 */
function importInsertionOffset(code: string): number {
  let offset = 0;
  if (code.startsWith("#!")) {
    const eol = code.indexOf("\n");
    offset = eol === -1 ? code.length : eol + 1;
  }
  DIRECTIVE.lastIndex = offset;
  for (let match = DIRECTIVE.exec(code); match; match = DIRECTIVE.exec(code)) offset = DIRECTIVE.lastIndex;
  return offset;
}

/** Import statements that the transformed module needs for the messages it contains. */
function importLines(messages: ResolvedMessage[], runtime: boolean): string[] {
  const imports: string[] = [];
  const hasAutoPlural = messages.some((message) => message.autoPlural === true);
  if (runtime && messages.length > 0) imports.push(`import { lookup as ${RUNTIME_LOOKUP} } from "${RUNTIME_MODULE}";`);
  if (runtime && hasAutoPlural)
    imports.push(`import { lookupAutoPlural as __i18nWorksLookupAutoPlural } from "${RUNTIME_MODULE}";`);
  if (!runtime && messages.some((message) => message.valuesStart !== undefined))
    imports.push(`import { formatMessage as ${FORMAT_FN} } from "${FORMAT_MODULE}";`);
  if (!runtime && hasAutoPlural)
    imports.push(`import { formatAutoPluralMessage as ${FORMAT_AUTO_FN} } from "${FORMAT_MODULE}";`);
  return imports;
}

/**
 * Returns where injected imports go. Plain modules take them after an optional hashbang line and any directive
 * prologue, which must stay first in the module. A file that an adapter handles, such as a Svelte component, asks the
 * adapter, which places them inside the script or frontmatter where the markup cannot hold statements.
 */
function importSlot(code: string, filename: string, adapters: readonly SourceAdapter[]): ImportSlot {
  const adapter = findAdapter(adapters, filename);
  if (adapter) return adapter.importSlot(code, filename);
  return { format: (imports) => `${imports}\n`, offset: importInsertionOffset(code) };
}

/** Text up to the values argument of a `t(id, values)` call, which the values expression then completes. */
function valuesCallHead(
  message: ResolvedMessage,
  runtime: boolean,
  locale: string,
  textFor: (message: ResolvedMessage) => string,
): string {
  const id = JSON.stringify(message.id);
  const source = JSON.stringify(message.source);
  if (runtime && message.autoPlural === true) return `__i18nWorksLookupAutoPlural(${id}, ${source}, `;
  if (runtime) return `${RUNTIME_LOOKUP}(${id}, ${source}, `;
  const fn = message.autoPlural === true ? FORMAT_AUTO_FN : FORMAT_FN;
  return `${fn}(${JSON.stringify(textFor(message))}, ${JSON.stringify(locale)}, `;
}

/**
 * Build mode bakes the catalogue for `locale` into the code. Runtime mode emits `lookup(id, source)` calls that resolve
 * against the catalogues loaded by RUNTIME_MODULE. Messages written in `sourceLocale` are emitted as-is, except hinted
 * ones, whose source-locale text is the provider's rewrite of the seed.
 *
 * A call with values, such as `t("{count} files", { count })`, keeps its values argument. Build mode formats the
 * translation with FORMAT_MODULE; runtime mode passes the values to `lookup`, which formats them.
 *
 * Each `t("...")` call is replaced in place with MagicString, so the returned source map points back to the original
 * file. The matching imports are inserted after any hashbang and directive prologue, such as `"use client"`. In Svelte,
 * Vue and Astro files they go inside the script or frontmatter instead.
 *
 * @param code Source text of the module to transform.
 * @param filename Used as the source name in the source map.
 * @param messages Messages extracted from this file, each with the character range of its call in `code`.
 * @param locale Locale being built. Build mode looks translations up for this locale.
 * @param catalog Translations for `locale`, keyed by message ID. Missing IDs fall back to the source text.
 * @param runtime When true, emit runtime lookups instead of baked-in text.
 * @param sourceLocale Locale the source code is written in. Its messages are never looked up.
 * @param withMap When false, skip building the source map, which callers pass when no map is written.
 * @param adapters Source adapters that decide where imports go in files they handle, such as Svelte components.
 * @returns The transformed code and its source map, or `null` for the map when `withMap` is false.
 */
export function transformSource(
  code: string,
  filename: string,
  messages: ResolvedMessage[],
  locale: string,
  catalog: Catalog,
  runtime = false,
  sourceLocale = "en",
  withMap = true,
  adapters: readonly SourceAdapter[] = [],
): { code: string; map: null | SourceMap } {
  const s = new MagicString(code);

  const textFor = (message: ResolvedMessage): string =>
    locale === sourceLocale && message.hint === undefined ? message.source : (catalog[message.id] ?? message.source);
  const adapter = findAdapter(adapters, filename);
  const fit = (offset: number, expression: string): string =>
    adapter?.fitExpression?.(code, filename, offset, expression) ?? expression;

  for (const message of messages) {
    if (message.valuesStart === undefined) {
      const replacement = runtime
        ? `${RUNTIME_LOOKUP}(${JSON.stringify(message.id)}, ${JSON.stringify(message.source)})`
        : JSON.stringify(textFor(message));
      s.overwrite(message.start, message.end, fit(message.start, replacement));
      continue;
    }
    s.overwrite(
      message.start,
      message.valuesStart,
      fit(message.start, valuesCallHead(message, runtime, locale, textFor)),
    );
  }

  const imports = importLines(messages, runtime);
  if (imports.length > 0) {
    const slot = importSlot(code, filename, adapters);
    s.appendLeft(slot.offset, slot.format(imports.join("\n")));
  }

  return {
    code: s.toString(),
    map: withMap ? s.generateMap({ hires: true, includeContent: false, source: filename }) : null,
  };
}

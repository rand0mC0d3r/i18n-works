import { FORMAT_MODULE } from "@i18n-works/compiler";
import { PLUGIN_PREFIX } from "@i18n-works/core";
import { createLocaleLoader, resolveLocale, unwrapDefault } from "@i18n-works/runtime";

/** LocalStorage key that keeps the locale the user picked, for apps whose module-scope messages need a page reload. */
const LOCALE_STORAGE_KEY = "i18n-works:locale";

/** Applies a locale by loading its catalogue, then notifies the subscribers. */
function applyLocaleLines(): string[] {
  return [
    `async function applyLocale(locale) {`,
    `  const request = ++latestRequest;`,
    `  let selected = loaders[locale] ? locale : sourceLocale;`,
    `  let catalog;`,
    `  try {`,
    `    catalog = await loadLocale(selected);`,
    `  } catch (error) {`,
    `    console.warn('${PLUGIN_PREFIX}: could not load "' + selected + '", falling back to "' + sourceLocale + '".', error);`,
    `    selected = sourceLocale;`,
    `    try {`,
    `      catalog = await loadLocale(selected);`,
    `    } catch (fallbackError) {`,
    `      // Keep the current locale and messages so the UI stays consistent. Texts without a catalogue show their source.`,
    `      console.error('${PLUGIN_PREFIX}: could not load the source catalogue "' + sourceLocale + '".', fallbackError);`,
    `      return;`,
    `    }`,
    `  }`,
    `  // A slower earlier request must not overwrite the locale the user picked last.`,
    `  if (request !== latestRequest) return;`,
    `  messages = catalog;`,
    `  currentLocale = selected;`,
    `  notify();`,
    `}`,
    `function notify() {`,
    `  version++;`,
    `  listeners.forEach(fn => fn(currentLocale));`,
    `}`,
    `export function subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }`,
  ];
}

/** Lines that apply catalogues the dev server pushes after a source change. */
function hotUpdateLines(): string[] {
  return [
    `// Dev server pushes the catalogues that changed after a source change; no page reload is needed.`,
    `if (import.meta.hot) {`,
    `  import.meta.hot.on("i18n-works:update", data => {`,
    `    for (const [locale, catalog] of Object.entries(data.catalogs)) loadLocale.prime(locale, catalog);`,
    `    if (!data.catalogs[currentLocale]) return;`,
    `    messages = data.catalogs[currentLocale];`,
    `    notify();`,
    `  });`,
    `}`,
  ];
}

/**
 * Encodes a value as a JavaScript string literal. Besides JSON escaping, `<`, `>`, `&`, U+2028 and U+2029 are written
 * as unicode escapes so the literal cannot close a surrounding script or line early.
 */
function toJsStringLiteral(value: string): string {
  return JSON.stringify(value).replaceAll(
    /[<>&\u2028\u2029]/gu,
    (c) => `\\u${(c.codePointAt(0) ?? 0).toString(16).padStart(4, "0")}`,
  );
}

/** Builds the `loaders` table, which maps each locale to a dynamic import of its catalogue. */
function loaderTableLines(catalogFiles: Record<string, string>): string {
  const loaders = Object.entries(catalogFiles)
    .map(
      ([locale, file]) =>
        `  ${toJsStringLiteral(locale)}: () => import(${toJsStringLiteral(file)}).then(m => unwrapDefault(m).messages)`,
    )
    .join(",\n");
  return `const loaders = {\n${loaders}\n};`;
}

/** Startup from the stored locale, and a `setLocale` that stores the choice and reloads the page. */
function persistedLocaleLines(): string[] {
  return [
    `const localeStorageKey = ${toJsStringLiteral(LOCALE_STORAGE_KEY)};`,
    `function storedLocale() {`,
    `  try { return localStorage.getItem(localeStorageKey); } catch (error) { return null; }`,
    `}`,
    `function startupLocale() {`,
    `  const stored = storedLocale();`,
    `  return locales.includes(stored) ? stored : resolveSupported(navigator.languages);`,
    `}`,
    `// Module-scope lookups run while importers evaluate, so the chosen locale must be loaded before this module finishes.`,
    `await applyLocale(startupLocale());`,
    `// Module-scope messages were translated at import time, so a switch stores the choice and reloads the page.`,
    `export async function setLocale(locale) {`,
    `  const selected = locales.includes(locale) ? locale : sourceLocale;`,
    `  if (selected === currentLocale) return;`,
    `  try {`,
    `    localStorage.setItem(localeStorageKey, selected);`,
    `  } catch (error) {`,
    `    console.warn('${PLUGIN_PREFIX}: could not save the locale, so module-scope texts keep their current language.', error);`,
    `    return applyLocale(selected);`,
    `  }`,
    `  location.reload();`,
    `}`,
  ];
}

/** Module state and the exported locale accessors. */
function stateLines(catalogFiles: Record<string, string>, sourceLocale: string): string[] {
  return [
    `import { formatAutoPluralMessage, formatMessage } from ${toJsStringLiteral(FORMAT_MODULE)};`,
    `const unwrapDefault = ${unwrapDefault.toString()};`,
    loaderTableLines(catalogFiles),
    `const sourceLocale = ${toJsStringLiteral(sourceLocale)};`,
    `const resolveLocale = ${resolveLocale.toString()};`,
    `const createLocaleLoader = ${createLocaleLoader.toString()};`,
    `const loadLocale = createLocaleLoader(loaders, sourceLocale);`,
    `const listeners = new Set();`,
    `let currentLocale = sourceLocale;`,
    `let messages = {};`,
    `let version = 0;`,
    `let latestRequest = 0;`,
    `export const locales = Object.keys(loaders);`,
    `export function getLocale() { return currentLocale; }`,
    `export function getVersion() { return version; }`,
    `export function resolveSupported(preferred) { return resolveLocale(preferred, locales, sourceLocale); }`,
  ];
}

/** Lookup and translation functions that the generated code calls. */
function translationLines(): string[] {
  return [
    `export function lookup(id, source, values) {`,
    `  const text = messages[id] ?? source;`,
    `  return values === undefined ? text : formatMessage(text, currentLocale, values);`,
    `}`,
    `export function lookupAutoPlural(id, source, values) {`,
    `  const text = messages[id] ?? source;`,
    `  return values === undefined ? text : formatAutoPluralMessage(text, currentLocale, values);`,
    `}`,
    `// Only literal t("...") and tauto("...") calls are translated at build time. Any other call returns its argument unchanged, formatted with values when given.`,
    `export function t(source, values) {`,
    `  return values === undefined ? source : formatMessage(source, currentLocale, values);`,
    `}`,
    `export function tauto(source, valuesOrHint) {`,
    `  const values = typeof valuesOrHint === "string" ? undefined : valuesOrHint;`,
    `  return values === undefined ? source : formatMessage(source, currentLocale, values);`,
    `}`,
    `export function tt(source, values, hint) {`,
    `  return values === undefined ? source : formatAutoPluralMessage(source, currentLocale, values);`,
    `}`,
  ];
}

/**
 * Builds the `virtual:i18n-works` module. It is plain JavaScript because it runs in the browser and must not import the
 * plugin itself, so the shared helpers are embedded with `toString()`. Those helpers must stay self-contained (see
 * their doc comments).
 *
 * With `persistLocale`, the chosen locale is stored and applied before any importer evaluates, and switching reloads
 * the page. This is needed when `t()` runs at module scope, because that text is only translated once at import time.
 *
 * With `hotUpdates`, the module listens for catalogue pushes from the Vite dev server. Production builds leave it out,
 * because no dev server pushes updates there and bundlers other than Vite keep the unused listener otherwise.
 */
export function createRuntimeModule(
  catalogFiles: Record<string, string>,
  sourceLocale: string,
  persistLocale = false,
  hotUpdates = true,
): string {
  const localeChoice = persistLocale ? persistedLocaleLines() : [`export { applyLocale as setLocale };`];
  const lines = [
    ...stateLines(catalogFiles, sourceLocale),
    ...applyLocaleLines(),
    ...translationLines(),
    ...localeChoice,
    ...(hotUpdates ? hotUpdateLines() : []),
  ];
  return `${lines.join("\n")}\n`;
}

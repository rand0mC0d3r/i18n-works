import { reduceKey } from "../../src/cli/browse-model.js";
import type { BrowseState, Language } from "../../src/cli/browse-model.js";

export const stripAnsi = (text: string): string =>
  text.replaceAll(new RegExp(`${String.fromCodePoint(27)}\\[[\\d;]*m`, "gu"), "");

export const language = (
  locale: string,
  messages: Record<string, string> = {},
  sources: Record<string, string> = {},
): Language => ({
  file: { messages, sources },
  locale,
});

export const en = language("en", { a: "Hello", b: "Bye" }, { a: "Hello", b: "Bye" });
export const de = language("de", { a: "Hallo" }, { a: "Hello" });
export const fr = language("fr", { a: "Bonjour", c: "Merci" }, { c: "Thanks" });
export const languages: Language[] = [en, de, fr];

export const list = (selected: number): BrowseState => ({ selected, view: "languages" });
export const compare = (left: number, right: number, row = 0, preview = true): BrowseState => ({
  left,
  preview,
  right,
  row,
  view: "compare",
});
export const press = (
  state: BrowseState,
  name: string,
  extra: { ctrl?: boolean; shift?: boolean } = {},
  all = languages,
): BrowseState | null => reduceKey(state, { name, ...extra }, all, "en");

import { parse, TYPE } from "@formatjs/icu-messageformat-parser";
import type { MessageFormatElement } from "@formatjs/icu-messageformat-parser";

/** Parser options shared with the runtime formatter, so `<b>` stays literal text in both places. */
export const ICU_PARSER_OPTIONS = { ignoreTag: true } as const;

function collectArguments(elements: MessageFormatElement[], names: Set<string>): void {
  for (const element of elements) {
    if (element.type === TYPE.literal || element.type === TYPE.pound) continue;
    names.add(element.value);
    if (element.type === TYPE.select || element.type === TYPE.plural) {
      for (const option of Object.values(element.options)) collectArguments(option.value, names);
    }
  }
}

/**
 * Returns the names of every argument used in an ICU message, including arguments nested in plural and select branches.
 * Throws a SyntaxError when the message is not valid ICU.
 */
export function argumentNames(message: string): Set<string> {
  const names = new Set<string>();
  collectArguments(parse(message, ICU_PARSER_OPTIONS), names);
  return names;
}

const PLACEHOLDER = /\{\s*([A-Za-z_$][\w$]*)\s*[,}]/gu;

/** Names of the plain `{name}` placeholders in a message, found by pattern when the message is not valid ICU. */
function placeholderNames(message: string): Set<string> {
  return new Set([...message.matchAll(PLACEHOLDER)].map((match) => String(match[1])));
}

/**
 * Lists how a translation disagrees with its source's arguments, as labels such as `missing {username}`. An empty list
 * means the arguments match. `allowed` lists arguments the translation must use beyond the source's own, such as
 * `count` for an auto-plural template. A source that is not valid ICU is checked by its plain `{name}` placeholders
 * only.
 */
export function argumentProblems(source: string, translation: string, allowed: readonly string[] = []): string[] {
  let expected: Set<string>;
  try {
    expected = argumentNames(source);
  } catch {
    const actual = placeholderNames(translation);
    return [...placeholderNames(source)].filter((name) => !actual.has(name)).map((name) => `missing {${name}}`);
  }
  for (const name of allowed) expected.add(name);
  let actual: Set<string>;
  try {
    actual = argumentNames(translation);
  } catch {
    return ["invalid ICU"];
  }
  return [
    ...[...expected].filter((name) => !actual.has(name)).map((name) => `missing {${name}}`),
    ...[...actual].filter((name) => !expected.has(name)).map((name) => `unexpected {${name}}`),
  ];
}

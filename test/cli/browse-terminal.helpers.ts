import { PassThrough } from "node:stream";

import { type Mock, vi } from "vitest";

import type { Language } from "../../src/cli/browse-model.js";

export const ENTER = "\u001B[?1049h\u001B[?25l";
export const LEAVE = "\u001B[?25h\u001B[?1049l";
export const CLEAR = "\u001B[H\u001B[2J";

export const languages: Language[] = [
  { file: { messages: { a: "Hello", b: "Bye" }, sources: {} }, locale: "en" },
  { file: { messages: { a: "Hallo" }, sources: {} }, locale: "de" },
];

export function streams({ columns, rows, tty = false }: { columns?: number; rows?: number; tty?: boolean } = {}): {
  frames: () => number;
  input: PassThrough & { isTTY: boolean; setRawMode: Mock<(mode: boolean) => unknown> };
  output: PassThrough & { columns?: number; rows?: number };
  written: () => string;
} {
  const input = Object.assign(new PassThrough(), { isTTY: tty, setRawMode: vi.fn<(mode: boolean) => unknown>() });
  const output = new PassThrough() as PassThrough & { columns?: number; rows?: number };
  if (columns !== undefined) output.columns = columns;
  if (rows !== undefined) output.rows = rows;
  let written = "";
  output.on("data", (chunk: Buffer | string) => {
    written += String(chunk);
  });
  return {
    frames: (): number => written.split(CLEAR).length - 1,
    input,
    output,
    written: (): string => written,
  };
}

/** Lets pending stream events run, so the browser has handled the last key before the next one is sent. */
export const tick = (): Promise<void> =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

export async function press(input: PassThrough, ...keys: string[]): Promise<void> {
  for (const key of keys) {
    input.write(key);
    await tick();
  }
}

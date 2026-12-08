import { findAdapter } from "../../src/compiler/adapter.js";
import type { SourceAdapter } from "../../src/compiler/adapter.js";

const fakeAdapter = (extensions: string[]): SourceAdapter => ({
  extensions,
  importSlot: () => ({ format: (imports) => imports, offset: 0 }),
  parse: () => [],
});

describe("findAdapter", () => {
  it("returns the adapter whose extension matches the file", () => {
    const page = fakeAdapter([".astro"]);
    expect(findAdapter([fakeAdapter([".svelte"]), page], "Page.astro")).toBe(page);
  });

  it("returns undefined for plain JavaScript and TypeScript, which no adapter claims", () => {
    expect(findAdapter([fakeAdapter([".svelte"])], "App.tsx")).toBeUndefined();
    expect(findAdapter([], "Counter.svelte")).toBeUndefined();
  });
});

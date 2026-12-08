import { findAdapter } from "../../src/compiler/adapter.js";
import { astroAdapter } from "../../src/compiler/astro.js";
import { svelteAdapter } from "../../src/compiler/svelte.js";

describe("findAdapter", () => {
  it("returns the adapter whose extension matches the file", () => {
    expect(findAdapter([svelteAdapter, astroAdapter], "Page.astro")).toBe(astroAdapter);
  });

  it("returns undefined for plain JavaScript and TypeScript, which no adapter claims", () => {
    expect(findAdapter([svelteAdapter, astroAdapter], "App.tsx")).toBeUndefined();
    expect(findAdapter([], "Counter.svelte")).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";

import { parseSource } from "../../src/compiler/parse.js";

describe("parseSource", () => {
  it("parses a plain TSX module as one region at offset zero", () => {
    const { regions } = parseSource("export const App = () => <p />;", "App.tsx");
    expect(regions).toHaveLength(1);
    expect(regions[0].offset).toBe(0);
  });

  it("parses Solid components, which are plain TSX", () => {
    const { regions } = parseSource("export function Greeting() { return <p>{props.name}</p>; }", "Greeting.tsx");
    expect(regions).toHaveLength(1);
  });

  it("splits a Svelte component into its script and markup regions", () => {
    const { regions } = parseSource("<script>const a = 1;</script>\n<p>{a}</p>", "Counter.svelte");
    expect(regions).toHaveLength(2);
  });

  it("splits an Astro component into its frontmatter and template regions", () => {
    const { regions } = parseSource("---\nconst a = 1;\n---\n<p>{a}</p>", "Page.astro");
    expect(regions).toHaveLength(2);
  });

  it("names the file when a Svelte component is invalid", () => {
    expect(() => parseSource("<script>const = ;</script>", "Broken.svelte")).toThrow(/^Broken\.svelte: /u);
  });

  it("names the file when an Astro component is invalid", () => {
    expect(() => parseSource('<p class="x>', "Broken.astro")).toThrow(/^Broken\.astro: /u);
  });
});

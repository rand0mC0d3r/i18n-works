import { describe, expect, it } from "vitest";

import { svelteImportOffset } from "../../src/compiler/svelte.js";

describe("svelteImportOffset", () => {
  it("places imports just after the opening tag of the instance script", () => {
    const code = '<script lang="ts">\nconst a = 1;\n</script>\n<p>{a}</p>';
    expect(code.slice(svelteImportOffset(code, "Counter.svelte"))).toBe("\nconst a = 1;\n</script>\n<p>{a}</p>");
  });

  it("places imports in the module script when there is no instance script", () => {
    const code = '<script context="module">\nexport const a = 1;\n</script>\n<p>hi</p>';
    expect(code.slice(svelteImportOffset(code, "Counter.svelte"))).toBe("\nexport const a = 1;\n</script>\n<p>hi</p>");
  });

  it("falls back to the start of a component without any script", () => {
    expect(svelteImportOffset("<p>hi</p>", "Counter.svelte")).toBe(0);
  });
});

import { describe, expect, it } from "vitest";

import { parseAstro } from "../../src/compiler/astro.js";

describe("parseAstro", () => {
  it("reports a template error with the file name", () => {
    expect(() => parseAstro('<p class="x>', "Broken.astro")).toThrow(/^Broken\.astro: Unterminated quoted attribute/u);
  });

  it("reports invalid frontmatter with the file name", () => {
    expect(() => parseAstro("---\nconst = ;\n---\n<p>x</p>", "Broken.astro")).toThrow(/^Broken\.astro: /u);
  });

  it("reports an invalid expression with the file name", () => {
    expect(() => parseAstro("<p>{const = ;}</p>", "Broken.astro")).toThrow(/^Broken\.astro: /u);
  });

  it("accepts comment-only and whitespace-only expressions", () => {
    expect(() => parseAstro("<p>{/* a comment */}</p>\n<p>{ }</p>", "Page.astro")).not.toThrow();
  });
});

import { describe, expect, it } from "vitest";

import { loadPeer } from "../../src/compiler/peer.js";

describe("loadPeer", () => {
  it("names the package to install when a framework compiler is missing", () => {
    expect(() => loadPeer("i18n-works-missing-compiler", "i18n-works-missing-compiler", "Svelte")).toThrow(
      'i18n-works: Svelte files need the "i18n-works-missing-compiler" package. Install it with your package manager.',
    );
  });
});

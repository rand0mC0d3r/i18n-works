import { createRequire } from "node:module";

import { loadPeer } from "../../src/compiler/peer.js";

describe("loadPeer", () => {
  it("names the package to install when a framework compiler is missing", () => {
    const requireFrom = createRequire(import.meta.url);
    expect(() => loadPeer("i18n-works-missing-compiler", "i18n-works-missing-compiler", "Svelte", requireFrom)).toThrow(
      'i18n-works: Svelte files need the "i18n-works-missing-compiler" package. Install it with your package manager.',
    );
  });
});

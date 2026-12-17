import { resolveInstalledPackage } from "../src/module-resolve.js";

describe("resolveInstalledPackage", () => {
  it("resolves and caches installed packages, and returns undefined for missing ones", () => {
    const first = resolveInstalledPackage("unplugin");
    expect(first).toMatch(/unplugin/u);
    expect(resolveInstalledPackage("unplugin")).toBe(first);

    expect(resolveInstalledPackage("@i18n-works/does-not-exist-test")).toBeUndefined();
    expect(resolveInstalledPackage("@i18n-works/does-not-exist-test")).toBeUndefined();
  });
});

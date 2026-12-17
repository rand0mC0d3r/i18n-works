import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import bundlerVite, { loadViteConfig } from "@i18n-works/bundler-vite";

import i18nWorks from "../vite.js";

const env = { command: "build", mode: "test" } as const;

describe("loadViteConfig", () => {
  let root: string;
  const configFile = (): string => path.join(root, "i18n-works.config.js");

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-config-"));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("loads the default export of i18n-works.config.js from the Vite root without Vite console output", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
    const error = vi.spyOn(console, "error").mockReturnValue(undefined);
    await writeFile(configFile(), `export default { locales: ["en", "de"], sourceLocale: "en" };\n`);
    await expect(loadViteConfig(root, env)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("explains how to create the file when it is missing", async () => {
    await expect(loadViteConfig(root, env)).rejects.toThrow(/i18n-works\.config\.js was not found.*export default/su);
  });

  it("says how to fix a file with a syntax error without leaking Vite error logs", async () => {
    const error = vi.spyOn(console, "error").mockReturnValue(undefined);
    await writeFile(configFile(), "export default {");
    await expect(loadViteConfig(root, env)).rejects.toThrow(/could not load i18n-works\.config\.js.*syntax errors/su);
    expect(error).not.toHaveBeenCalled();
  });

  it("rejects a default export that is not an object", async () => {
    await writeFile(configFile(), `export default "en";\n`);
    await expect(loadViteConfig(root, env)).rejects.toThrow(/could not load i18n-works\.config\.js.*default export/su);
  });
});

describe("i18nWorks()", () => {
  it("returns the plugin when called with no arguments", () => {
    expect(i18nWorks()).toMatchObject({ name: "i18n-works" });
    expect(bundlerVite()).toMatchObject({ name: "i18n-works" });
  });

  it("throws when it is given options, which now belong in i18n-works.config.js", () => {
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(
      /no longer takes options.*i18n-works\.config\.js/su,
    );
    expect(() => bundlerVite({ locales: ["en", "de"] } as never)).toThrow(
      /no longer takes options.*i18n-works\.config\.js/su,
    );
  });
});

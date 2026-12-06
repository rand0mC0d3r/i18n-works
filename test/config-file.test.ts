import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadI18nConfig } from "../src/config-file.js";
import i18nWorks from "../src/index.js";

const env = { command: "build", mode: "test" } as const;

describe("loadI18nConfig", () => {
  let root: string;
  const configFile = (): string => path.join(root, "vite-i18n.config.js");

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-config-"));
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("loads the default export of vite-i18n.config.js from the Vite root", async () => {
    await writeFile(configFile(), `export default { locales: ["en", "de"], sourceLocale: "en" };\n`);
    await expect(loadI18nConfig(root, env)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });
  });

  it("explains how to create the file when it is missing", async () => {
    await expect(loadI18nConfig(root, env)).rejects.toThrow(/vite-i18n\.config\.js was not found.*export default/su);
  });

  it("says how to fix a file with a syntax error", async () => {
    await writeFile(configFile(), "export default {");
    await expect(loadI18nConfig(root, env)).rejects.toThrow(/could not load vite-i18n\.config\.js.*syntax errors/su);
  });

  it("rejects a default export that is not an object", async () => {
    await writeFile(configFile(), `export default "en";\n`);
    await expect(loadI18nConfig(root, env)).rejects.toThrow(/could not load vite-i18n\.config\.js.*default export/su);
  });
});

describe("i18nWorks()", () => {
  it("returns the plugin when called with no arguments", () => {
    expect(i18nWorks()).toMatchObject({ name: "i18n-works" });
  });

  it("throws when it is given options, which now belong in vite-i18n.config.js", () => {
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(
      /no longer takes options.*vite-i18n\.config\.js/su,
    );
  });
});

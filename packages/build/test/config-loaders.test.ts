import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  createEsbuildConfigLoader,
  createProjectConfigLoader,
  createRollupConfigLoader,
  createViteConfigLoader,
  loadProjectConfig,
} from "../src/config-loaders.js";
import type { ConfigModuleImporter, ConfigPackageResolver } from "../src/config-loaders.js";

const ENV = { command: "build", mode: "production" } as const;
const CONFIG_CONTENT = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;

function moduleNotFoundError(code: string): Error {
  return Object.assign(new Error(`Cannot find package (${code})`), { code });
}

function resolveMessageError(): Error {
  const error = new Error("Cannot resolve package");
  error.name = "ResolveMessage";
  return error;
}

const missingResolver: ConfigPackageResolver = () => undefined;
const rejectEsmNotFound: ConfigModuleImporter = () => Promise.reject(moduleNotFoundError("ERR_MODULE_NOT_FOUND"));
const rejectCjsNotFound: ConfigModuleImporter = () => Promise.reject(moduleNotFoundError("MODULE_NOT_FOUND"));
const rejectBunNotFound: ConfigModuleImporter = () => Promise.reject(resolveMessageError());
const rejectBoomImport: ConfigModuleImporter = () => Promise.reject(new Error("boom-import"));
const rejectUnexpectedLoad: ConfigModuleImporter = () => Promise.reject(new Error("unexpected-load"));
const throwingResolver: ConfigPackageResolver = () => {
  throw new Error("boom-resolve");
};

describe("project config loader", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-loaders-"));
    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG_CONTENT);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("loads project config with Vite when available and falls back to native loader when Vite is absent", async () => {
    await expect(loadProjectConfig(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });

    const fallbackLoader = createProjectConfigLoader(rejectEsmNotFound, missingResolver);
    await expect(fallbackLoader(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });

    const bunFallbackLoader = createProjectConfigLoader(rejectBunNotFound, missingResolver);
    await expect(bunFallbackLoader(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });
  });
});

describe("bundler config loader errors", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-loaders-"));
    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG_CONTENT);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("throws actionable install hints when a bundler package is missing", async () => {
    await expect(createViteConfigLoader(rejectCjsNotFound, missingResolver)(root, ENV)).rejects.toThrow(
      /requires "vite"/u,
    );
    await expect(createEsbuildConfigLoader(rejectCjsNotFound, missingResolver)(root, ENV)).rejects.toThrow(
      /requires "esbuild"/u,
    );
    await expect(createRollupConfigLoader(rejectCjsNotFound, missingResolver)(root, ENV)).rejects.toThrow(
      /requires "rollup"/u,
    );
  });

  it("rethrows unexpected errors from package resolution or dynamic import", async () => {
    await expect(createProjectConfigLoader(rejectBoomImport, missingResolver)(root, ENV)).rejects.toThrow(
      /boom-import/u,
    );
    await expect(createViteConfigLoader(rejectUnexpectedLoad, missingResolver)(root, ENV)).rejects.toThrow(
      /unexpected-load/u,
    );
    await expect(createProjectConfigLoader(undefined, throwingResolver)(root, ENV)).rejects.toThrow(/boom-resolve/u);
    await expect(createViteConfigLoader(rejectEsmNotFound, undefined)(root, ENV)).rejects.toThrow(/requires "vite"/u);
  });
});

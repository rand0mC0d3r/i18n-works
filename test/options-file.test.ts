import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { loadOptionsFile } from "@i18n-works/unplugin";

describe("loadOptionsFile", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-options-"));
    await writeFile(path.join(root, "i18n-works.config.js"), "export default {};\n");
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  it("reports a loader failure that is not an Error by its string value", async () => {
    const reason: unknown = "loader exploded";
    await expect(
      loadOptionsFile(root, () => {
        throw reason;
      }),
    ).rejects.toThrow(/could not load i18n-works\.config\.js: loader exploded/u);
  });
});

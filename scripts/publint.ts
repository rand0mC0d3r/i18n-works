// Lints the built tarball contents of every workspace package with publint. Run `bun run build` first.
// Invoked through the `lint:publish` script in package.json: bun run lint:publish
import { readdirSync } from "node:fs";
import path from "node:path";

import { publint } from "publint";
import { formatMessage } from "publint/utils";

const PACKAGES_DIR = path.resolve(import.meta.dirname, "../packages");

export async function lintPublishedPackages(): Promise<number> {
  let problems = 0;
  const dirs = readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();
  for (const dir of dirs) {
    const pkgDir = path.join(PACKAGES_DIR, dir);
    const { messages, pkg } = await publint({ level: "suggestion", pkgDir, strict: true });
    for (const message of messages) {
      problems += 1;
      console.error(`${pkg["name"]}: [${message.type}] ${formatMessage(message, pkg) ?? message.code}`);
    }
  }
  if (problems === 0) console.log(`publint: ${dirs.length} packages are clean`);
  return problems === 0 ? 0 : 1;
}

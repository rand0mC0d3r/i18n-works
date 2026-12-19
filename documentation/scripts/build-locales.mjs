import { spawnSync } from "node:child_process";

import { LOCALES, SOURCE_LOCALE } from "../src/lib/i18n-locales.mjs";

// Build the source locale first because Astro clears dist/ for its output directory,
// then build each additional locale into its own dist/<locale>/ subdirectory.
const orderedLocales = [SOURCE_LOCALE, ...LOCALES.filter((locale) => locale !== SOURCE_LOCALE)];
const requested = process.argv.slice(2);
const targets = requested.length > 0 ? requested : orderedLocales;

for (const locale of targets) {
  if (!LOCALES.includes(locale)) {
    console.error(`Unknown locale "${locale}". Expected one of: ${LOCALES.join(", ")}`);
    process.exit(1);
  }
}

for (const locale of targets) {
  console.log(`\n[docs] Building locale "${locale}"...`);
  const result = spawnSync("bun", ["run", "astro", "build"], {
    stdio: "inherit",
    env: {
      ...process.env,
      I18N_WORKS_LOCALE: locale,
      ASTRO_TELEMETRY_DISABLED: process.env.ASTRO_TELEMETRY_DISABLED ?? "1",
    },
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`\n[docs] Built ${targets.length} locale(s): ${targets.join(", ")}`);

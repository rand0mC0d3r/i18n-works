import i18nWorks from "@i18n-works/bundler-bun";

const result = await Bun.build({
  entrypoints: ["src/main.js"],
  outdir: "dist",
  format: "esm",
  minify: true,
  plugins: [i18nWorks()],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

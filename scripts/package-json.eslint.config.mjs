// Flat ESLint config used by Bun's native JSON linter for all package.json manifests.
// Intentionally omits json/sort-keys because bun fmt enforces conventional package.json key order via sortPackageJson.
const config = [
  {
    ignores: [
      "**/*.{cjs,cts,js,jsx,mjs,mts,ts,tsx}",
      "**/.astro/**",
      "**/.next/**",
      "**/.output/**",
      "**/.svelte-kit/**",
      "**/dist/**",
      "**/node_modules/**",
      "examples/**/build/**",
    ],
  },
  {
    files: ["**/package.json"],
    language: "json/json",
    plugins: {
      json: {
        meta: {
          name: "@eslint/json",
        },
      },
    },
    rules: {
      "json/no-duplicate-keys": "error",
      "json/no-empty-keys": "error",
      "json/no-unnormalized-keys": "error",
      "json/no-unsafe-values": "error",
      "json/top-level-interop": "error",
    },
  },
];

export default config;

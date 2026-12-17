---
title: Monorepo architecture
description: How the i18n-works workspace separates its private monorepo root from the fourteen publishable packages, shares build configuration, and enforces manifest invariants.
icon: setting
---

![Modular architecture of the 14 i18n-works npm packages across umbrella bundler subpaths, shared engine, framework integrations and CMS integrations](../../../assets/i18n-works/packages-architecture.jpg)

The repository is structured as a private Bun workspace monorepo (`i18n-works-monorepo`) containing fourteen publishable packages under `packages/`. Keeping the workspace root private separates repo-wide development tooling, tests and scripts from the published `i18n-works` umbrella package.

## Workspace layout

| Directory                             | Role                                                                                                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json` (root)                 | Private monorepo coordinator (`"private": true`, no `"version"`). Holds workspace scripts, hoisted build/lint/test tools and repo-wide dev dependencies. |
| `packages/i18n-works/`                | The published `i18n-works` umbrella package (`./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./runtime`, `./client`, `./cli`).     |
| `packages/core/`                      | Zero-internal-dependency engine: registries, catalogues, options, locales and shared types.                                                              |
| `packages/runtime/`                   | Zero-internal-dependency browser runtime (`es2022`, browser-isolated TypeScript build).                                                                  |
| `packages/compiler/`                  | Source parser (`oxc-parser`), message extraction, source transforms and adapter contract.                                                                |
| `packages/providers/`                 | Hosted, local and fallback AI translation providers.                                                                                                     |
| `packages/unplugin/`                  | Shared bundler-neutral plugin hooks, config loaders and `BundlerRunner`.                                                                                 |
| `packages/cli/`                       | Interactive `browse`, `prune`, `stats` and `translate` CLI and programmatic API.                                                                         |
| `packages/{svelte,vue,astro,analog}/` | Optional framework source/template adapters.                                                                                                             |
| `packages/{next,parcel}/`             | Dedicated integrations for Next.js (Turbopack + webpack) and Parcel 2.                                                                                   |
| `packages/cms-wordpress/`             | Standalone browser-safe WordPress REST client (`es2022`, browser-isolated TypeScript build).                                                             |
| `scripts/tsdown.config.ts`            | Single shared `tsdown` build configuration used by all fourteen packages.                                                                                |
| `documentation/`                      | Astro + Starlight documentation site (managed with Bun, excluded from root workspace builds).                                                            |
| `examples/`                           | Standalone framework and bundler example apps pointing at `file:../../packages/i18n-works`.                                                              |

## Dependency rules

The internal package graph is strictly acyclic across **both** `dependencies` and `devDependencies`:

- `@i18n-works/core`, `@i18n-works/runtime`, and `@i18n-works/cms-wordpress` have **zero** internal `@i18n-works/*` dependencies.
- Tests that exercise multiple packages belong in the dependent package (for example, provider fallback tests live in `packages/providers/test/` and extraction tests live in `packages/compiler/test/`), or in the root `test/` directory — never by adding circular `devDependencies` back onto `@i18n-works/core`.
- All fourteen publishable packages share one locked version number, and internal `@i18n-works/*` references pin that exact version.
- Build order and publish order are computed dynamically from the workspace graph via `node .github/scripts/release.ts publish-order` (deterministic Kahn's topological sort with cycle detection).

## Shared build and browser isolation

All fourteen packages build through one shared config instead of per-package build files:

```json
{
  "scripts": {
    "build": "tsdown --config ../../scripts/tsdown.config.ts"
  }
}
```

- `tsdown` and `rollup-plugin-visualizer` are hoisted to the root `devDependencies` rather than duplicated across package manifests.
- [scripts/tsdown.config.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/tsdown.config.ts) inspects `path.basename(process.cwd())` to pick package-specific entries and formats:
  - Standard Node packages target `node22.18` (ESM).
  - `@i18n-works/parcel` and `@i18n-works/next` also emit CommonJS wrappers (`.cjs`) required by Parcel 2 and Turbopack loader resolution.
  - `packages/i18n-works` emits all ten subpaths, generates `dist/client.d.ts`, and copies `llms.txt`, `README.md` (with absolute image URLs for npm) and `LICENSE` into `packages/i18n-works/` during build.
- Browser-safe packages (`packages/runtime` and `packages/cms-wordpress`) each carry a `tsconfig.build.json` extending the root config with `"compilerOptions": { "types": [] }` and build with `target: "es2022"`. `bun run typecheck` checks both configs alongside the root workspace so accidental Node.js globals fail immediately without breaking test globals in `bun lint`.

## Automated manifest invariants

[test/package-manifests.test.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/test/package-manifests.test.ts) runs as part of `bun run check` and enforces the workspace structure automatically:

- Root `package.json` stays `"private": true`, omits `"version"`, `"bin"`, `"exports"`, and `"files"`, and declares workspace packages only as `devDependencies`.
- All fourteen packages under `packages/` share one version, pin matching internal versions, declare `"types"` first in every `exports` entry, and normalize `homepage`, `bugs`, `license`, `repository`, `publishConfig`, and `sideEffects`.
- No internal dependency cycles exist across `dependencies` and `devDependencies`.
- Build tools (`tsdown`, `rollup-plugin-visualizer`) remain hoisted to the root manifest.
- Every declared `main`, `types`, `bin`, and `exports` path resolves to a real file in `dist/` after `bun run build`.

See [Test coverage and release](../test-coverage-and-release/) for running the check suite, compatibility matrix and release pipeline.

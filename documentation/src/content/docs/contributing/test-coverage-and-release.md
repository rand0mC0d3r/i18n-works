---
title: Test coverage and release
description: Run the test suite with coverage, and how the release pipeline verifies, versions and publishes the package.
icon: approve-check-circle
---

![Four-stage automated release pipeline covering gate checks, conventional commit version bumps, ordered npm publishing, and GitHub Release notes](../../../assets/i18n-works/release-pipeline.jpg)

## Test coverage

From the repository root, `bun run check:all` runs the full repository check, documentation build and every example build/typecheck. Use `bun run check:docs` or `bun run check:examples` for one of the aggregate targets.

Run the suite with coverage. The command covers the root entry points and each package's `packages/*/src/**`, with the V8 provider:

```bash
bun run test:coverage
```

## Compatibility matrix

[.github/workflows/compatibility.yml](https://github.com/rand0mC0d3r/i18n-works/blob/main/.github/workflows/compatibility.yml) runs on pull requests, on pushes to `main` and on manual runs. It is separate from the release pipeline, so it does not gate releases. It has three jobs:

- **node-tests:** runs `bun run test` on Node 22.18, 24 and 26.
- **pack:** builds on Node 22.18, parses every emitted `.js` file with `node --check`, imports package entry points, and packs the umbrella package plus all split packages. The build target is `node22.18` in [tsdown.config.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/tsdown.config.ts), so the emitted JavaScript must run on the lowest supported Node.
- **consumer:** installs the packed packages into a new app with each row below. The split packages are pinned to each other through npm `overrides`, so the app resolves the packed copies rather than the registry. It builds the app with [scripts/compat-smoke.mjs](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/compat-smoke.mjs), then builds again with a seeded German catalogue and checks that the output contains the translated text.

| Row                             | Node  | Vite   | Other bundlers                                      | Svelte                | Astro                   |
| ------------------------------- | ----- | ------ | --------------------------------------------------- | --------------------- | ----------------------- |
| Vite 4.4 floor                  | 22.18 | 4.4.0  | —                                                   | — (TypeScript only)   | —                       |
| Bundlers floor                  | 22.18 | 4.4.0  | esbuild 0.17, Rollup 4, rspack 2, wp 5.61           | —                     | —                       |
| Bundlers current                | 26    | ^8.4.0 | esbuild ^0.28, Rollup ^4.70, rspack ^2.3, wp ^5.113 | —                     | —                       |
| Vite 5, Svelte and Astro floors | 22.18 | ^5.4.0 | —                                                   | 5.0.0 (plugin 4.0.0)  | 4.0.0 (compiler 2.4.0)  |
| Vite 6                          | 24    | ^6.3.0 | —                                                   | ^5 (plugin ^5)        | ^5 (compiler ^2)        |
| Vite 7                          | 24    | ^7.0.0 | —                                                   | ^5 (plugin ^6)        | —                       |
| Vite 8, latest                  | 26    | ^8.4.0 | —                                                   | 5.60.2 (plugin 7.3.3) | 7.4.14 (compiler 4.0.0) |

The consumer rows build the app, so they do not check the Vite dev server. Vite 4.0 to 4.3 fail on the dev server, as [Version notes](../../reference/version-notes/) explains.

To run one row locally, build and pack all twenty-one packages, then run the same command the workflow runs. The packs go to `compat-pack/` at the repository root:

```bash
bun run build
ROOT=$PWD
mkdir -p compat-pack && npm pack --pack-destination compat-pack
for dir in packages/core packages/runtime packages/compiler packages/providers packages/cli packages/framework-svelte packages/framework-vue packages/framework-astro packages/framework-next packages/framework-analog packages/cms-wordpress packages/unplugin packages/bundler-vite packages/bundler-esbuild packages/bundler-rollup packages/bundler-webpack packages/bundler-rspack packages/bundler-bun packages/bundler-parcel packages/bundler-turbopack; do
  (cd "$dir" && npm pack --pack-destination "$ROOT/compat-pack")
done
node --input-type=module -e "import { main } from './scripts/compat-smoke.mjs'; process.exit(main(process.argv.slice(1)));" -- compat-pack/i18n-works-*.tgz --spec '{"vite":"^8.4.0","svelte":"5.60.2","vitePluginSvelte":"7.3.3","astro":"7.4.14","astroCompiler":"4.0.0"}'
```

## Release pipeline

Every push to `main` runs [.github/workflows/release.yml](https://github.com/rand0mC0d3r/i18n-works/blob/main/.github/workflows/release.yml):

1. **Checks.** `typecheck`, `test` (with coverage) and `build` run in parallel with the version calculation. The release continues only when all three pass.
2. **Version bump.** Computed from [conventional commits](https://www.conventionalcommits.org/) since the last `v*` tag. `feat`, `fix` and `perf` each bump the patch version. A `!` after the type or a `BREAKING CHANGE:` footer bumps the major version. Other types, such as `docs`, `chore` and `test`, do not release. The script never bumps the minor version on its own. See [Versioning and releases](../../reference/versioning/) for what this means for users.
3. **Set the version and tag.** `set-version` writes the new version to all twenty-one `package.json` files, `bun install --lockfile-only` refreshes `bun.lock`, and the commit `chore(release): vX.Y.Z [skip ci]` is tagged and pushed to `main`.
4. **Publish** all twenty-one packages to npm in dependency order: core, runtime, compiler, providers and CLI; Svelte, Vue and Astro source adapters; unplugin; bundler adapters, AnalogJS, WordPress CMS integration and Next.js; then `i18n-works`. A package already on npm at that version is skipped, so a re-run after a partial failure is safe. Each package is published with provenance.
5. **Create a GitHub Release** whose notes list the changes since the previous tag, followed by the coverage and package sections.

Pushes without a releasable commit do nothing.

The `test` job uploads `coverage-summary`, from `bun run test:coverage`. The `build` job writes `package-pack`, from `npm pack --dry-run --json`, for the umbrella `i18n-works` package only. The twenty split packages are dry-run packed too, but their reports are not in the notes.

The GitHub Release notes end with three generated sections:

- **Test coverage:** statements, branches, functions and lines for the released commit.
- **Package:** tarball size, unpacked size, file count, and distribution by location and type, for the `i18n-works` package.
- **Dependencies:** runtime and peer dependencies from the `i18n-works` `package.json`. Dependencies are not bundled into `dist/`.

No coverage threshold is enforced and no size limit is checked. A drop in coverage or an increase in package size does not block a release. To check coverage before pushing, run the command in [Test coverage](#test-coverage) locally.

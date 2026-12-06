---
title: Test coverage and release
description: Run the test suite with coverage, and how the release pipeline verifies, versions and publishes the package.
---

## Test coverage

Run the suite with coverage (V8 provider, `src/**`):

```bash
bunx vitest run --coverage --coverage.include='src/**' --coverage.reporter=text
```

## Compatibility matrix

[.github/workflows/compatibility.yml](https://github.com/rand0mC0d3r/i18n-works/blob/main/.github/workflows/compatibility.yml) runs on pull requests, on pushes to `main` and on manual runs. It is separate from the release pipeline, so it does not gate releases. It has three jobs:

- **node-tests:** runs `bun run test` on Node 22.18, 24 and 26.
- **pack:** builds on Node 22.18, parses every emitted `.js` file with `node --check`, imports `dist/index.js` and `dist/runtime/index.js`, and uploads the packed tarball. The build target is `node22.18` in [tsdown.config.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/tsdown.config.ts), so the emitted JavaScript must run on the lowest supported Node.
- **consumer:** installs the tarball into a new app with each row below, builds it with [scripts/compat-smoke.mjs](https://github.com/rand0mC0d3r/i18n-works/blob/main/scripts/compat-smoke.mjs), then builds again with a seeded German catalogue and checks that the output contains the translated text.

| Row                             | Node  | Vite   | Rolldown   | Svelte                | Astro                   |
| ------------------------------- | ----- | ------ | ---------- | --------------------- | ----------------------- |
| Vite 4.4 floor                  | 22.18 | 4.4.0  | 1.0.0-rc.4 | — (TypeScript only)   | —                       |
| Vite 5, Svelte and Astro floors | 22.18 | ^5.4.0 | ^1.0.0     | 5.0.0 (plugin 4.0.0)  | 4.0.0 (compiler 2.4.0)  |
| Vite 6                          | 24    | ^6.3.0 | ^1.3.4     | ^5 (plugin ^5)        | ^5 (compiler ^2)        |
| Vite 7                          | 24    | ^7.0.0 | ^1.3.4     | ^5 (plugin ^6)        | —                       |
| Vite 8, latest                  | 26    | ^8.4.0 | ^1.3.4     | 5.60.2 (plugin 7.3.3) | 7.4.14 (compiler 4.0.0) |

The consumer rows build the app, so they do not check the Vite dev server. Vite 4.0 to 4.3 fail on the dev server, as [Version notes](../../reference/version-notes/) explains.

To run one row locally, build and pack the package from the repository root, then run the same command the workflow runs:

```bash
bun run build
mkdir -p compat-pack && npm pack --pack-destination compat-pack
node --input-type=module -e "import { main } from './scripts/compat-smoke.mjs'; process.exit(main(process.argv.slice(1)));" -- --tarball compat-pack/i18n-works-*.tgz --spec '{"vite":"^8.4.0","rolldown":"^1.3.4","svelte":"5.60.2","vitePluginSvelte":"7.3.3","astro":"7.4.14","astroCompiler":"4.0.0"}'
```

## Release pipeline

Every push to `main` runs [.github/workflows/release.yml](https://github.com/rand0mC0d3r/i18n-works/blob/main/.github/workflows/release.yml):

1. **Verify.** The `verify` job runs first.
2. **Version bump.** Computed from [conventional commits](https://www.conventionalcommits.org/) since the last `v*` tag. `feat`, `fix` and `perf` each bump the patch version. A `!` after the type or a `BREAKING CHANGE:` footer bumps the major version. Other types, such as `docs`, `chore` and `test`, do not release. The script never bumps the minor version on its own. See [Versioning and releases](../../reference/versioning/) for what this means for users.
3. **Publish** to npm and create a GitHub Release whose notes list the changes since the previous tag.

Pushes without a releasable commit do nothing. The release commit is `chore(release): vX.Y.Z [skip ci]`.

The `verify` job also produces these artifacts:

- `coverage-summary`: from `bun run test:coverage`, which writes `coverage/coverage-summary.json`.
- `package-pack`: from `npm pack --dry-run --json` after the build.

The GitHub Release notes end with three generated sections:

- **Test coverage:** statements, branches, functions and lines for the released commit.
- **Package:** tarball size, unpacked size, file count, and distribution by location and type.
- **Dependencies:** runtime and peer dependencies from `package.json`. Dependencies are not bundled into `dist/`.

No coverage threshold is enforced and no size limit is checked. A drop in coverage or an increase in package size does not block a release. To check coverage before pushing, run the command in [Test coverage](#test-coverage) locally.

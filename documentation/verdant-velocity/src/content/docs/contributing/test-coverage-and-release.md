---
title: Test coverage and release
description: Run the test suite with coverage, and how the release pipeline verifies, versions and publishes the package.
---

## Test coverage

Run the suite with coverage (V8 provider, `src/**`):

```bash
bunx vitest run --coverage --coverage.include='src/**' --coverage.reporter=text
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

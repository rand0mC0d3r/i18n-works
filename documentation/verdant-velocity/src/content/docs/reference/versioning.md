---
title: Versioning and releases
description: How i18n-works picks version numbers from commit messages, what each release contains, and where breaking changes are listed.
---

i18n-works uses [semantic versioning](https://semver.org/). The version number comes from the commit messages on `main`, not from a manual choice, so the commit type decides what users see.

## How the version number changes

Each push to `main` compares the commits since the last `v*` tag with [conventional commits](https://www.conventionalcommits.org/):

| Commit                                             | Release    |
| -------------------------------------------------- | ---------- |
| `!` after the type, or a `BREAKING CHANGE:` footer | Major      |
| `feat`, `fix`, `perf`                              | Patch      |
| Any other type, such as `docs`, `test` or `chore`  | No release |

When several commits are included, the largest bump wins. The script never bumps the minor version on its own, so a new feature ships as a patch release. A breaking change moves the version to the next major, so a `0.x` release with a breaking change becomes `1.0.0`.

If no commit since the last tag is releasable, the push does not publish anything.

## What a release contains

Each release is published to npm and gets a GitHub Release. The release notes group the commits in this order:

1. **⚠ BREAKING CHANGES**
2. **Features**
3. **Bug Fixes**
4. **Performance Improvements**
5. **Other Changes**

The notes also include the test coverage, the package size and the dependencies for the released commit. These are reported for information only. A release is not blocked by a coverage drop or a larger package.

Releases run one at a time, so a later push waits for the earlier release to finish.

## Packages

The release publishes four packages, and they always share one version number:

| Package              | What it holds                                                                     |
| -------------------- | --------------------------------------------------------------------------------- |
| `i18n-works`         | The Vite plugin, the CLI, the `vite-i18n` command and the runtime entry points.   |
| `@i18n-works/core`   | The framework-neutral engine: extraction, transforms, catalogues and translation. |
| `@i18n-works/svelte` | The Svelte source adapter. It is used when `.svelte` files are scanned.           |
| `@i18n-works/astro`  | The Astro source adapter. It is used when `.astro` files are scanned.             |

`i18n-works` pins the three `@i18n-works/*` packages to that exact version, so installing one version of `i18n-works` always installs matching adapters.

## Upgrading between releases

Read the **BREAKING CHANGES** section of the GitHub Release before you upgrade, and follow the steps in [Upgrading](../../upgrading/). That page covers the changes that need action in your project.

A change that breaks existing setups must be committed as a breaking change. That places it under BREAKING CHANGES and moves the version to the next major.

## Pinning a version

Because a patch release can include bug fixes and performance changes, pin the version in your lockfile and upgrade on purpose. Check the release notes for each patch you take.

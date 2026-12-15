---
title: Bundler matrix
description: What each of the six bundler integrations supports, how each is tested, and the lowest and latest versions covered by CI.
icon: list-format
---

i18n-works supports six bundler integrations. This page lists what each one supports, how each behaviour is checked, and which versions CI covers. For the frameworks that run on top of Vite, see [Framework support](../framework-support/).

## Setup and versions

| Bundler | Install                                | Peer range             | Lowest tested (CI)   | Latest tested (CI)    | Config file loaded by                                           |
| ------- | -------------------------------------- | ---------------------- | -------------------- | --------------------- | --------------------------------------------------------------- |
| Vite    | `i18n-works` (plugin in `vite.config`) | `vite` >=4.4.0         | `vite` 4.4.0         | `vite` ^8.4.0         | Vite's own config loader                                        |
| esbuild | `@i18n-works/bundler-esbuild`          | `esbuild` >=0.17.0     | `esbuild` 0.17.0     | `esbuild` ^0.28.0     | esbuild, which bundles the file first                           |
| Rollup  | `@i18n-works/bundler-rollup`           | `rollup` >=4.0.0       | `rollup` 4.0.0       | `rollup` ^4.71.0      | Rollup, which bundles the file first                            |
| rspack  | `@i18n-works/bundler-rspack`           | `@rspack/core` >=2.0.0 | `@rspack/core` 2.0.0 | `@rspack/core` ^2.3.0 | Node's module loader, so plain ES module code only              |
| webpack | `@i18n-works/bundler-webpack`          | `webpack` >=5.61.0     | `webpack` 5.61.0     | `webpack` ^5.113.0    | Node's module loader, so plain ES module code only              |
| Bun     | `@i18n-works/bundler-bun`              | `bun` >=1.2.22         | Not in CI yet        | Not in CI yet         | Bun's own loader, which runs TypeScript and ES modules natively |

All five Node-based bundlers need Node.js 22.18 or later. Bun needs Bun 1.2.22 or later and runs without Node.js. The lowest row is a fresh install of the packed tarballs with the lowest peer versions, and the latest row uses the current release of each bundler.

webpack 5.61.0 is the lowest version that works on Node 17 and later. Earlier 5.x releases hash modules with MD4, which OpenSSL 3 rejects. See [Version notes](../version-notes/).

## What each bundler supports

Each row shows what happens. The last column names how the behaviour is checked. "Real watch run" means the behaviour was seen in a live watch session, and CI does not repeat it.

| Behaviour                                                      | Vite                         | esbuild              | Rollup                    | rspack                | webpack                | Bun                         | Checked by                                                                                   |
| -------------------------------------------------------------- | ---------------------------- | -------------------- | ------------------------- | --------------------- | ---------------------- | --------------------------- | -------------------------------------------------------------------------------------------- |
| Production build includes translated text                      | Yes                          | Yes                  | Yes                       | Yes                   | Yes                    | Yes                         | CI tarball smoke (Node bundlers); unit tests & example build (Bun)                           |
| Runtime delivery (one catalogue per locale)                    | Yes                          | Yes (shared module)  | Yes (shared module)       | Yes (shared module)   | Yes (shared module)    | Yes (shared module)         | Shared runtime module tests. Vite also has the example `build:runtime` scripts               |
| Source change rebuilds in watch mode                           | Yes, dev server              | Yes, `context.watch` | Yes, `rollup --watch`     | Yes, `rspack --watch` | Yes, `webpack --watch` | Via `bun --watch`           | Real watch run for all five Node bundlers, plus watch-file tests                             |
| Hand edit to `locales/<locale>.json` rebuilds and is kept      | Yes                          | Yes                  | Yes                       | Yes                   | Yes                    | On rebuild (`bun --watch`)  | Real watch run for all five Node bundlers                                                    |
| Change to `i18n-works.config.js` reloads options               | Yes, restarts the dev server | Yes                  | Yes                       | Yes                   | Yes                    | On restart (`bun --watch`)  | Vite: restart in `dev-server.ts`. Others: unit tests of the watch file, not a real watch run |
| Hot module replacement (page updates without reload)           | Yes                          | No, reload the page  | No, reload the page       | No, reload the page   | No, reload the page    | No, reload the page         | Real Vite dev watch run; reload behaviour follows from the bundler design                    |
| Source maps are written when the bundler is set to write them  | Yes, `build.sourcemap`       | Yes, `sourcemap`     | Yes, `sourcemap` on write | Yes, `devtool`        | Yes, `devtool`         | Yes, `sourcemap`            | CI tarball smoke (Node bundlers); unit test in `test/bun-plugin.test.ts` (Bun)               |
| Production output has no dev-only listener (`import.meta.hot`) | Yes                          | Yes                  | Yes                       | Yes                   | Yes                    | Yes                         | Vite: build tests. Others: built output checked in smoke/unit tests                          |
| Installs from a published tarball, not the workspace           | Yes                          | Yes                  | Yes                       | Yes                   | Yes                    | Not in CI yet               | CI tarball smoke, per row                                                                    |

## How the watch behaviour works

- **Vite** runs the plugin in the dev server. When a catalogue changes, the plugin sends an update to the page. Changes to the config file restart the dev server, because Vite loads the config only once.
- **esbuild, Rollup, rspack and webpack** register the source files, the catalogues and `i18n-works.config.js` as watch files. A change to any of them triggers a rebuild, and the next rebuild uses the new options. The page is not updated in place, so reload it after each rebuild.
- **Bun** has no watch mode in `Bun.build`. Run the build script with `bun --watch`, which restarts the process on a change, so the options are read again. The Bun plugin is not in the CI consumer rows, so it is covered by the unit tests in `test/bun-plugin.test.ts` and by the example build.
- **Hand edits.** A hand edit to a catalogue is kept as that locale's translation on the next rebuild, as long as the source text does not change. See [Known limitations](../known-limitations/).

## Production builds

In a production build, the plugin does not emit the hot-update listener. This is checked for each bundler in the built output. Source maps are written when the bundler's own setting is on. For Astro pages that ship no JavaScript, no map is written, so the smoke check skips the map check for them.

## Where the checks run

- **CI consumer rows** install the packed tarballs into a clean project, build each bundler with its lowest peer versions and its latest versions, and check the German output and source maps. The rows are `bundlers-floor` (Node 22.18) and `bundlers-current` (Node 26) in [compatibility.yml](https://github.com/rand0mC0d3r/i18n-works/blob/main/.github/workflows/compatibility.yml).
- **Unit and integration tests** run on Node 22.18, 24 and 26. They cover watch-file registration, the runtime module, and real rollup, webpack and rspack watch runs.
- **Manual checks** cover the live watch sessions in the table above. Run them again when you change the watch code.

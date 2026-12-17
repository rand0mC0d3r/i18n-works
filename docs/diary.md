# Development diary

## 2026-12-17: Priority 2 packaging polish (readable dist, `default` conditions, LICENSE, single bin, publint)

- Turned `minify` off in [tsdown.config.ts](../scripts/tsdown.config.ts) for ESM and CJS builds, so published stack traces stay readable. The umbrella build now deletes the empty `dist/cli/bin.d.ts`.
- Added a `default` condition after `import` on every ESM export, so Node 22.18+ `require(esm)` works from CommonJS configs. [package-manifests.test.ts](../test/package-manifests.test.ts) enforces it through `findMissingDefaultCondition`.
- Every package tarball now carries `LICENSE`. Only the first config of a multi-config package copies it (`next`, `parcel`), because parallel copies hit `EBUSY` on Windows. The copies are gitignored via `packages/*/LICENSE`.
- `@i18n-works/cli` is library-only: its `bin`, `src/bin.ts` and `sideEffects` entry are gone, and `i18n-works` owns the one `i18n-works` executable (a test asserts that). The bin test moved to [packages/i18n-works/test/bin.test.ts](../packages/i18n-works/test/bin.test.ts).
- `i18n-works` declares `@types/bun` as an optional peer, because `i18n-works/bun` types import `bun`.
- Added `bun run lint:publish` ([scripts/publint.ts](../scripts/publint.ts), strict, suggestion level), run in the release workflow after `bun run build`. It runs under Node because Bun cannot resolve `@publint/pack` through its isolated install links.
- `bun install --force` was needed once so `publint`'s dependencies were linked. In the sandbox, Vite's `realpath` fails with `EPERM` on `node_modules/.bun`, so run `bun run check` outside it.

## 2026-12-17: Priority 1 package-layering & umbrella cleanup

- Extracted bundler-agnostic orchestration (`Syncer`, `BundlerRunner`, config loaders, optional adapter discovery, dev-server HMR, single-file transforms, `virtual:i18n-works` codegen, and unified runtime resolution `resolveInstalledPackage` / `resolvePackageEntry` / `resolveRuntimePackage`) out of `@i18n-works/unplugin` into `@i18n-works/build`, leaving `@i18n-works/unplugin` as a thin `unplugin` hook adapter (`createI18nWorksUnplugin`). Rewired `@i18n-works/cli`, `@i18n-works/analog`, and `@i18n-works/parcel` onto `@i18n-works/build` so none of them pull in `unplugin` or `webpack-virtual-modules`.
- Moved provider wire schemas (`chatCompletionSchema`, `anthropicMessageSchema`, `geminiResponseSchema`, `translationMapSchema`) from `@i18n-works/core` to `@i18n-works/providers` (exporting validator combinators and `ObjectOf` from `@i18n-works/core`), and added `defineConfig` to `@i18n-works/core` and `i18n-works`.
- Cleaned the `i18n-works` umbrella surface: removed `tpick` and compiler re-exports from root `.` (keeping `.` free of `oxc-parser` and `@i18n-works/runtime`), added `i18n-works/compiler`, and removed leaked internal helpers (`loadViteConfig`, `loadEsbuildConfig`, `loadRollupConfig`, `createWebpackPlugin`) from bundler subpaths.
- Replaced the hardcoded `CLIENT_DTS` string in [scripts/tsdown.config.ts](../scripts/tsdown.config.ts) with a single-source [packages/runtime/client.d.ts](../packages/runtime/client.d.ts) copied to `dist/client.d.ts` and exposed as `./client` on `@i18n-works/{runtime,analog,next,parcel}` as well as `i18n-works/client`.
- Relaxed internal `@i18n-works/*` `dependencies` and `peerDependencies` from exact `"1.1.1"` pins to caret (`"^1.1.1"`) ranges across all 15 publishable packages and updated [.github/scripts/release.ts](../.github/scripts/release.ts) (`pinInternalDependencies`).
- Scoped `scripts/package-json.eslint.config.mjs` ignores from `"**/build/**"` to `"examples/**/build/**"` and updated `test/package-manifests.helpers.ts` so `packages/build/package.json` is not skipped as a build directory; added a `**/*.d.ts` `"import/unambiguous" = "off"` override in [bunfig.toml](../bunfig.toml) because ambient `.d.ts` files cannot hold a top-level `export {}` without turning `declare module "virtual:i18n-works"` into a module augmentation (TS2664).

## 2026-12-17: Post-consolidation documentation, npm READMEs, and diagram refresh

- Fixed [edition.ts](../documentation/src/lib/edition.ts) to import `packages/i18n-works/package.json` instead of the versionless private root `package.json` (which otherwise rendered `vundefined` in `<LatestEdition />` on the docs homepage).
- Added the 10-subpath umbrella export cheat sheet to [packages.md](../documentation/src/content/docs/reference/packages.md), added [monorepo-architecture.md](../documentation/src/content/docs/contributing/monorepo-architecture.md) to the Contributing section, and updated [next.mdx](../documentation/src/content/docs/getting-started/installation/next.mdx) to present Turbopack (default in Next.js 16) alongside webpack in tabs.
- Updated [tsdown.config.ts](../scripts/tsdown.config.ts) (`writeNpmReadme`) to rewrite relative `images/` paths to raw GitHub URLs when copying root `README.md` into `packages/i18n-works/README.md`, and replaced relative `../` links in `packages/{next,parcel,unplugin}/README.md` with npmjs.com URLs.
- Regenerated 21 stale diagrams (7 core docs diagrams, 12 installation diagrams, and 2 presentation graphics) so every diagram matches the 14-package layout, short package names, `i18n-works` CLI binary, `i18n-works/runtime` subpath, and 8 bundlers / 13 frameworks.
- Updated [install-i18n-works.mjs](../scripts/install-i18n-works.mjs) to detect Vue, AnalogJS, Next.js, and React Router 8.

## 2026-12-17: Phase 3 monorepo root isolation, unified tsdown config, isolated browser tsconfigs, and topological releases

- Separated the private monorepo root (`i18n-works-monorepo`, `"private": true`) from the published `i18n-works` umbrella package in `packages/i18n-works/` (`src/` + `dist/`), and copied root `llms.txt`, `README.md`, and `LICENSE` into `packages/i18n-works/` in `onSuccess` (gitignored so builds do not dirty git status).
- Relocated the two provider tests (`fallback.test.ts`, `resilience-openai.test.ts`) to `packages/providers/test/` and the `extractMessages` fingerprint test to `packages/compiler/test/extract.test.ts`, eliminating circular `devDependencies` from `packages/core/package.json`.
- Replaced all 14 duplicated per-package `tsdown.config.ts` files with a single [scripts/tsdown.config.ts](../scripts/tsdown.config.ts) invoked via `tsdown --config ../../scripts/tsdown.config.ts`, hoisted `tsdown` and `rollup-plugin-visualizer` to root `devDependencies`, and set `cwd: process.cwd()` inside the shared config because `tsdown --config <path>` otherwise defaults `cwd` to the config file's directory (`scripts/`).
- Browser-only packages (`packages/runtime` and `packages/cms-wordpress`) use `tsconfig.build.json` (`"types": []`, `src/**/*.ts`) instead of `tsconfig.json`, because `bun lint` (`typeAware = true`) resolves a package's `test/` files against the nearest `tsconfig.json` and loses `vitest/globals` when `tsconfig.json` sets `"types": []`. Both `bun run typecheck` and `tsdown` check `tsconfig.build.json` directly.
- Added `publish-order` (deterministic Kahn's topological sort with cycle detection) and standard SemVer (`feat` → minor) to [.github/scripts/release.ts](../.github/scripts/release.ts), replacing hardcoded package lists in [.github/workflows/release.yml](../.github/workflows/release.yml) and [.github/workflows/compatibility.yml](../.github/workflows/compatibility.yml).

## 2026-12-17: Phase 2 package consolidation and short names

- Consolidated the workspace from 21 packages to 14 packages: dropped the 6 thin `@i18n-works/bundler-{vite,webpack,esbuild,rollup,rspack,bun}` wrapper packages (users import from `i18n-works/vite`, `i18n-works/webpack`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/rspack`, and `i18n-works/bun`), renamed `@i18n-works/bundler-parcel` to `@i18n-works/parcel`, and renamed `@i18n-works/framework-{svelte,vue,astro,analog}` to `@i18n-works/{svelte,vue,astro,analog}`.
- Unified `@i18n-works/framework-next` and `@i18n-works/bundler-turbopack` into `@i18n-works/next` (`.`, `./webpack`, `./turbopack`, `./loader`, `./runtime-loader`, `./runtime`, `./virtual-runtime`), removing the `@i18n-works/bundler-webpack` dependency in favor of `@i18n-works/unplugin` directly and updating the Turbopack `virtual-runtime.js` path regex to `/next[/\\]dist[/\\]virtual-runtime\.js$/u`.
- Dropped the `tpick` re-export and `@i18n-works/runtime` dependency from `@i18n-works/core`, giving `@i18n-works/core` zero internal dependencies (`tpick` lives in `@i18n-works/runtime` and `i18n-works/runtime`).
- Fixed the topological publish order in [release.yml](../.github/workflows/release.yml) (`runtime` before `core`, `unplugin` before `cli`) and updated [package-manifests.test.ts](../test/package-manifests.test.ts) to enforce the 13 workspace packages and zero internal dependencies on `core`.

## 2026-12-17: Phase 1 package inheritance & bundler-neutral umbrella redesign

- Decoupled `@i18n-works/compiler` from the umbrella package (`FORMAT_MODULE` changed from `"i18n-works/runtime"` to `"@i18n-works/runtime"`), resolved `@i18n-works/runtime` lazily inside `@i18n-works/unplugin` and `@i18n-works/bundler-parcel`, and added `"default"` + `"sideEffects": false` to `@i18n-works/runtime/package.json`.
- Replaced the `rolldown` peer dependency in `@i18n-works/compiler` (and root `package.json`) with `oxc-parser` as a direct dependency of `@i18n-works/compiler`. In [parcel-plugin.helpers.ts](../test/parcel-plugin.helpers.ts), `oxc-parser` is resolved from `packages/compiler/package.json` as an external native addon because Bun does not hoist sub-package dependencies into root `node_modules`.
- Moved lazy bundler config loaders (`loadViteConfig`, `loadEsbuildConfig`, `loadRollupConfig`, and bundler-agnostic `loadProjectConfig`) into `@i18n-works/unplugin/src/config-loaders.ts`, removing `@i18n-works/bundler-vite` from `@i18n-works/cli`, `@i18n-works/framework-analog`, and root `i18n-works` `dependencies`.
- Replaced the `process.env["I18N_WORKS_NEXT"]` side-channel between `@i18n-works/framework-next` and `@i18n-works/unplugin` with an explicit `CreateUnpluginOptions.onlyIndexed` option passed through `createWebpackPlugin({ onlyIndexed: true })`.
- Made `i18n-works` a bundler-neutral umbrella: dropped the default Vite export on `.`, dropped the `"browser"` condition on `.`, dropped `./tools` and `@i18n-works/core/runtime`, renamed the CLI binary from `vite-i18n` to `i18n-works`, added subpath exports (`./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./client`), and marked all bundler peer dependencies optional.
- CI's `Test with coverage` job runs `bun run test:coverage` on a clean checkout without running `bun run build` first, so `packages/runtime/dist/index.js` is absent. Because `import.meta.resolve()` returns export paths without checking disk existence, `resolveInstalledPackage` in [module-resolve.ts](../packages/unplugin/src/module-resolve.ts) verifies `existsSync(candidate)` before returning a path (avoiding Rollup `ENOENT`), and Parcel runtime-resolution tests install a local temp fixture under `node_modules/@i18n-works/runtime` instead of assuming workspace `dist/` is built.

## 2026-12-14: `bun lint` requires Bun canary, and npm canary tags differ from `bun --revision`

- Stable Bun `1.4.5` ships `bun fmt` and `bun check` but omits `bun lint`, causing `bun run lint:check` and [package-manifests.test.ts](../test/package-manifests.test.ts) to fail with `error: Script not found "lint"`. Switch back with `bun upgrade --canary`.
- `bun --revision` on canary reports `1.5.0-canary.1+<sha>`, whereas the npm `bun` package publishes canary releases under `1.4.5-canary.YYYYMMDD.N` (`npm view bun dist-tags`). Because [setup-bun-deps](../.github/actions/setup-bun-deps/action.yml) runs `npm install -g "bun@$BUN_VERSION"`, always check `npm view bun dist-tags` when bumping `packageManager` in [package.json](../package.json) and `bun-version` in [action.yml](../.github/actions/setup-bun-deps/action.yml).

## 2026-12-14: Silencing Vite 8.4 `configLoader: 'native'` warnings in `loadViteConfig`

- Vite 8.4 added a `vite:native-config-compat-check` warning inside `loadConfigFromFile` whenever a `.js` file with ESM syntax is loaded from a directory without `"type": "module"` in its closest `package.json` (such as test temp directories or CJS/Next.js projects like `examples/framework-next`).
- Passing `"silent"` as the `logLevel` argument to `loadConfigFromFile(env, file, root, "silent")` in [config-file.ts](../packages/bundler-vite/src/config-file.ts) matches the `logLevel: "silent"` used by [bundler-esbuild](../packages/bundler-esbuild/src/config-file.ts) and [bundler-rollup](../packages/bundler-rollup/src/config-file.ts). It stops Vite from printing misleading "Your Vite config..." warnings and duplicate `failed to load config from ...` errors to stderr while keeping `loadOptionsFile`'s own formatted errors and preserving Vite `>=4.4.0` compatibility.

## 2026-12-13: Self-hosted GitHub Pages static previews for all 18 installation guides

- Replaced `@codesandbox/sdk` microVMs with zero-cost static builds hosted directly on GitHub Pages under `documentation/public/previews/<key>/` via [scripts/previews/registry.ts](../scripts/previews/registry.ts) and [scripts/previews/build.ts](../scripts/previews/build.ts) (`bun run docs:previews --all` or `<key...>`), embedded via [ExamplePreview.astro](../documentation/src/components/ExamplePreview.astro) with an instant `App preview` iframe tab and an interactive `Source files` code viewer tab.
- Reuses each matching `examples/<dir>/node_modules` directory via symlink during preview builds so all 18 previews rebuild cleanly offline against the current workspace packages, falling back to `npm install` when a local example directory has no `node_modules`.
- Plain Vite, JSX, SFC, and standalone bundler previews use relative paths (`base: "./"`, `./styles.css`, `./main.js`, and `publicPath: "auto"` for webpack/rspack). Meta-frameworks target `/i18n-works/previews/<key>/`: Astro (`output: "static"` + `base`), Next.js (`output: "export"` + `basePath`), AnalogJS (`ssr: false` + `base` + `<base href>` + `tsconfig.app.json`), React Router 8 (`ssr: false` + matching trailing-slash `basename` and Vite `base`), and TanStack Start (`prerender: { enabled: true }` + `router.basepath`).
- React Router 8's SPA prerenderer starts `vite.preview({ logLevel: "silent" })` and exits 1 silently if `basename` does not start with Vite's `base`; both must include the trailing slash (`/i18n-works/previews/react-router/`).
- Inside the monorepo, webpack's `experiments: { typescript: false }` prevents webpack from resolving workspace `@i18n-works/runtime` `.ts` sources (which use TS parameter properties) instead of built `dist/` JS.
- For Astro runtime locale switching, keep client-side `t()`/`tt()` calls in a separate `src/client.ts` imported from `<script>` so Astro's virtual script module does not trigger hash-mismatch warnings on `.astro` files.
- Added `documentation/public/previews/**` to `[fmt].ignorePatterns` in [bunfig.toml](../bunfig.toml) so `bun fmt` skips minified static preview bundles.

## 2026-12-13: CodeSandbox SDK live preview for all 18 installation guides

- Generalized `@codesandbox/sdk` generation across all 18 guides in `documentation/src/content/docs/getting-started/installation/` via [scripts/codesandbox/registry.ts](../scripts/codesandbox/registry.ts) and [scripts/codesandbox/provision.ts](../scripts/codesandbox/provision.ts) (`bun run docs:sandboxes --all` / `--missing` / `<key...>`).
- JS/TS/JSX/TSX, Svelte (`svelteAdapter`), and Vue (`vueAdapter`) examples pre-build `.i18n-works/` catalogues at generation time via `@i18n-works/compiler` + `buildCatalogs`; Astro and AnalogJS examples include an offline deterministic dictionary provider in `i18n-works.config.js` so their peer compilers (`@astrojs/compiler`, `@angular/compiler`) extract and translate inside the sandbox without needing AI API keys.
- CodeSandbox's default universal template ships Node `v20.12.1`, while `i18n-works` requires Node `>=22.18.0` and Vite 8 / Rolldown needs Node 22's npm so `@rolldown/binding-linux-x64-gnu` installs cleanly. `.codesandbox/setup.sh` activates Node 22 via `/home/codespace/nvm/nvm.sh`, verifies the target binary before updating `/home/codespace/nvm/current`, and runs a clean `npm install`. For Bun, avoid `bash -lc` after setting `PATH` because a login shell resets `PATH` and drops `$HOME/.bun/bin`; use `bash -c 'export PATH="$HOME/.bun/bin:$PATH"; ...'`.
- Always call `client.dispose()` after `await client.disconnect()`, and call `sdk.sandboxes.hibernate(sandbox.id)` after port readiness so snapshots stay warm for HTTP wakeup without consuming concurrent VM slots.
- In `package.json`, end `bun -e '...'` scripts with `--` when forwarding CLI flags such as `--out`, `--missing`, or `--new`, otherwise Bun consumes flags like `--out` itself.

## 2026-12-13: AnalogJS framework adapter (`@i18n-works/framework-analog`)

- AnalogJS had been dropped earlier because `@analogjs/vite-plugin-angular` builds its Angular program from disk in `buildStart` and emits compiled JavaScript in `transform`, discarding any `order: "pre"` Vite transform.
- `@i18n-works/framework-analog` solves this by keeping source indexing in `buildStart` (including inline `@Component({ template })` and external `@Component({ templateUrl })` templates parsed via `@angular/compiler`'s `parseTemplate`), and running its Vite `transform` hook with `order: "post"` on the JavaScript emitted by `@analogjs/vite-plugin-angular`.
- All three AnalogJS compilation backends (`ngtsc`, `fastCompile`, `ngp`) preserve `import { t, tt, tauto } from "virtual:i18n-works"`, direct TS calls, and template member calls (`ctx.t(...)`, `ctx_r0.tt(...)`, `this.t(...)`). `extractCompiledMessages` and `remapResolvedMessages` in [compiled.ts](../packages/framework-analog/src/compiled.ts) re-extract call sites from the compiled JS and pair them back to the indexed registry IDs before calling `transformSource`.
- `@angular/compiler` is resolved first via `createRequire(filename)` so workspace-linked or pnpm-isolated installs locate the consumer project's `@angular/compiler`, falling back to `loadPeer` for the standard install hint when missing.
- When an external `templateUrl` `.html` file changes in dev mode, `handleHotUpdate` clears `session.syncer.state.extractions.delete(owner)` before calling `hotUpdate(session, owner)`, because the owning `.ts` file's hash is unchanged and `Syncer.extractFile` would otherwise return the cached extraction.
- `buildStart` uses `session.syncer.runSync(...)` instead of raw `sync(...)` so multi-environment Vite builds (client + SSR) serialize cleanly without racing.

## 2026-12-13: Linting and formatting every `package.json` across the codebase

- `bun fmt` already formats and sorts every `package.json` across the repository (root, `packages/*`, `examples/*`, and `documentation/`) via `sortPackageJson = { sortScripts = true }` in [bunfig.toml](../bunfig.toml).
- `bun lint` cannot enable its built-in `json/*` rules from `bunfig.toml` alone; Bun requires an ESLint flat config declaring `language: "json/json"` with `@eslint/json`. Putting an `eslint.config.mjs` at the repo root alongside `bunfig.toml` disables `[lint.categories]` for JS/TS files and leaks root JS/TS `[lint.rules]` onto JSON files, so JSON linting runs with its own dedicated config pair: [package-json.eslint.config.mjs](../scripts/package-json.eslint.config.mjs) and [package-json.bunfig.toml](../scripts/package-json.bunfig.toml), invoked by `lint:package-json` inside `lint:check` and `lint:fix`.
- `json/sort-keys` is intentionally omitted for `package.json` because alphabetical key sorting conflicts with `bun fmt`'s conventional `package.json` key ordering (`sortPackageJson`).
- [package-manifests.test.ts](../test/package-manifests.test.ts) verifies that every repository `package.json` stays covered by both `bun fmt` and `lint:package-json`.

## 2026-12-09: Native config reload and workspace versions

- Native config reload cannot rely on a dynamic import URL alone to bypass Bun's module cache. Copy the config contents beside the original file under a random `.mjs` filename and import that URL; relative sibling imports keep resolving beside the config, and the temporary file is removed afterward.
- Workspace package versions must stay aligned when publishing. The root and every `@i18n-works/*` package should use the same release version and internal dependency pins.

Lessons from feature work on the plugin: what to remember, which checks caught real problems, and what still needs attention. For performance work, see [performance-diary.md](../docs/performance-diary.md).

Keep this diary updated as you work. Add a dated entry for each new lesson, and do not store these notes in the memory service, which is unavailable for this repository.

## 2026-12-12: TypeScript 7.1.1-rc and runtime export verification

- TypeScript `7.1.1-rc` passes root typecheck, lint, formatting, 611 tests and all package/example builds. The package build's `Emit types with TypeScript Go` path accepts the RC.
- Verify subpath exports by importing the built package, not only by running tests. The root `./runtime` and `./tools` exports had pointed at `dist/runtime/index.*`, but the build emits `dist/runtime.*`; the package export map now matches those files.
- Example builds exposed stale `node_modules` copies of `i18n-works` as a separate failure. Reinstalling the local file package restored the current workspace package instead of an older published copy.

## 2026-12-06: Lint rules left off on purpose

- `func-style` is set to `["error", "declaration", { allowArrowFunctions = true }]` in [bunfig.toml](../bunfig.toml). The default `expression` flags 243 `function` declarations, which is the codebase style. The `declaration` setting flags only `const f = function () {}` and currently has no hits.
- `no-continue` stays off. Its 16 hits are loop guard clauses, and rewriting them as nested `if`s makes the code harder to read.
- `n/no-sync` stays off. Its 36 hits are mostly test setup and build-time CLI or config reads, where sync I/O is deliberate. The browser runtime has none.

## 2026-12-06: Strict lint rules and what was turned off

The uncommitted lint rules in [bunfig.toml](../bunfig.toml) gave 142 errors. Most were auto-fixable. Three decisions were made on purpose.

- `unicorn/no-null` and `vitest/require-hook` are off. `null` is a real wire value in [schemas.ts](../packages/core/src/schemas.ts), and top-level `vi.fn` setup in tests is intentional.
- `sort-keys` is off for the four core files in the `[[lint.overrides]]` block: [validator.ts](../packages/core/src/validator.ts), [stats.ts](../packages/core/src/core/stats.ts), [store.ts](../packages/core/src/io/store.ts), and [registry.ts](../packages/core/src/identity/registry.ts). Provider prompts live in [prompt.ts](../packages/providers/src/prompt.ts). Override paths must follow the files when they move, or the rules silently apply again. Their key order is persisted to `registry.json`, sent to the LLM, or printed by `--json`. Reordering them changes output.
- `sort-keys` uses `caseSensitive = false`, so it agrees with `perfectionist/sort-objects` on keys such as `SOUTH_AMERICA` and `SOUTHEAST_ASIA` in [locales.ts](../packages/core/src/locales.ts).

**What to remember**

- `vi.fn().mockResolvedValue(response)` returns the same `Response` on every call. The second read fails with `Body is unusable`. The `prefer-mock-promise-shorthand` auto-fix can introduce this, so use `vi.fn(() => Promise.resolve(...))` or `mockResolvedValueOnce` chains when a mock is called more than once.
- `async () => value` with no `await` fails `@typescript-eslint/require-await`. Use `() => Promise.resolve(value)` instead.
- `new Response(JSON.stringify(x), init)` becomes `Response.json(x, init)` (`unicorn/prefer-response-static-json`).

## 2026-12-06: Lint rules that conflict with each other

`import/consistent-type-specifier-style` moves inline `type` specifiers onto separate `import type` lines. `no-duplicate-imports` then flags those pairs unless `allowSeparateTypeImports = true` is set in [bunfig.toml](../bunfig.toml). That matches `@typescript-eslint/consistent-type-imports`, which already prefers separate type imports.

**What to remember**

- `vitest/no-importing-vitest-globals` needs `test.globals: true` in [vitest.config.ts](../vitest.config.ts) and `vitest/globals` in the tsconfig `types`. Without them, the removed imports leave `describe` and `expect` untyped, which produces thousands of `no-unsafe-*` errors.
- A test file with no imports is treated as a script by `import/unambiguous`. `export {}` and a bare `import "vitest"` are both rejected, so give the file a real import, as [bin.test.ts](../test/cli/bin.test.ts) does with the mocked `runCli`.
- `max-lines` is 310 because the split type imports add lines to [sync.ts](../src/sync.ts).

## 2026-12-06: AI provider fixes and the src/ai module split

`FallbackProvider` threw `undefined` when every provider returned an empty catalog without throwing. It now returns the partial result. Failures are tracked in a `{ error }` wrapper, because a thrown `undefined` cannot be detected by truthiness. `onFallback` also reports a provider that silently returns fewer translations than requested.

`onUsage` now runs after the HTTP call succeeds and before the reply is parsed. A billed reply that fails to parse is logged, with token counts from the envelope when it is valid and `undefined` otherwise. The cost log now counts requests the provider answered, not requests that produced translations.

`UsageReport.service` carries the configured name, such as `mistral` or `ollama`, and is shown in the cost log. `provider` stays the family, because the price table in [costs.ts](../packages/core/src/costs.ts) is keyed by it.

`src/ai` moved to [packages/providers](../packages/providers). [http.ts](../packages/providers/src/http.ts) holds `ProviderError` and `postJson`; [prompt.ts](../packages/providers/src/prompt.ts), [reply.ts](../packages/providers/src/reply.ts) and [resolve.ts](../packages/providers/src/resolve.ts) hold prompting, parsing and provider resolution. `BatchedProvider.complete` takes one request object instead of seven positional parameters.

**What to remember**

- `provider` is `openai` only for `api.openai.com`. Every other endpoint is `openai-compatible`, so Mistral and Ollama usage shows `service` for the name.
- A parse failure is a retryable `ProviderError`. Tests that expect one call need `maxRetries: 0`.
- `service` is added with a conditional spread, because the project uses `exactOptionalPropertyTypes`.

## 2026-12-06: Docs dist is committed and built by a pre-commit hook

The docs site output in `documentation/dist` is tracked. The root `.gitignore` has a bare `dist` rule that also matches that folder, so it needs the `!documentation/dist/` negation. The nested `.gitignore` no longer ignores `dist/`. The pre-commit hook in [.githooks/pre-commit](../.githooks/pre-commit) rebuilds and stages `dist/` only when a commit touches the docs. Build output takes about 5 seconds. The Deploy docs workflow uploads the committed `dist/` and does not rebuild it.

**What to remember**

- A commit made with `--no-verify` skips the hook, so `dist/` can fall out of date. Rebuild with `npm run build` in the docs folder before pushing.
- Git only runs the hook after `bun install` (the root `prepare` script sets `core.hooksPath`). A fresh clone needs that step once.

## 2026-12-06: Compatibility matrix and the Node 22 emitted-JS check

The build target in [tsdown.config.ts](../tsdown.config.ts) is `node22.18`, the declared engine floor, not `node26`. The two targets emit byte-identical `dist` output, so the change corrects the declaration without changing the build. [compatibility.yml](../.github/workflows/compatibility.yml) runs the unit suite on Node 22.18, 24 and 26, and checks the packed `dist` on Node 22.18. Five consumer rows cover the peer floors and the latest versions, each built by [compat-smoke.mjs](../scripts/compat-smoke.mjs).

**What to remember**

- Svelte and Astro floors pair with a specific Vite: `@sveltejs/vite-plugin-svelte` 4.0.0 needs Vite 5, 5.x needs Vite 6, 6.x needs Vite 6.3 or 7, and 7.x needs Vite 8. `@astrojs/compiler` 2.4.0 is the Astro 4.0.0 floor.
- An imported Svelte component that the entry never uses is tree-shaken, so its text is missing from `dist`. The smoke app mounts `Badge.svelte` for this reason.
- Translated `{placeholder}` text is interpolated at build time, so the smoke check looks for the longest placeholder-free fragment of each source, not the whole string.
- The smoke script has no top-level side effects, because `bun/no-side-effects-on-import` flags them. The workflow calls its exported `main` with `node --input-type=module -e`. Do not add the script to `ignorePatterns` in [bunfig.toml](../bunfig.toml) to get past the rule.
- The matrix does not run the Vite 4.x dev server, so the `this.info` failure in the 2026-12-07 entry below is not covered there. Vite 4.4 rows are TypeScript only, because Vite 4 cannot pair with the Svelte 5 plugin.
- `volta run` reports exit code 2 as 126. Check the exit code of the script directly when verifying usage errors.

## 2026-12-07: Peer dependency floors lowered

The peers are now `vite` `>=4.4.0`, `rolldown` `>=1.0.0-rc.4`, `svelte` `>=5.0.0` and `@astrojs/compiler` `>=2.4.0`. Each floor was found by packing the plugin and running the repo suite or the typescript example against the older version.

**What to remember**

- Vite 4.0 to 4.3 build, but the dev server fails on start with `this.info is not a function`. [plugin.ts](../src/plugin.ts) calls `this.info` inside `buildStart`. Rollup 3.30 provides `info` on the build context, but Vite 4.0 to 4.3 does not provide it on the dev-server plugin context. Vite 3 fails to build, because Rollup 2 has no `info`.
- Vite 7 was rejected earlier only because of the old `>=8.0.0` peer. With the new range, a plain `npm install` of Vite 7.3.8 and Vite 4.4.0 installs and builds the typescript example. npm 7 and later install `rolldown` as a peer automatically. Under `--legacy-peer-deps` npm does not, so add it to the project.
- rolldown rc.1 to rc.3 lack `parseSync` in `rolldown/utils`, which [ast.ts](../packages/compiler/src/ast.ts) imports. rc.4 has it. rc.4 and rc.5 do not export the `ESTree` type, so `tsc` fails at those versions. rc.6 exports it. The runtime floor is rc.4, and the repo's own typecheck needs rc.6.
- The typecheck of [plugin.ts](../src/plugin.ts) line 150 (the `transform` return type) fails on Vite 8.0.0 and 8.1.0, and passes from 8.2.0. Vite 7.3.8 also passes.
- Svelte 4 returns the legacy AST from `parse(code, { modern: true })`, so its files are not read. Svelte 5.0.0 returns the modern AST, and the full suite passes on it. The old `>=5.46.4` floor came from the example's `@sveltejs/vite-plugin-svelte` 7.0.0, not from the plugin.
- `@astrojs/compiler` 2.0.0 to 2.3.x report template errors without the file name, which fails two tests. 2.4.0 passes. 1.x does not export `@astrojs/compiler/sync`. The old `^4.0.0` range was too strict.
- On Vite 7, esbuild prints `Expected identifier but found end of file` before the plugin's own config error. The test in [config-file.test.ts](../test/config-file.test.ts) still passes. This is cosmetic.

## 2026-12-06: Node engine floor lowered to 22.18

`engines.node` is now `>=22.18.0`, down from 26. Verify each Node version with `volta run --node <version> bun run check`, which leaves the default Node alone.

**What to remember**

- On Node 22.12, `fs.glob` accepts only a function for `exclude`. The array form throws `The "options.exclude" property must be of type function`, and 47 tests failed. [sync.ts](../src/sync.ts) `collectFiles` filters the results with `path.matchesGlob`, the same rule as `isSourceCandidate`. A function `exclude` is not portable: on 22.12 it receives entry names, and on 26.7 it also receives directory paths.
- Node 22.12 prints `ExperimentalWarning: glob is an experimental feature` on every run. Node 26.7 did not show it in the runs checked.
- [tsdown.config.ts](../tsdown.config.ts) needs TypeScript support. On 22.12, tsdown fails with `Failed to import module "unrun"`, because `unrun` is an optional peer and is not installed. Node 22.18 runs TypeScript natively, so the build works without it.
- A failed `bun run build` keeps the old `dist`. Examples then fail with the glob error even after the source is fixed, so rebuild before testing examples.
- Running `examples/framework-typescript` rewrites its tracked `.i18n-works/registry.json`. Revert it after a verification run.

## 2026-12-05: Platform compatibility matrix

TanStack Start, React Router 7, Web Components and plain TypeScript were checked with a packed copy of the package. Each German build contains the translated text, and each runtime build moves the German text into its own `de-*` chunk, so the main bundle does not contain it. Vue was tried and dropped, because the plugin does not read `.vue` files.

**What to remember**

- React Router 7 keeps code in `app/`, but the default `include` only scans `src/**`. Without `include: ["app/**/*.{ts,tsx,js,jsx}"]` the registry is empty, and nothing is translated.
- Examples that hard-code `delivery: "build"` cannot run a runtime build. Use `process.env.I18N_DELIVERY ?? "build"`, as the Solid example does.
- The root [.gitignore](../.gitignore) ignores every `i18n-works.config.js` (line 154), so no example config is tracked. The `.i18n-works/` catalogues are tracked, but a fresh clone of an example has no config. Fix the ignore rule before the examples can be built from a clone.

## 2026-12-05: Costs view in browse

`c` in the language list opens a read-only view of the `costs` object: totals, a table per model and a table per month. The aggregation is the pure `summarizeCosts` in [browse-costs.ts](../packages/cli/src/browse-costs.ts). `browse()` loads the registry once through `readRegistryView`, which returns the inspector and the costs together.

**What to remember**

- Months are taken from `at.slice(0, 7)`, which is UTC because the stored timestamp is an ISO UTC string. Changing the timezone means parsing the date, not slicing it.
- `formatCost` returns `unknown` when every call is unpriced, and `$X (+N unpriced)` when only some are. Unpriced calls still count toward calls and tokens, so the totals stay honest.
- `reduceKey` gained a trailing `costs` parameter with a default of `NO_COSTS`. Tests that call it positionally still work. `renderScreen` takes ten positional arguments, so pass new data through the same object rather than adding more.
- The `costs` object has no pruning, unlike `entries`, so the view and the file grow without bound. A retention window would need a decision from the user.
- When you splice a test file, check `git diff` afterwards. A splice dropped an `it(` header and turned `writeFile(...)` arguments into `writeFile();`, and only the diff showed it.

## 2026-12-05: Key hints in the browser comparison

The comparison's bottom bar is one line, cut to the terminal width by `screenLine`. At 80 columns it already hides the end of the bar (`q quit`), so a hint added at the end is only visible from about 111 columns. Put a new hint earlier if it must show on narrow terminals, but that hides the hints before it. Wrapping the bar onto two lines would need `COMPARE_CHROME` to change as well.

## 2026-12-05: Start-up prune summary and `x` prune in browse

`browse` runs the prune evaluation in parallel with the inspector read and shows the result above the language list. `x` opens a confirmation view, `y` runs the prune and reloads the data, and any other key cancels. The shared logic is `planPrune` in [prune.ts](../packages/cli/src/prune.ts), which writes nothing. `prune()` applies the same plan, so the preview and the action always agree.

**What to remember**

- The notice line is cut to 80 columns by `renderScreen`. A trailing "Press x to prune." was clipped, so the hint lives in the footer instead. Keep new notice text short.
- With `exactOptionalPropertyTypes`, `notice?: PruneNotice` does not accept `undefined` from `browse()`. Declare it as `notice: PruneNotice | undefined` in the data type.
- A registry fixture must mark every ID still in use as `active`. Otherwise those IDs count as stale and the test expects the wrong summary.
- `planPrune` loads the config only when a registry exists. With no config, the prune notice is "unavailable", so the start-up screen still opens.
- Locale files listed by prune include the legacy `*.sources.json` sidecars, which `sync.ts` also deletes. Keep this behaviour so the two stay in step.

**What still needs deciding**

- `x` works in the language list only. It does not work in the comparison view, and the notice is not shown there either.

`vite-i18n` with no command, or with options only (for example `--source-locale de`), runs `browse`. `help`, `--help` and `-h` still print usage, and unknown named commands still fail. The default is decided in `runCli` in [run.ts](../packages/cli/src/run.ts), where an argument list that is empty or starts with `-` means the implicit command.

**What to remember**

- Without a terminal, a bare `vite-i18n` now exits 1 with "browse needs an interactive terminal" instead of printing usage. Scripts and CI must pass `help` or `browse --list`.
- A test that runs `browse` with no `--root` reads `process.cwd()`. Stub `process.cwd` to the temporary project root, or the test looks in the repository and finds no catalogue.

## 2026-12-05: `costs` option for logging translation usage

Added `costs: boolean` (default `false`). When `true`, each AI request that produced translations logs one line with the time, locale pair, message IDs, provider and model, input and output tokens, and estimated USD cost. The feature is in [costs.ts](../packages/core/src/costs.ts), with usage reported through the optional `onUsage` callback in [translate.ts](../packages/core/src/core/translate.ts).

**What to remember**

- A new option has to be added in four places: `optionsSchema` in [schemas.ts](../packages/core/src/schemas.ts), the `I18nWorksOptions` type in [options.ts](../packages/core/src/options.ts), the README options table, and the `llms.txt` options table. The schema rejects unknown keys, so a type-only addition fails validation at startup.
- The project uses `exactOptionalPropertyTypes`. Pass optional callbacks with a conditional spread (`...(onUsage === undefined ? {} : { onUsage })`) rather than assigning `undefined`.
- Lint flags a `let` that a closure sets. TypeScript narrows it to the initial literal, so a later `!reported` check looks always true. Use a mutable object such as `usage = { reported: false }` instead.
- With a literal price table, lint flags `?.` and `=== undefined` as unnecessary. Type the table as `Partial<Record<...>>` so missing models are allowed.
- Lint warnings in test files came from an `any`-typed spy. Create the spy inside each test.
- `bun fmt` widens a whole markdown table when one new cell is longer than the others. Keep new rows short, or the diff covers the entire table.

**What still needs attention**

- Prices in the built-in table come from the Anthropic and OpenAI pricing pages as checked on this date. Check them again before relying on the figures. Gemini has no price, so its cost is reported as unknown.
- A billed request that fails to parse is logged with `onUsage` before the parse error is thrown. Retries are logged separately, once per answered request.
- Gemini's `candidatesTokenCount` may exclude thinking tokens. This has not been verified.
- `test/engine.test.ts` "returns ambiguous sources and pruned orphans from the registry reconciliation" failed once in a parallel coverage run and passed on every later run. Its `orphanRetentionMinutes: 0` pruning depends on timing. The root cause is unknown, and the test was not changed. Fake timers would make it deterministic if it fails again.

## 2026-12-06: Stats folded into `browse --list`

The `stats` subcommand is gone. Its figures are now in the language list: when a registry exists, the list shows the registry totals, the components, and each translated language's coverage with its missing, outdated and orphaned counts. `browse --list --json` prints the full `StatsReport`, which replaces `stats --json`. The text formatter `formatStatsReport` and the `--verbose` flag were removed. The programmatic `stats()` export stays. The stats are formatted in [browse-model.ts](../packages/cli/src/browse-model.ts), and [run.ts](../packages/cli/src/run.ts) prints them for `--list`.

**What to remember**

- `browse` runs `stats()` on start beside the prune check, so `readBrowserData` and `browse()` both load the report. The list then shows the registry rows above the languages, and `LANGUAGE_CHROME` counts those rows.
- The per-language progress uses the registry denominator (active entries) when a report exists, and the distinct message IDs otherwise. Without this switch a new locale showed `0/0` next to `0.0%`.
- `formatLanguageList` drops empty header lines, so a registry without components has no double blank line.
- `--json` is only valid with `--list`. Without `--list` it is ignored, so pass both to get JSON.
- A registry can be missing while the catalogue exists. Then `stats` reports `registryFound: false`, and `--list --json` prints the "nothing to report" message rather than JSON.

## 2026-12-05: On-demand translate from the language list

`translate()` in [translate.ts](../packages/cli/src/translate.ts) translates every missing or stale message in every locale, through the same `Syncer.runSync` path a build uses. The browser runs it when `t` is pressed in the language list. It returns the locales whose catalogue text changed and the warnings the build would log. Nothing is printed, so it does not disturb the terminal view.

**What to remember**

- `runSync`'s return value compares against in-memory state. A fresh `Syncer` has none, so every locale looks changed. `translate()` therefore compares the catalogue files on disk before and after. Use the same approach anywhere a new `Syncer` is created for a one-off run.
- The warning reporter collects `warn` and `error` and drops `info`. A failed batch is a warning, from `PartialTranslationError` or a catch in [translate.ts](../packages/core/src/core/translate.ts). A failed locale throws after the other locales are written.
- A corrupt catalogue is moved aside by `readJsonFile` in [files.ts](../packages/core/src/io/files.ts) with `pluginMessage`, which logs to the console. It is not a `Reporter` warning, so it does not appear in `warnings`.
- `browse` ignores every key while a translation runs, including `q` and Ctrl+C. The run cannot be cancelled.
- Info-level messages are dropped, so the status can say "up to date" while messages remain untranslated when no provider is configured.

**What still needs attention**

- Add cancellation if long runs become a problem. Right now the only way out is to wait or kill the process.

## 2026-12-05: Storing AI call costs in the registry

Each AI call's cost used to be logged only. `registry.json` now has a `costs` object next to `entries`, keyed by a `call_` ID. A record holds the same fields the console line prints: time, locale pair, provider, model, message IDs, tokens and the estimated USD `cost`, taken from `estimateCost` in [costs.ts](../packages/core/src/costs.ts). No migration is needed, because the old cost logic was never used.

**What to remember**

- Recording is gated by the `costs` option. Without it, `costs` stays `{}` and `registry.json` changes only as before. This was a deliberate choice, so the file does not grow for users who did not ask for cost data.
- `translateLocale` in [translate.ts](../packages/core/src/core/translate.ts) collects the `UsageReport`s into `calls`. `buildCatalogs` in [engine.ts](../packages/core/src/core/engine.ts) turns them into records with `recordCost` in [registry.ts](../packages/core/src/identity/registry.ts). Calls from a locale that fails outright are not recorded, because the provider reported no usage for them.
- Calls from providers that do not report token counts are logged but not stored. `translateLocale` does not know the provider or model at that point, so it cannot build a record. The built-in providers all report counts, including Gemini, so this applies only to custom providers.
- `costs` grows without bound. Nothing prunes it, unlike `orphanRetentionMinutes` for `entries`. Add a retention rule before this is enabled on large projects.
- Test edits can leave duplicate or missing lines. After editing several fixtures or describe blocks, re-grep the file and check that each `describe` header is still present. A missing header caused a parse error during this change.

## 2026-12-05: Svelte and Astro support through framework compilers

Source parsing used to be hardcoded to TSX, so `.svelte` and `.astro` files failed. [parse.ts](../packages/compiler/src/parse.ts) now dispatches on the extension. `.svelte` uses the Svelte modern AST and `.astro` uses `@astrojs/compiler`. Both are optional peer dependencies, loaded by [peer.ts](../packages/compiler/src/peer.ts), which throws a clear install hint when one is missing. Everything else still goes through Oxc.

**What to remember**

- Astro offsets are UTF-8 byte offsets, not string indexes. [the Astro adapter](../packages/framework-astro/src/index.ts) maps them with `byteIndexMap`, with an identity fast path for ASCII-only source. Multibyte text such as `é` or emoji gives wrong spans if the offsets are used as-is.
- An Astro expression that holds only a comment, such as `{/* c */}`, parses as a text child. Wrap the expression in `[...]` instead of parentheses, because parentheses fail on empty content.
- Astro's text node `end` is unreliable. Compute it as `start + value.length`.
- Svelte imports go after the instance script's opening tag, and Astro imports go inside the frontmatter. [transform.ts](../packages/compiler/src/transform.ts) `importSlot` picks the offset per format. - Extraction returns early unless the file contains `virtual:i18n-works`, so an SFC without the import is never parsed. Import injection only runs when a `t` import already exists.
- The test edits again lost an anchor line when `edit` replaced a `describe` header with `new_str` that did not repeat it. Always include the anchor in `new_str` and re-grep the header afterwards.
- Astro rejects a void tag inside a `{...}` expression, for example `<br>`. Write `<br />` or move the element out. This is a known limitation in the docs.

## 2026-12-07: Astro needs the transform to run before Astro's own compiler

Astro compiles `.astro` files in its own `enforce: "pre"` transform. Our plugin used the default order, so it saw compiled JavaScript instead of the template. The output was untranslated (`<h1>Save</h1>`) and the build warned that the file "changed while it was being indexed". The transform hook in [plugin.ts](../src/plugin.ts) now sets `order: "pre"`.

**What to remember**

- Keep `order: "pre"` on the transform hook. Without it, Astro projects build without errors but show untranslated text.
- Astro 7 depends on `@astrojs/compiler-rs`, not `@astrojs/compiler`. Users must install `@astrojs/compiler` themselves, which the installation docs now say.
- Solid: `vite-plugin-solid@2.11.17` declares `solid-js ^1.7.2`, but `babel-preset-solid@1.9.19` needs `solid-js` 1.9.16. The minimal matrix row pins 1.9.16. Solid 2.x is untested.
- Svelte's real floor is 5.46.4, because `@sveltejs/vite-plugin-svelte@7.0.0` peers `svelte ^5.46.4`. The package peer range is `>=5.46.4` to match.
- Lint covers `examples/`. Examples cannot run top-level side effects (`bun/no-side-effects-on-import`, `bun/no-env-at-module-scope`), so they export `start()` and read env inside `defineConfig`. `examples/**` is in the lint `ignorePatterns` in [bunfig.toml](../bunfig.toml), because `import/no-unresolved` cannot resolve `virtual:i18n-works`.

## 2026-12-05: Install snippets in the docs must be built from scratch

The framework tabs in [installation.mdx](../documentation/src/content/docs/getting-started/installation.mdx) were checked by building each snippet in a fresh project. Two things broke that the matrix did not catch.

**What to remember**

- A plain `npm install solid-js` now resolves to `solid-js` 2.0.4, which fails with `ERESOLVE` against `vite-plugin-solid` 2.11.17 (peer `^1.7.2`). The Solid tab pins `solid-js@^1.9.16`.
- Vite cannot load a `vite.config.ts` from a project without `"type": "module"`. The config is bundled as CJS, and `i18n-works` is ESM-only, so the load fails with "This package is ESM only but it was tried to load by `require`". Starter templates set it, but a bare `npm init` does not.

## 2026-12-06: Splitting browse-model into focused browse modules

The browse screen lived in one 748-line file. It is now split by job. `browse-model.ts` keeps its public exports by re-export, so the importers and tests did not change.

**What to remember**

- Layout: [browse-layout.ts](../src/cli/browse-layout.ts) has segments, clipping, list rows, hints and the shared width constants. [browse-data.ts](../src/cli/browse-data.ts) has `Language`, comparison rows and message totals. [browse-reduce.ts](../src/cli/browse-reduce.ts) has `BrowseState`, `BrowseKey` and the keypress reducers. [browse-compare.ts](../src/cli/browse-compare.ts) renders the comparison view and details pane. Cost rendering is in [browse-costs.ts](../packages/cli/src/browse-costs.ts).
- Import direction: data and layout are the base. Reduce imports costs, data and layout. Compare imports reduce for types only. Model imports everything. Nothing imports back up, so there are no cycles.
- `renderCosts` takes the row number, not `CostsState`. Taking the state would create a cycle between costs and reduce.
- `browse-model.ts` still exports every name it exported before, including `renderScreen`, `reduceKey`, `formatLanguageList` and `comparisonRows`. Keep new browse code in the matching module and re-export from `browse-model.ts` only when an importer needs it.

## 2026-12-06: Generic loaders flagged by no-unnecessary-type-parameters

`@typescript-eslint/no-unnecessary-type-parameters` is enabled in [bunfig.toml](../bunfig.toml). It rejects a type parameter that appears only once in the signature, and `loadPeer<T>` did, because `T` was only the return type. [peer.ts](../packages/compiler/src/peer.ts) now returns `unknown`, and the callers in the [Svelte adapter](../packages/framework-svelte/src/index.ts) and the [Astro adapter](../packages/framework-astro/src/index.ts) cast the result to the compiler type.

**What to remember**

- A generic that only sets the return type is flagged. Return `unknown` and cast at the call site, or give the parameter a real use in the signature.

## 2026-12-06: Preact floor is 10.5.2, and Qwik does not work client-only

Preact and Qwik were added as examples. The Preact floor was found by building each candidate version. Qwik was dropped because its switcher never worked without server rendering.

**What to remember**

- `preact` 10.5.0 and 10.5.1 export `./jsx-runtime` as `jsx-runtime.mjs`, but the package ships `jsxRuntime.mjs`, so `preact/jsx-runtime` does not resolve. When you pick a floor for a package, check its export targets against the tarball contents, not only the install and build.
- Preact re-renders only the component that holds the state. A subscription in a child switcher leaves the translated text stale. Subscribe in the root component that renders the whole page, as in [runtime.tsx](../examples/framework-preact/src/runtime.tsx).
- `useState` and `useEffect` work on Preact 10.5.2. `useSyncExternalStore` needs Preact 10.11 or later, so the runtime pattern avoids it.
- `@preact/preset-vite` 2.5.0 is the lowest preset whose peer range includes Vite 4. Preset 2.0.0 peers only Vite 2.
- Qwik's client `render()` pushes `on*$` props into the element context and does not write `on:click` or `on:change` attributes. Only the SSR pause step writes them, and qwikloader needs them. In client-only mode, handlers never fire and the text never changes, even when the render target is `document.body`. Qwik needs server rendering before it can support a runtime switcher.

## 2026-12-06: Lit needs legacy decorators under TypeScript 7, and AnalogJS drops the transform

Lit was added as an example. Its `@property` field decorators are the legacy form, so TypeScript 7 rejects them with TS1240 and TS1270 under standard decorator rules. [tsconfig.json](../examples/framework-lit/tsconfig.json) sets `experimentalDecorators` to `true` and `useDefineForClassFields` to `false`, as Lit's own docs advise.

AnalogJS was dropped. Its Angular compiler creates the program from disk in `buildStart` and emits from that program, so the rewrite from our `transform` hook never reaches the output. Setting `ngp` or the compilation-api mode did not change this. It needs a change in AnalogJS, not in this plugin.

**What to remember**

- Lit's `@property` field decorators need `experimentalDecorators: true` and `useDefineForClassFields: false` under TypeScript 7. Without them the build fails before any i18n-works code runs.
- A plugin that rewrites code in `transform` only works if the framework's compiler emits from the code it received. Frameworks that build their own program from disk, such as AnalogJS (`readFile` override and `buildStart` in `ngtsc-compile-plugin.js`), discard the rewrite. Check this with a build that greps for the translated text before adding a framework.

## 2026-12-06: Lint rules for test size, conditionals and string replacement

Three rules were enabled in [bunfig.toml](../bunfig.toml): `max-lines` at 300 (counting blank lines and comments), `vitest/no-conditional-in-test`, and `unicorn/prefer-string-replace-all`. The fixes are below.

**What to remember**

- Oversized test files are split by `describe` block, the same way as browse-model. Shared fixtures go in a `*.helpers.ts` module next to them. Vitest's default include only picks up `*.test.ts`, so the helper is not run as a test.
- `vitest/no-conditional-in-test` flags `if`, ternaries, `&&`, `||` and `??` inside test callbacks. Replace them with a lookup keyed by the input, separate mocks per case, or `toContainEqual(expect.stringContaining(...))`. A guard can move into a module-level helper, because the rule only checks test bodies.
- `expect.stringMatching` returns `any`. Inside an object literal passed to `toMatchObject`, lint reports `no-unsafe-assignment`. Use `toHaveProperty(key, expect.stringMatching(...))`, where the value parameter is `unknown`.
- `replace(/…/g, …)` becomes `replaceAll(/…/g, …)`. The regex must keep its `g` flag, so the behaviour is the same.

## 2026-12-06: Sorting with toSorted needs the ES2023 lib, and helpers hoist out of test scopes

`unicorn/no-array-sort` flags `.sort()` on arrays that are used afterwards, including after a spread copy. The fix is `.toSorted()`, which needs the `ES2023` lib because the target stays at ES2022. [tsconfig.json](../tsconfig.json) adds `"lib": ["ES2023", "DOM", "DOM.Iterable"]`. `engines.node` is `>=22.18.0`, which has `toSorted` at runtime.

`unicorn/consistent-function-scoping` flags an inner function that captures nothing from its enclosing function. Module-level bindings are not captures, so the helper moves to module scope. Hoisting one helper can leave another in the same scope with no captures, as with `configure` and `i18nWorks` in [resilience-locale-config.test.ts](../test/resilience-locale-config.test.ts). Move them together.

**What to remember**

- Use `.toSorted()` rather than `[...x].sort()`. The `lib` entry is required for the types to resolve.
- Test helpers that only use module imports or other module-level helpers belong above the `describe`. A helper that reads a `describe`-level `const` (such as `size`) needs that constant moved up as well.
- After hoisting, check for a leftover duplicate inside the `describe`. TypeScript does not report it, because the inner binding shadows the outer one.

## 2026-12-06: Vitest matcher rules need `--fix-suggestions`, and the formatter runs after

`vitest/prefer-strict-equal`, `vitest/prefer-to-be-truthy` and `vitest/prefer-to-be-falsy` only offer suggestions, so `bun lint --fix` leaves them alone. Run `bun lint --fix-suggestions` to rewrite them. Rewritten lines can break the formatter's layout, so run `bun fmt` next. Re-run `bun lint` afterwards, because the rewrite can push a file past `max-lines` (300).

`import/no-relative-parent-imports` flags every `../` import. Most of the violations are in `test/`, which imports `../src/` by design, so restructuring `src/` alone does not clear them. The rule is disabled in [bunfig.toml](../bunfig.toml).

**What to remember**

- Run `bun lint --fix-suggestions` followed by `bun fmt` when enabling a `vitest/prefer-*` rule.
- Check `max-lines` after a formatter pass. A split-line assertion adds lines, and splitting one `toStrictEqual` object into two assertions keeps the same checks.

## 2026-12-06: `.at()` is typed `T | undefined`, and `max-classes-per-file` moves a class out

`unicorn/prefer-at` rewrites `arr[arr.length - 1]` to `arr.at(-1)`, and the result is typed `T | undefined`. Reading `.end` straight off it fails typecheck, so narrow it first. Bind the result, return early when it is `undefined`, then read the other element by index, as in the [Astro adapter](../packages/framework-astro/src/index.ts).

`@typescript-eslint/strict-void-return` rejects an arrow such as `(m) => list.push(m)` when the target type returns `void`. Use a block body, as in [translate.ts](../packages/cli/src/translate.ts).

`max-classes-per-file` allows one class per file. [stamp-cache.ts](../packages/core/src/io/stamp-cache.ts) holds `StampCache`, and [state.ts](../packages/core/src/io/state.ts) keeps `IndexState`.

**What to remember**

- Run `bun run typecheck` after any `--fix` run. An autofix can compile to a type error that lint does not report.
- Keep one class per file under `src/`. Move a helper class into its own module instead of disabling the rule.

## 2026-12-06: Strict lint rules change behaviour, not just style

`--fix-suggestions` rewrote `keys.get(a)!` to `keys.get(a)?.`. That compiles to a type error and also changes behaviour, because `?.` silently skips a missing key where `!` assumed one. [registry.ts](../packages/core/src/identity/registry.ts) `sortByKey` now pairs each item with its key, sorts the pairs, and writes them back by index. Re-run the tests after any `--fix-suggestions` run.

`as T` turned into `!` under `--fix`, which then trips `no-non-null-assertion`. Narrow with a guard instead.

`Map` iterators return `.next().value` typed `T | undefined`. Narrow on `done !== true`, as in [format.ts](../packages/runtime/src/format.ts). `strict-boolean-expressions` rejects a bare `!done`, because `done` is a nullable boolean.

`vitest/no-conditional-in-test` forbids `??`, `?.` and `if` inside test bodies. Build a lookup with `Object.fromEntries` and index it, as in [engine.test.ts](../packages/core/test/engine.test.ts). Under `noPropertyAccessFromIndexSignature`, index with `ids["Save"]`, not `ids.Save`.

`explicit-function-return-type` makes signatures longer, and `max-lines` (300) counts them. Give the shape a named interface, such as `ExtractionBatch` in [state.ts](../packages/core/src/io/state.ts), so the signature fits on one line.

`n/no-process-env` is off globally, because the build and release scripts read configuration from the environment. The release helper is now [release.ts](../.github/scripts/release.ts). Node 26 runs it directly through type stripping, so use only erasable TypeScript syntax there (no `enum` and no parameter properties).

**What to remember**

- Run `bun run typecheck` and the tests after any `--fix-suggestions` run. Check each `?.` rewrite for a missing key that `!` used to report.
- Under type stripping, avoid `enum`, namespaces and parameter properties in `.github/scripts/*.ts`.

## 2026-12-06: Translation validation rejects by reason, and heuristics are opt-in

Placeholder, ICU and empty checks always run and reject. `argumentProblems` in [icu.ts](../packages/core/src/icu.ts) names each dropped or unexpected `{name}`, and the build report shows those reasons. The source-leakage and length checks sit behind `validation` in [review.ts](../packages/core/src/core/review.ts), because an unchanged brand name or a short label can be correct. Duplicate outputs are only flagged, since two sources can share one correct translation.

A rejected message is requested again on every build until the output changes. Each new rejection therefore costs an AI call per build, so keep the heuristics narrow. A source with no values argument skips extraction's ICU check, so `argumentProblems` falls back to plain `{name}` tokens when the source is not valid ICU.

Lint splits the work. `max-lines` (310) stopped new cases going into [translate.test.ts](../packages/core/test/translate.test.ts), so the review cases live in [review.test.ts](../packages/core/test/core/review.test.ts). `--fix` also sorts object keys in fixtures, so an expected string may need its order updated.

**What to remember**

- Add a heuristic check behind `validation` unless it is always safe. Reject only when a wrong translation is more likely than a correct one.
- Keep translate-level tests under the 310-line `max-lines` limit. Put checks for a new module in its mirror test file, such as `test/core/review.test.ts`.

## 2026-12-08: Splitting the compiler into core and adapter packages

The engine moved to `@i18n-works/core`, and the Svelte and Astro adapters moved to `@i18n-works/svelte` and `@i18n-works/astro`. All four packages release in lock-step. Internal dependencies are pinned exactly, so `bun install --lockfile-only` must run after every version bump, or `bun install --frozen-lockfile` fails in CI.

`@i18n-works/runtime` ships to browsers, and `unwrapDefault`, `resolveLocale` and `createLocaleLoader` are embedded through `.toString()`. They must stay self-contained, with no imports or closures over module state.

Each adapter passes its own `createRequire` to `loadPeer`, so optional peers such as `svelte` and `@astrojs/compiler` resolve from the adapter package, not from core.

`import/extensions` rejects `./x.ts` imports, and Node 26 needs the extension to resolve a sibling file. Put each `.github/scripts` helper in its own standalone script instead of importing one from another, as [release-package.ts](../.github/scripts/release-package.ts) does.

`perfectionist/sort-switch-case` requires alphabetical case order, and `capitalized-comments` rejects a wrapped comment line that starts lowercase.

`parseArgs` with `multiple: true` takes one value per flag. A shell glob expands into separate arguments, so the compatibility smoke script takes tarballs as positionals, as in [compat-smoke.mjs](../scripts/compat-smoke.mjs).

**What to remember**

- Bump all four manifests with `node .github/scripts/release.ts set-version <version>`, then run `bun install --lockfile-only`.
- Keep `@i18n-works/runtime` free of imports, because `toString()` drops closures.
- Per-directory branch coverage can sit below 95% while aggregate source coverage passes. The gate is on the aggregate, so check the aggregate line.

## 2026-12-09: Extracting the bundler-neutral plugin with unplugin

The plugin moved to `@i18n-works/unplugin`, built on [unplugin](https://github.com/unjs/unplugin). `@i18n-works/bundler-vite` and `@i18n-works/bundler-esbuild` are thin wrappers that pass their config loader to the shared factory. The root `i18n-works` package re-exports the Vite plugin, so existing `import i18nWorks from "i18n-works"` code is unchanged.

unplugin's Vite adapter spreads `unplugin.vite` over the plugin. A `vite:` override therefore replaces the shared hook of the same name, so Vite-only behaviour belongs in `viteOverrides` in [plugin.ts](../packages/unplugin/src/plugin.ts), not in a second copy of the hook.

The esbuild `buildStart` context has no `error`, `warn` or `info`. The shared reporter in [session.ts](../packages/unplugin/src/session.ts) therefore uses console output for those, and throws for errors. Do not call the Rollup context methods from shared hooks.

`createUnplugin<undefined, false>` makes `.vite()` return one `Plugin`. Without the second generic it returns `Plugin | Plugin[]`, which does not satisfy the Vite plugin array type.

Vite reads `build.sourcemap` in `configResolved`, so test fixtures for that hook need a `build` object. Fix the fixture, not the production code.

Tests must import from the package name, for example `@i18n-works/unplugin`. `eslint --fix` rewrites relative imports into `@i18n-works/<pkg>/src/...`, which does not resolve. Export any symbol a test needs from the package `src/index.ts`.

knip reports a test import of a workspace package as unlisted unless the root `package.json` lists it, so add it as a root devDependency.

**What to remember**

- Put bundler-specific behaviour in the wrapper package or in `viteOverrides`. Keep the shared hooks free of Vite or esbuild types.
- esbuild loads `i18n-works.config.js` once per plugin instance, on the first `buildStart`. Watch rebuilds reuse the cached result, and esbuild has no HMR.
- Add new workspace packages to `MANIFESTS` in [release.ts](../.github/scripts/release.ts), and to the dry-run pack and publish lists in [release.yml](../.github/workflows/release.yml).

## 2026-12-09: Extracting runtime, compiler and provider packages

The runtime, compiler and AI providers were moved out of `@i18n-works/core`. The runtime remains browser-oriented and must stay free of Node modules; the compiler depends on core for shared types and ICU helpers; providers depend on core schemas, types and errors.

`@i18n-works/core` keeps compatibility for its existing top-level exports and `./runtime`, while framework adapters and bundler-neutral code import compiler, provider and runtime packages directly.

## 2026-12-09: Adding the Rollup plugin

`@i18n-works/bundler-rollup` is another thin wrapper over `@i18n-works/unplugin`. It shares the config loader code with esbuild through `importBundledModule` in [options-file.ts](../packages/unplugin/src/options-file.ts), so the temporary-file import is written once.

unplugin's Rollup adapter spreads `unplugin.rollup` over the plugin, the same as the Vite one. A `rollup:` key therefore replaces the shared `load` hook. `rollupOverrides` in [plugin.ts](../packages/unplugin/src/plugin.ts) must call `loadRuntime` itself and fall back to `loadCatalogue` for catalogue files, or the runtime module is lost.

Rollup cannot parse JSON without `@rollup/plugin-json`. The runtime loads catalogues with dynamic `import()`, so `loadCatalogue` in [session.ts](../packages/unplugin/src/session.ts) serves each catalogue file as `export default <json>`. esbuild and Vite read JSON natively, so they do not need this.

Rollup has no working-directory option. The config and the `src/` scan use `process.cwd()`, as the Rollup CLI does. Tests in [rollup-plugin.test.ts](../test/rollup-plugin.test.ts) spy on `process.cwd`.

Rollup leaves the bare `i18n-works/runtime` import external. The docs therefore require `@rollup/plugin-node-resolve` in the build.

ESLint flags `vi.fn()` without type parameters, and flags a `vi.fn()` passed where a `void` callback is expected. Type the mock as `vi.fn<(...) => void>()`. `max-lines-per-function` counts the whole `describe` callback, so move setup into a helper when a suite grows past 50 lines.

**What to remember**

- Rollup has no working-directory option, so run Rollup builds from the project root. The plugin reads the config from `process.cwd()`.
- Any `rollup:` override in `unplugin` must also keep the shared hooks it replaces, such as `load`.

## 2026-12-09: Adding the webpack and rspack plugins

`@i18n-works/bundler-webpack` and `@i18n-works/bundler-rspack` are thin wrappers over `@i18n-works/unplugin`. webpack uses `webpackOverrides` in [plugin.ts](../packages/unplugin/src/plugin.ts). rspack uses `compilerOverride` there, because it does not need the webpack-only hooks below.

Webpack treats `virtual:` as a URI scheme, so unplugin's `resolve` hook never runs for `virtual:i18n-works`. The `beforeResolve` tap renames the request to the resolvable runtime id first. The rspack tests import `virtual:i18n-works` with no rename and pass, so rspack resolves it through the normal hook.

unplugin's `load` hook makes webpack treat JSON as `javascript/auto`, which breaks catalogue imports. `loadInclude` limits that rule to the runtime module.

Webpack's `buildStart` runs in parallel with module transforms, because unplugin attaches it to `make`. An entry can therefore be transformed before `commit()` fills `fileMessages`, and webpack never runs the transform again. `transformHook` now awaits the indexing promise before transforming. The regression test in [webpack-plugin.test.ts](../test/webpack-plugin.test.ts) uses slow options to reproduce the race. Vite, Rollup and esbuild await `buildStart`, so only the make-based bundlers were affected.

Webpack 5.113 turns on `experiments.typescript` by default. In this monorepo it resolves `dist/*.js` to the sibling `src/*.ts`, so the webpack example sets it to `false`. Published tarballs ship only `dist/`.

Rollup's iife output fails on the example's top-level await and code splitting, so it uses `format: "es"` with `inlineDynamicImports`. esbuild's iife output rejects `import.meta`, so it uses `format: "esm"`. Both examples load through a module script tag, so they must be served over HTTP.

The examples use `delivery: "runtime"`. With the default `build` delivery, each `build:de` script overwrote the default bundle, so the page never showed both locales.

`loadNativeConfig` loads `i18n-works.config.js` with Node's `import()` and does not bundle it. Webpack and rspack therefore cannot load TypeScript or extensionless config imports. The package READMEs state this.

Tests that check a plugin's shape should use `toHaveProperty("apply")`. `toMatchObject({ apply: expect.any(Function) })` trips `no-unsafe-assignment`. `beforeResolve` data is typed `void | false | { request? }`, so guard it with `typeof data === "object"`.

**What to remember**

- A `virtual:` module in webpack reaches the resolver through `beforeResolve`, not the unplugin `resolve` hook. Keep the rename in `webpackOverrides`.
- Any new shared hook that loads modules must wait for `buildStart`'s indexing promise. webpack and rspack run `make` taps in parallel, and a transform that runs early returns null and is not retried.
- Rebuild `packages/unplugin` (`bun run build`) after changing its source. The examples use `packages/unplugin/dist`, while tests use the source.

## 2026-12-08: Reloading the options file on each rebuild

This supersedes the 2026-12-09 note that esbuild loads the config once per plugin instance. `buildStart` used to cache the first `applyConfig` promise, so a watch rebuild kept the first config, and a bad config stayed broken until restart. `optionsReloader` in [plugin.ts](../packages/unplugin/src/plugin.ts) now hashes `i18n-works.config.js` on each start and reapplies it only when the hash changes. A failed load is not cached, so fixing the file recovers the build.

`loadNativeConfig` adds a unique query to the module URL. Node caches ES modules by URL, so without it webpack and rspack read the first version of the file on every rebuild.

esbuild, Rollup and the other bundlers only see a config edit when a rebuild runs. esbuild does not watch the config file, so an edit alone does not start a rebuild, and the change is picked up on the next rebuild that a source edit triggers.

Tests: the Rollup rebuild test in [rollup-plugin.test.ts](../test/rollup-plugin.test.ts) and the `loadNativeConfig` test in [options-file.test.ts](../test/options-file.test.ts) both fail on the old code and pass now.

## 2026-12-09: Watch files differ per bundler, and the config must be one of them

unplugin 3.7.0 adapters disagree on `addWatchFile`. esbuild throws when it is called in `buildStart`, so esbuild adds watch files per module in `transform`. Rollup and Vite accept it in `buildStart`. webpack and rspack take `compilation.fileDependencies`, which the plugin fills in an `afterCompile` tap. `watchedFiles(session)` in [plugin.ts](../packages/unplugin/src/plugin.ts) returns the catalogues and `i18n-works.config.js`, and every bundler path uses it.

Before this change, editing `.i18n-works/locales/de.json` did not rebuild Rollup, and a config edit only took effect on the next source change. The fix is covered by the real-build watch tests in [rollup-plugin.test.ts](../test/rollup-plugin.test.ts), [webpack-plugin.test.ts](../test/webpack-plugin.test.ts) and [rspack-plugin.test.ts](../test/rspack-plugin.test.ts). Config registration alone is unit-tested in [plugin-build.test.ts](../test/plugin-build.test.ts).

A hand edit to a catalogue is a translation override. `sync.ts` passes the file on disk as `previous`, so the next build keeps the edited text while the source is unchanged. The `dev-server.ts` `hotUpdate` path skips the plugin's own writes, so the output does not loop.

**What to remember**

- Register a watch file where the adapter accepts it, and test each path. A test that mocks `addWatchFile` cannot show that a real watch run rebuilds.
- A hand edit is a translation override, not a source change. Document it as such.

## 2026-12-09: The Vite hot-update listener must not reach production builds

`createRuntimeModule` always emitted `if (import.meta.hot) { ... }`. webpack and rspack strip it because `import.meta.hot` is undefined in their production output, but esbuild and Rollup kept the dead code. `createRuntimeModule` now takes `hotUpdates`, and [session.ts](../packages/unplugin/src/session.ts) passes `session.syncer.isServing()`. Built output for esbuild and Rollup no longer contains `import.meta.hot`.

`isServing()` reads `this.config.command`, and `config` is set only by `attach`. `attach` runs from `configResolved` or `buildStart`. Vite calls `configResolved` before `load`, so the runtime is safe there. A test that calls `load` directly must call `configResolved` first, as the runtime test in [index-plugin.test.ts](../test/index-plugin.test.ts) now does. `transform.ts` already depends on the same order.

## 2026-12-09: webpack needs 5.61 and fails on earlier releases with a misleading error

webpack before 5.61 hashes modules with MD4. Node 17 and later use OpenSSL 3, which rejects MD4 with `error:0308010C:digital envelope routines::unsupported`. `output.hashFunction` does not avoid it. The unplugin loader hides the cause, because it calls `callback` in both `try` and `catch`, and the user sees `callback(): The callback was already called`. That loader bug is not fixed yet, so the message stays misleading until it is. The `@i18n-works/bundler-webpack` peer is now `>=5.61.0`, and [the webpack README](../packages/bundler-webpack/README.md) documents it.

## 2026-12-09: Floor installs of the tarballs need Vite pinned and a repacked lockfile

Vite 8 lists esbuild as an optional peer, so an npm install of the floor rows fails with ERESOLVE unless `vite` is pinned. Vite 4.4 bundles its own esbuild. `@i18n-works/*` overrides conflict with direct dependencies at the same file path, so [compat-smoke.mjs](../scripts/compat-smoke.mjs) builds the overrides from the tarball names. After repacking a tarball, delete `node_modules` and the lockfile first, or npm keeps the old copy.

**What to remember**

- Check a runtime fix in the built output (`dist/`) and in a real consumer, not only in unit tests. The consumer smoke found the listener problem and the webpack floor.

## 2026-12-09: The release bump must pin devDependencies too

`set-version` in [release.ts](../.github/scripts/release.ts) pins `@i18n-works/*` entries under `dependencies` only. The root `devDependencies` kept `0.1.44`, so `bun install --lockfile-only` in the `prepare` job of [release.yml](../.github/workflows/release.yml) could not match the workspace packages at the new version and asked the registry for `@i18n-works/bundler-*@0.1.44`, which returned 404. The script now pins both fields.

**What to remember**

- Any `@i18n-works/*` pin must move with the version bump, in `dependencies` and `devDependencies`. Run `bun install --lockfile-only` against a copy of the repo after changing the release script, because CI runs it without `node_modules`.

## 2026-12-09: The Bun bundler package needs neverBundle for "bun" and example overrides

`@types/bun` only triple-slash references `bun-types`, so rolldown cannot resolve `BunPlugin` from `"bun"` when it bundles the `.d.ts`, and the build fails with `MISSING_EXPORT`. [tsdown.config.ts](../packages/bundler-bun/tsdown.config.ts) sets `deps: { neverBundle: ["bun"] }`. The older `external` option is deprecated in tsdown 0.23.9 and fails under `failOnWarn`.

The [bundler-bun example](../examples/bundler-bun/package.json) depends on `i18n-works` as `file:../..`, so Bun installs the root devDependencies too. Those include the unpublished 0.1.45 bundler packages, and the install fails with "No version matching". The example pins every `@i18n-works/bundler-*` package, plus `core`, `unplugin` and the framework packages, to `file:` paths in `overrides`, the same way the Vite example does.

**What to remember**

- Check a new bundler package's `.d.ts` output after the build, because a type package that only re-exports through a triple-slash reference breaks the bundled declarations.
- An example that depends on the root through `file:../..` inherits the root devDependencies. Pin the workspace packages in `overrides`.

## 2026-12-09: Vue attributes need their own quoting, so the adapter needed a hook

`transformSource` replaces each `t()` call with a double-quoted JavaScript string. That is safe inside a Svelte or Astro `{...}` expression, but a Vue quoted attribute such as `:title="t('Save the current document')"` turns into `:title=""Save the current document""` and the build fails with `Attribute name cannot contain U+0022`. The fix is an optional `SourceAdapter.fitExpression` hook in [adapter.ts](../packages/compiler/src/adapter.ts). The Vue adapter uses it to escape `&` and the enclosing quote only when the offset is inside a quoted attribute, and adapters without the hook keep the old output.

**What to remember**

- The example imports `i18n-works` from the root `dist/`. After you change `packages/*/src`, run `bun run build` at the root before rebuilding an example. A stale `dist/` gives empty catalogues (`messages = {}`) with no error.
- Vue parses the raw attribute text. An entity inside a `t()` string is kept literally (`'Tom &amp; Jerry'` becomes that message), and an entity that stands in for a quote fails with a parse error. The tests in [index.test.ts](../packages/framework-vue/test/index.test.ts) cover quoted attributes.
- Vue component names differ from Svelte. A `<script setup>` or template call is named after the file, and a plain `<script>` next to `<script setup>` is named `<module>`.

## 2026-12-12: Project-wide translation instructions

- Added `instructions?: string` and a `guidance?: string` alias to plugin options. Both are validated and propagated through `CatalogBuildInput`, `LocaleTranslationInput`, `TranslateInput`, custom providers and all built-in provider prompts.
- Built-in prompts append both non-empty values under `Project-specific instructions`. Custom providers receive both fields unchanged, so they can implement the guidance with their own prompting model.

## 2026-12-12: Optional framework adapters loaded on demand

- Removed `@i18n-works/framework-astro`, `@i18n-works/framework-svelte`, `@i18n-works/framework-vue` and `@i18n-works/framework-next` from root `dependencies`, and removed the three SFC adapters from `@i18n-works/unplugin` `dependencies` (moving them to optional `peerDependencies`). Removed the `withI18nWorks` re-export from root `index.ts`, which had also pulled in `@i18n-works/bundler-webpack`.
- `@i18n-works/unplugin` now resolves optional framework adapters lazily in `packages/unplugin/src/adapters.ts` when a `.svelte`, `.vue` or `.astro` file actually imports `virtual:i18n-works`, caching successful loads per `Syncer` and evicting failures so watch mode recovers after install.
- Node's `createRequire(...).resolve()` rejects an ESM package whose `exports["."]` only defines `"import"`. Adding `"default": "./dist/index.js"` on the framework adapter manifests lets `createRequire(projectRoot).resolve()` locate the consumer's installed adapter (including under pnpm isolation) before importing it with standard ESM `import()`.
- `.github/scripts/release.ts` `set-version` now also pins internal `@i18n-works/*` entries in `peerDependencies` so optional peers stay aligned on every release.

## 2026-12-12: Force translate in browse and `translate({ force: true })`

- Added `force?: boolean` to `TranslateOptions` in [translate.ts](../packages/cli/src/translate.ts) and the `f` key (with `y` confirmation) in the `browse` language list. Before running `Syncer.runSync`, forced runs wipe every `*.json` file in `locales/` except `${sourceLocale}.json` (after config validation succeeds, so a broken config never deletes catalogues) and attach `Syncer` with `command: "serve"` so every configured target locale is re-translated even when `locale` or `I18N_WORKS_LOCALE` is set under `delivery: "build"`.
- `runTranslate` in [browse-terminal.ts](../packages/cli/src/browse-terminal.ts) must call `returnToLanguages` before drawing the pending status line, because entering from the `force-translate` confirmation view would otherwise keep rendering the confirmation prompt and footer while the run is in progress.
- Keep the language-list footer at or under 80 columns (`↑/↓ move · Enter compare · x prune · t translate · f force · c costs · q quit` is 77 columns) so `q quit` is not clipped on standard terminals.

## 2026-12-15: Framework-neutral WordPress REST integration

- WordPress support starts as a Node.js/browser REST client, not a PHP adapter. This keeps existing WordPress sites usable without PHP development tooling or direct CMS runtime dependencies.
- The package normalizes a WordPress origin or existing `/wp-json` URL to one REST base, exposes generic `get()` and `getCollection()` calls, and adds typed posts/pages helpers plus pagination metadata.
- Collection locale or multilingual behavior is intentionally left to query parameters such as `lang` or `_locale`. WordPress multisite and multilingual plugins do not share a single REST contract, so the MVP accepts arbitrary REST query values instead of guessing a plugin API.

## 2026-12-15: Parcel 2 and Turbopack bundler plugins

- Added `@i18n-works/bundler-parcel` and `@i18n-works/bundler-turbopack`, backed by a shared per-root `createBundlerRunner` in [runner.ts](../packages/unplugin/src/runner.ts) so non-unplugin bundlers reuse session caching, concurrent sync deduplication, config + catalogue fingerprinting, and relative POSIX catalogue specifiers.
- **Relative specifier pitfall:** checking `relative.startsWith(".")` treats `.i18n-works/locales/de.json` as already relative and drops `./`, causing bundlers to resolve it as a bare npm package. Always check `relative.startsWith("./") || relative.startsWith("../")`.
- **Parcel 2 constraints:** `@parcel/core`'s schema rejects bare package names that do not match `parcel-{type}-*` and forbids `./...` paths inside configs nested in `node_modules/`, so user projects wire `./node_modules/@i18n-works/bundler-parcel/dist/{resolver,transformer}.cjs` in their own `.parcelrc`. Parcel's package manager crashes (`getInvalidations` on undefined) on ESM local plugins, so `resolver.cjs` and `transformer.cjs` are emitted as CJS. `@parcel/source-map` exports `{ default: SourceMap }` in CJS and must be unwrapped under ESM. Upstream `@lezer/lr@1.4.14` breaks `@mischnic/json-sourcemap@0.1.1` (`Undefined dialect json specified`), so root and Parcel example manifests pin `"overrides": { "@lezer/lr": "1.4.13" }`.
- **Turbopack constraints:** Turbopack resolves loader strings via CJS `require.resolve()`, while `@i18n-works/*` packages are ESM-only. Shipping tiny CJS wrappers (`dist/loader.cjs`, `dist/runtime-loader.cjs`) that dynamically `await import("./index.js")` lets Turbopack load the ESM implementation cleanly. Turbopack's Rust VFS caches directory listings at startup, so `.i18n-works/locales/*.json` should exist (e.g. via `npx vite-i18n translate` or committed catalogues) before a cold `next build`.
- **Lint note:** `promise/prefer-await-to-callbacks` and `n/callback-return` match specifically on identifiers named `callback`; name the loader completion function `finish` in async loader handlers.

## 2026-12-17: Docs build moved back to GitHub Actions

- Reverted the local pre-commit docs build: removed `.githooks/pre-commit`, removed the root `prepare` script (`core.hooksPath`), deleted the committed `documentation/dist/` output, and restored `dist/` ignoring in root `.gitignore` and [documentation/.gitignore](../documentation/.gitignore).
- [.github/workflows/deploy-docs.yml](../.github/workflows/deploy-docs.yml) now runs a `build` job on pushes to `main` touching `documentation/**` (using `./.github/actions/setup-bun-deps` with cached `documentation/node_modules`, `bun install --frozen-lockfile`, and `bun run build`) before deploying the uploaded Pages artifact.

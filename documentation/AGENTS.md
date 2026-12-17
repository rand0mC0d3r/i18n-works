# Agent guide: i18n-works documentation

This folder is the documentation site for i18n-works. It is an Astro 7 project with Starlight 0.43 and `astro-mermaid`. Use bun here, not npm, because the folder has a `bun.lock`.

## Development

Start the dev server in background mode so it keeps running between commands:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Validation

Run `bun run build` after any change to `src/` or `public/`. The build is the only check for this site, and it must pass before you report the work as done. The build does not check internal links, so check the links you change (see below).

## Build output and deployment

`dist/` is gitignored and built by the Deploy docs workflow in GitHub Actions ([.github/workflows/deploy-docs.yml](../.github/workflows/deploy-docs.yml)) on pushes to `main` touching `documentation/`. Run `bun run build` locally to validate changes, and do not commit `dist/`. See [README.md](./README.md#building-and-deploying).

## Pages and navigation

- Every page is a `.md` or `.mdx` file under `src/content/docs/` with `title` and `description` in its frontmatter.
- The sidebar is written by hand in `sidebar` in `astro.config.mjs`. When you add, move, or delete a page, update that list in the same change.
- Folders group pages by audience: `getting-started/`, `how-it-works/`, `guides/`, `api/`, `configuration/`, `providers/`, `maintenance/`, `contributing/`, and `reference/`. Put a page in the folder that matches the question it answers.

## Links

- Starlight resolves relative links against the page URL, which ends in `/`. From `/section/page/`, a link to `/guides/ci-builds/` is `../../guides/ci-builds/`.
- Link to a heading anchor only if that heading exists in the target page. `reliability.md` has no headings, so link to the page itself.
- After changing a link or a slug, check the result in the built `dist/`, not only in the source.

## Keeping claims accurate

- Do not invent version numbers, defaults, or CLI behaviour. Check the claim against the source in the repository root (for example `src/`, `.github/scripts/release.ts`, `package.json`) or against an existing page, and state the source.
- Tested versions live in [framework-support](./src/content/docs/reference/framework-support.md) and [version-notes](./src/content/docs/reference/version-notes.md). The landing page cards in `index.mdx` must match the tables.
- The release rules in [test coverage and release](./src/content/docs/contributing/test-coverage-and-release.md) and [versioning](./src/content/docs/reference/versioning.md) must match `.github/scripts/release.ts`. A `feat` commit is a minor release, `fix` and `perf` are patch releases, and breaking commits move the major version.

## Photos and screenshots

Keep the images under `src/assets/i18n-works/` accurate whenever the features, CLI screens, options, or frameworks they illustrate change. All assets are `1344×756` JPEGs matching the dark slate-navy docs theme.

### Regenerating `browse` CLI terminal screenshots

The screenshots under `src/assets/i18n-works/browse/` (`languages.jpg`, `compare.jpg`, `costs.jpg`, `force-translate.jpg`, and `list-ci.jpg`) are rendered directly from the real `browse` TUI code (`packages/cli/src/browse-model.ts`, `browse-compare.ts`, `browse-costs.ts`, and `browse-style.ts`) using headless Chromium and `sharp`.

To regenerate them after changing `browse` output, keybindings, colours, columns, or adding a new view:

1. If the CLI adds a new view, status line, option, or provider model, update the fixture or shot definitions in `../packages/cli/scripts/fixture-data.ts`, `../packages/cli/scripts/fixture.ts`, and `../packages/cli/scripts/render-browse-photos.ts` (and `../packages/cli/scripts/template.ts` if new ANSI SGR roles are added).
2. From the repository root, run:
   ```sh
   bun run docs:browse-photos
   ```
   The script automatically finds Playwright's `chrome-headless-shell` / Chromium cache (Linux, macOS, and Windows) or a system Chrome, Chromium, or Edge binary. If Chromium is installed elsewhere, pass `CHROME_BIN=/path/to/chrome-headless-shell bun run docs:browse-photos`.
3. Visually inspect every generated JPEG in `src/assets/i18n-works/browse/` to confirm alignment, contrast, font sizing, and zero text clipping. Adjust `size`, `fontSizePx`, or `windowHeightPx` in `../packages/cli/scripts/render-browse-photos.ts` if a screen overflows.
4. Run `bun run build` in `documentation/` (set `ASTRO_TELEMETRY_DISABLED=1` if `~/.config/astro` is not writable) to verify the updated assets build cleanly.

### Updating illustrated diagrams

For the non-terminal overview diagrams in `src/assets/i18n-works/` and `src/assets/i18n-works/installation/`, regenerate or update any affected diagram (`1344×756` JPEG, dark slate-navy style matching the existing set) whenever the documented workflow, options, providers, or framework setup changes, then verify the build with `bun run build`.

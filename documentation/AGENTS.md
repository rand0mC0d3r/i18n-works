# Agent guide: i18n-works documentation

This folder is the documentation site for i18n-works. It is an Astro 7 project with Starlight 0.43 and `astro-mermaid`. Use pnpm for dependency installation; Bun remains the script runtime.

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

## Generated SVG diagrams

Generated documentation visuals are code defined SVG files under `src/assets/i18n-works/`. Diagram specs live in `../scripts/docs-photos/`; browse terminal layouts are rendered from the CLI fixture and template. Generators write SVG directly, with no browser, raster conversion, or image dependency.

### Regenerating browse terminal SVGs

The five files under `src/assets/i18n-works/browse/` (`languages.svg`, `compare.svg`, `costs.svg`, `force-translate.svg`, and `list-ci.svg`) are generated from the real browse TUI model and fixture.

After changing browse output, keybindings, colours, columns, or views, update fixtures and shot definitions in `../packages/cli/scripts/fixture-data.ts`, `fixture.ts`, and `render-browse-photos.ts` as needed, then run `bun run docs:browse-photos` from the repository root.

### Regenerating diagrams

Update the matching spec under `../scripts/docs-photos/` when documented flows, providers, options, or framework setups change. Run `bun run docs:diagram-photos` for source locale diagrams. The browser renders translated diagrams from the shared specs and locale strings at runtime; no locale-specific SVG files are generated. Run `bun run docs:photos` to regenerate diagrams and browse terminal SVGs together. Verify with `bun run build` in this folder.

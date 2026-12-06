# Agent guide: i18n-works documentation

This folder is the documentation site for i18n-works. It is an Astro 7 project with Starlight 0.43 and `astro-mermaid`. Use npm here, not bun, because the folder has a `package-lock.json`.

## Development

Start the dev server in background mode so it keeps running between commands:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Validation

Run `npm run build` after any change to `src/` or `public/`. The build is the only check for this site, and it must pass before you report the work as done. The build does not check internal links, so check the links you change (see below).

## Committed build output

`dist/` is committed and published by the Deploy docs workflow without a rebuild. Never edit files in `dist/` by hand. Rebuild with `npm run build` and let the pre-commit hook stage the result, or stage `dist/` yourself in the same commit. See [README.md](./README.md#building-and-deploying).

## Pages and navigation

- Every page is a `.md` or `.mdx` file under `src/content/docs/` with `title` and `description` in its frontmatter.
- The sidebar is written by hand in `sidebar` in `astro.config.mjs`. When you add, move, or delete a page, update that list in the same change.
- Folders group pages by audience: `getting-started/`, `how-it-works/`, `guides/`, `configuration/`, `providers/`, `maintenance/`, `contributing/`, and `reference/`. Put a page in the folder that matches the question it answers.

## Links

- Starlight resolves relative links against the page URL, which ends in `/`. From `/section/page/`, a link to `/guides/ci-builds/` is `../../guides/ci-builds/`.
- Link to a heading anchor only if that heading exists in the target page. `reliability.md` has no headings, so link to the page itself.
- After changing a link or a slug, check the result in the built `dist/`, not only in the source.

## Keeping claims accurate

- Do not invent version numbers, defaults, or CLI behaviour. Check the claim against the source in the repository root (for example `src/`, `.github/scripts/release.ts`, `package.json`) or against an existing page, and state the source.
- Tested versions live in [framework-support](./src/content/docs/reference/framework-support.md) and [version-notes](./src/content/docs/reference/version-notes.md). The landing page cards in `index.mdx` must match the tables.
- The release rules in [test coverage and release](./src/content/docs/contributing/test-coverage-and-release.md) and [versioning](./src/content/docs/reference/versioning.md) must match `.github/scripts/release.ts`. A `feat` commit is a patch release, and only breaking commits move the major version.

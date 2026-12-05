---
title: Known limitations
description: Limitations of this beta release that to review before shipping to production.
---

This is a beta release. Review these before shipping to production:

1. **Runtime loading.** Runtime delivery loads a catalogue per locale. A message's source text is used until its catalogue has loaded.
2. **Duplicate identical strings.** Message IDs come from the source text alone, so identical text used in several places shares one ID. Occurrences are paired by stable source ordering. This handles ordinary line shifts, but cannot guarantee identity if indistinguishable duplicates are reordered or moved independently. Such cases are reported through `onAmbiguous`, not resolved automatically.
3. **Full scan on add or remove.** Saving a file re-reads only that file. Adding or removing a source file triggers a full project scan (debounced by 150 ms), which may be slow in very large projects.
4. **What gets extracted.** Only string literals passed to `t("...")` imported from `virtual:i18n-works`, with an optional second argument of values. JSX text, attributes, template literals, unmarked JS strings, Markdown, server-rendered content and rich-text components are not extracted and need `t()` or a separate policy.
5. **Example setup.** The React example (`examples/react`) uses a React plugin in its Vite config; install `@vitejs/plugin-react` in the consuming project.
6. **Fingerprints are source-only.** Editing a message's text changes its ID and re-translates it. Changing its position or component does not.
7. **Single-file component parsing.** `.svelte` and `.astro` files are parsed by the Svelte and Astro compilers, which are optional peer dependencies. Install `svelte` or `@astrojs/compiler` only if your project has those files; otherwise a clear error names the missing package. The tested versions are in [Framework support](../framework-support/).
8. **Astro expressions cannot contain void tags.** The Astro compiler rejects a void element such as `<br>` inside a `{...}` expression, so write `<br />` or move the element out of the expression.
9. **Vue is not supported.** The plugin does not read `.vue` files, so `t()` calls in Vue components are not extracted. Only Vite is supported as a bundler, so Webpack, Rspack, Rollup, esbuild and Next.js are not tested. See [Framework support](../framework-support/) for the platforms that were tested.

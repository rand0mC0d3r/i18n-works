![i18n-works](images/sss5.png)

# 🌍 i18n-works (AI-powered i18n plugin) & CLI tools

[![npm version](https://img.shields.io/npm/v/i18n-works.svg)](https://www.npmjs.com/package/i18n-works)
[![Node.js version](https://img.shields.io/node/v/i18n-works.svg)](https://www.npmjs.com/package/i18n-works)
[![Tests and build](https://github.com/rand0mC0d3r/i18n-works/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/rand0mC0d3r/i18n-works/actions/workflows/release.yml)
[![GitHub release](https://img.shields.io/github/v/release/rand0mC0d3r/i18n-works.svg)](https://github.com/rand0mC0d3r/i18n-works/releases)
[![Last commit](https://img.shields.io/github/last-commit/rand0mC0d3r/i18n-works/main.svg)](https://github.com/rand0mC0d3r/i18n-works/commits/main)
[![License](https://img.shields.io/github/license/rand0mC0d3r/i18n-works.svg)](LICENSE)

**Build/Run-time localization for typical `t()` strings.** Wrap user-facing copy in `t("...")` imported from `virtual:i18n-works`. The compiler extracts each string, gives it a stable ID, and can translate it with an AI provider. Bonus: `tauto()` and `tpick()` helpers for context-aware and conditional translations.

> [!WARNING]
> **Beta.** Configuration options and `.i18n-works/` file formats are meant to stay stable, but review the [known limitations](#-known-limitations) before shipping to production. Pin the version while in beta.

![i18n-works](images/banner.png)
![i18n-works](images/frameworks.png)

### TL;DR / Crash Course for impatient developers

The plugin extracts the strings passed to the exposed functions (like `t()`, `tt()`, `tauto()`, and `tpick()`), assigns stable IDs, and translates them with your chosen AI provider. Use the build or runtime delivery mode to get localized bundles.

**Remember**:

- Life is short, write anywhere, from root context to nested components.
- Configure Vite with the plugin in `vite.config.ts`, and put the options in `vite-i18n.config.js`. Add an AI key, configure the target languages and let it happen.
- Wrap your user-facing strings simply with `t()` and don't worry about the rest.

**Imports** - _Use as needed_:

```ts
import { tpick } from "i18n-works/tools";
import { t, tauto, tt } from "virtual:i18n-works";
```

**t()** - _Write anything user-facing that needs to be localized_:

```ts
t("Hello, world!");
```

**tt()** - _Translate strings with pluralization support. Provide template and count, and optionally a context for the translation_:

```ts
tt("{count} hours", { count: 5 }, "Use 'Many many hours' when count >= 6");
```

**tauto()** - _Translate templates with context-aware instructions_:

```ts
tauto("Hello, {name}!", { name: "cat" }, "Act silly");
tauto("Hello  user!", "Greet a child");
```

**tpick()** - _Like select as devex-sugar, concise conditional translation selection_:

```ts
tpick(
  { role },
  {
    admin: t("Administrator"),
    editor: t("Editor"),
  },
);
```

---

## Documentation - [**i18n-works Documentation**](https://rand0mc0d3r.github.io/i18n-works/)

Want to find out more? Check out the detailed documentation below to explore features, installation steps, configuration options, and examples of how to use i18n-works effectively in your project.

![i18n-works](images/documentation2.png)


## License

i18n-works is licensed under the Apache License 2.0. See the [LICENSE](LICENSE) file for details.

## Known Limitations

- The plugin is currently in beta, so some configuration options and file formats may change.
- Only Vite is officially supported as a bundler. Vue (`.vue` files) is not supported. See [framework support](https://rand0mc0d3r.github.io/i18n-works/reference/framework-support/) for the platforms that were tested.
- Most of your copy should not live in JSX, as only string literals passed to `t()` are extracted.
- AI-generated translations are only for new or changed messages; existing translations are never overwritten silently.
- Review the [documentation](https://rand0mc0d3r.github.io/i18n-works/) for the latest updates and limitations.

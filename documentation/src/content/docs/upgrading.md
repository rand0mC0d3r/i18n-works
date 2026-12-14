---
title: Upgrading
description: Move options to i18n-works.config.js and expect one re-translation after the message fingerprint change.
icon: up-arrow
---

Options moved from `i18nWorks({...})` in `vite.config.ts` to `i18n-works.config.js`. Move the object to the config file's default export and change the call to `i18nWorks()`. The plugin throws if it still receives an argument.

Message matching now uses a fingerprint of the source text alone, so every stored entry stops matching once and gets a new ID. The first build after upgrading re-translates every message and calls your provider again, which costs API spend. The old flat locale files and `*.sources.json` sidecars are not read and are deleted. Registry entries from before the upgrade become orphans and are pruned after `orphanRetentionMinutes`.

This page covers the changes that need action. For a complete list, read the **BREAKING CHANGES** section of each [GitHub Release](https://github.com/rand0mC0d3r/i18n-works/releases). [Versioning and releases](../reference/versioning/) explains how a breaking change sets the version number.

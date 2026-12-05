---
title: Upgrading
description: Move options to vite-i18n.config.js and expect one re-translation after the message fingerprint change.
---

Options moved from `i18nWorks({...})` in `vite.config.ts` to `vite-i18n.config.js`. Move the object to the config file's default export and change the call to `i18nWorks()`. The plugin throws if it still receives an argument.

Message matching now uses a fingerprint of the source text alone, so every stored entry stops matching once and gets a new ID. The first build after upgrading re-translates every message and calls your provider again, which costs API spend. The old flat locale files and `*.sources.json` sidecars are not read and are deleted. Registry entries from before the upgrade become orphans and are pruned after `orphanRetentionMinutes`.

---
title: Orphans and retention
description: What happens to messages removed from the source, and how orphanRetentionMinutes controls when they are deleted.
---

Messages removed from the source are kept as orphans in `registry.json`, so their IDs can be reused if the text returns. Orphans not seen for `orphanRetentionMinutes` (default `43200`, i.e. 30 days) are deleted on the next build, and the build logs how many were removed. Use `0` to delete them immediately or `Infinity` to keep them forever. Once deleted, a returning message gets a new ID and is translated again.

To remove orphans without running a build, see the [prune command](../../maintenance/cli/#prune-cli).

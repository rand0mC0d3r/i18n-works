---
title: Design rules
description: The principles i18n-works follows for IDs, translations, fallbacks and the render path.
---

- **IDs are opaque and persistent.** Never expose semantic fingerprints as runtime keys.
- **AI never silently overwrites** an existing translation.
- **Source English is always a valid fallback.**
- **Ambiguous matches are surfaced, not guessed.**
- **Translation happens outside the render path.**

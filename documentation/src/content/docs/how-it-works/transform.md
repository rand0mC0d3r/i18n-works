---
title: Phase 3 - Transform
description: How the source is rewritten for build and runtime delivery, with before and after examples.
icon: pen
---

![Before and after source transform for build and runtime delivery in i18n-works](../../../assets/i18n-works/transform.jpg)

The source is rewritten according to `delivery`.

## Build delivery

`delivery: "build"` bakes the German text into the code, and the `t()` call is replaced by a string literal. The `virtual:i18n-works` import is left in place:

```diff
 // src/Doc.tsx
 import { t } from "virtual:i18n-works";

 export function Doc({ count }: { count: number }) {
   return (
     <section>
-      <button title={t("Save the current document")}>{t("Save")}</button>
+      <button title={"Dokument speichern"}>{"Speichern"}</button>
       <p>
-        {t("You have")} {count} {count === 1 ? t("document") : t("documents")}
+        {"Du hast"} {count} {count === 1 ? "Dokument" : "Dokumente"}
       </p>
     </section>
   );
 }
```

## Runtime delivery

`delivery: "runtime"` replaces each call with a lookup by ID. The source text stays in the code as the fallback. The plugin adds the `lookup` import at the top of the file:

```diff
+import { lookup as __i18nWorksT } from "virtual:i18n-works";
 import { t } from "virtual:i18n-works";

 export function Doc({ count }: { count: number }) {
   return (
     <section>
-      <button title={t("Save the current document")}>{t("Save")}</button>
+      <button title={__i18nWorksT("msg_a1", "Save the current document")}>{__i18nWorksT("msg_a2", "Save")}</button>
       <p>
-        {t("You have")} {count} {count === 1 ? t("document") : t("documents")}
+        {__i18nWorksT("msg_a3", "You have")} {count} {count === 1 ? __i18nWorksT("msg_a4", "document") : __i18nWorksT("msg_a5", "documents")}
       </p>
     </section>
   );
 }
```

If a locale has no translation for an ID, the source text is shown. Nothing breaks while translations are missing.

See [Delivery modes](../../guides/delivery-modes/) for how to choose between the two.

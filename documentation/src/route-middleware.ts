import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

import { translatePageText } from "./lib/page-metadata";
import { translateSidebarLabel } from "./lib/sidebar-labels";

function translateHeadTag(tag: { tag: string; attrs?: Record<string, string | boolean | undefined>; content?: string }) {
  const attrs = tag.attrs;
  if (tag.tag === "title" && typeof tag.content === "string") {
    const parts = tag.content.split(" | ");
    if (parts.length > 0) {
      parts[0] = translatePageText(parts[0]);
      tag.content = parts.join(" | ");
    }
    return;
  }

  if (tag.tag === "meta" && attrs && typeof attrs.content === "string") {
    const key = attrs.name ?? attrs.property;
    if (
      key === "description" ||
      key === "og:description" ||
      key === "og:image:alt" ||
      key === "twitter:description" ||
      key === "twitter:image:alt"
    ) {
      attrs.content = translatePageText(attrs.content);
      return;
    }
    if (key === "og:title" || key === "twitter:title") {
      attrs.content = translatePageText(attrs.content);
      return;
    }
  }

  if (tag.tag === "script" && attrs?.type === "application/ld+json" && typeof tag.content === "string") {
    try {
      const parsed = JSON.parse(tag.content) as { "@graph"?: Array<{ description?: string }> };
      if (Array.isArray(parsed["@graph"])) {
        for (const item of parsed["@graph"]) {
          if (typeof item.description === "string") {
            item.description = translatePageText(item.description);
          }
        }
        tag.content = JSON.stringify(parsed);
      }
    } catch {
      // Leave malformed JSON-LD unchanged.
    }
  }
}

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const { entry, head, pagination } = route;

  entry.data.title = translatePageText(entry.data.title);
  if (typeof entry.data.description === "string") {
    entry.data.description = translatePageText(entry.data.description);
  }

  const hero = entry.data.hero;
  if (hero) {
    if (typeof hero.title === "string") {
      hero.title = translatePageText(hero.title);
    }
    if (typeof hero.tagline === "string") {
      hero.tagline = translatePageText(hero.tagline);
    }
    if (hero.image && "alt" in hero.image && typeof hero.image.alt === "string") {
      hero.image.alt = translatePageText(hero.image.alt);
    }
    if (Array.isArray(hero.actions)) {
      for (const action of hero.actions) {
        if (typeof action.text === "string") {
          action.text = translatePageText(action.text);
        }
      }
    }
  }

  if (pagination.prev) {
    pagination.prev.label = translateSidebarLabel(pagination.prev.label);
  }
  if (pagination.next) {
    pagination.next.label = translateSidebarLabel(pagination.next.label);
  }

  for (const tag of head) {
    translateHeadTag(tag);
  }
});

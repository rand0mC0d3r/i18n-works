---
title: WordPress REST API
description: Read WordPress posts and pages from a JavaScript app and localize the app with i18n-works without PHP tooling.
icon: server
---

![Three-stage WordPress REST integration: create REST client, query posts and pages, and localize app UI with i18n-works](../../../assets/i18n-works/wordpress-rest.jpg)

The `@i18n-works/cms-wordpress` package is a framework-neutral REST client for JavaScript applications. It does not install or run PHP and does not require access to a WordPress server's filesystem.

## Install

```sh
npm install @i18n-works/cms-wordpress
```

Create the client with the public WordPress site URL:

```ts
import { createWordPressRestClient } from "@i18n-works/cms-wordpress";

export const wordpress = createWordPressRestClient({
  baseUrl: "https://example.com",
});
```

Both `https://example.com` and `https://example.com/wp-json` are accepted. WordPress installations under a subdirectory are supported.

## Read content

Fetch collections with pagination metadata:

```ts
const posts = await wordpress.getPosts({
  _embed: true,
  per_page: 20,
  page: 1,
});

console.log(posts.items);
console.log(posts.total);
console.log(posts.totalPages);
```

Fetch a page or post by slug:

```ts
const post = await wordpress.getPostBySlug("hello-world", {
  _embed: true,
});

const page = await wordpress.getPageBySlug("about");
```

Use `get(path, query)` or `getCollection(path, query)` for custom post types and plugins:

```ts
const projects = await wordpress.getCollection("wp/v2/projects", {
  _embed: true,
  per_page: 50,
});
```

The REST API must expose the endpoint and allow requests from the frontend origin. Public content needs CORS enabled for cross-origin browser requests. For protected endpoints, pass `headers`, `credentials`, or a custom `fetch` implementation:

```ts
const wordpress = createWordPressRestClient({
  baseUrl: "https://example.com",
  credentials: "include",
  headers: {
    Authorization: `Bearer ${process.env.WORDPRESS_TOKEN}`,
  },
});
```

Keep server secrets in server-side environment variables. Never expose application passwords or long-lived tokens in browser code.

## Localize the app

Keep WordPress content separate from i18n-works UI strings:

- Wrap application copy in `t()`, `tt()` or `tauto()` and let i18n-works generate the app locale catalogs.
- Fetch translated WordPress content according to the selected locale or the site's multilingual REST extension.
- Preserve each locale in the route, URL or locale state rather than storing it only in browser memory.

```ts
import { t } from "virtual:i18n-works";

const heading = t("Latest posts");
```

If WordPress's REST plugin exposes a `lang` or `_locale` query parameter, pass it through:

```ts
const posts = await wordpress.getPosts({
  lang: "fr",
  per_page: 20,
});
```

WordPress multilingual plugins use different REST conventions. This package deliberately accepts arbitrary query parameters instead of assuming one plugin's API.

## Rendering WordPress HTML

WordPress entity fields such as `content.rendered` contain HTML. Your framework should render that HTML through its normal trusted-HTML or sanitization mechanism, never by concatenating strings. Sanitize data from untrusted WordPress users before inserting it into the DOM.

# @i18n-works/cms-wordpress

A framework-neutral WordPress REST API client for JavaScript applications that use i18n-works.

It does not install or run PHP. It expects an existing WordPress site with the REST API enabled.

```ts
import { createWordPressRestClient } from "@i18n-works/cms-wordpress";

const wordpress = createWordPressRestClient({
  baseUrl: process.env.WORDPRESS_URL!,
});

const posts = await wordpress.getPosts({
  _embed: true,
  per_page: 20,
});

const post = await wordpress.getPostBySlug("hello-world", {
  _embed: true,
});
```

## API

- `createWordPressRestClient(config)`
- `normalizeWordPressBaseUrl(baseUrl)`
- `WordPressRestError`
- `get(path, query)`
- `getCollection(path, query)`
- `getPost(id, query)`
- `getPostBySlug(slug, query)`
- `getPosts(query)`
- `getPageBySlug(slug, query)`
- `getPages(query)`

The client appends values to `/wp-json`. It supports `fetch`, custom headers, credentials and arbitrary REST query parameters. Collection responses include `items`, `total` and `totalPages` from WordPress pagination headers.

WordPress REST content may contain HTML. Rendering it is the responsibility of the consuming framework. Sanitize untrusted HTML before inserting it into the DOM.

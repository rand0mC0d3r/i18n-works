import type { WordPressFetch } from "../src/index.js";
import { createWordPressRestClient, normalizeWordPressBaseUrl, WordPressRestError } from "../src/index.js";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return Response.json(body, init);
}

describe("normalizeWordPressBaseUrl", () => {
  it("normalizes origins and existing REST roots", () => {
    expect(normalizeWordPressBaseUrl("https://example.com/")).toBe("https://example.com");
    expect(normalizeWordPressBaseUrl("https://example.com/site/wp-json/")).toBe("https://example.com/site");
    expect(normalizeWordPressBaseUrl("https://example.com/wp-json/?preview=true#content")).toBe("https://example.com");
  });
});

describe("WordPress REST URLs", () => {
  it("encodes repeated query values", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() =>
      Promise.resolve(
        jsonResponse([], {
          headers: { "X-WP-Total": "3", "X-WP-TotalPages": "2" },
        }),
      ),
    );
    const client = createWordPressRestClient({ baseUrl: "https://example.com/blog/", fetch: fetchImpl });

    await expect(
      client.getCollection("wp/v2/posts", { _embed: true, include: [1, 2], search: "hello" }),
    ).resolves.toStrictEqual({ items: [], total: 3, totalPages: 2 });
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(
      new URL("https://example.com/blog/wp-json/wp/v2/posts?_embed=true&include=1&include=2&search=hello"),
      {},
    );
  });

  it("preserves a WordPress subdirectory", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() =>
      Promise.resolve(jsonResponse({ id: 7, link: "/hello", slug: "hello" })),
    );
    const client = createWordPressRestClient({ baseUrl: "https://example.com/blog/wp-json/", fetch: fetchImpl });

    await client.getPost(7);
    expect(fetchImpl).toHaveBeenCalledWith(new URL("https://example.com/blog/wp-json/wp/v2/posts/7"), {});
  });

  it("supports custom REST endpoints and undefined query values", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() => Promise.resolve(jsonResponse({ status: "ok" })));
    const client = createWordPressRestClient({ baseUrl: "https://example.com", fetch: fetchImpl });

    await expect(client.get("custom/v1/status", { lang: undefined })).resolves.toStrictEqual({ status: "ok" });
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(new URL("https://example.com/wp-json/custom/v1/status"), {});
  });
});

describe("WordPress collections", () => {
  it("uses pagination headers", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() =>
      Promise.resolve(
        jsonResponse([], {
          headers: { "X-WP-Total": "3", "X-WP-TotalPages": "2" },
        }),
      ),
    );
    const client = createWordPressRestClient({ baseUrl: "https://example.com", fetch: fetchImpl });
    await expect(client.getPosts()).resolves.toStrictEqual({ items: [], total: 3, totalPages: 2 });
  });

  it("falls back to collection length", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(jsonResponse([{ id: 1, link: "/hello", slug: "hello" }])),
    });
    await expect(client.getPosts()).resolves.toStrictEqual({
      items: [{ id: 1, link: "/hello", slug: "hello" }],
      total: 1,
      totalPages: 1,
    });
  });

  it("rejects non-array collection responses", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(jsonResponse({ id: 1 })),
    });
    await expect(client.getPosts()).rejects.toThrow('WordPress REST collection "wp/v2/posts" was not an array');
  });
});

describe("WordPress pagination", () => {
  it("gets pages and handles malformed pagination headers", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() =>
      Promise.resolve(
        jsonResponse([], {
          headers: { "X-WP-Total": "many", "X-WP-TotalPages": "few" },
        }),
      ),
    );
    const client = createWordPressRestClient({ baseUrl: "https://example.com", fetch: fetchImpl });
    await expect(client.getPages()).resolves.toStrictEqual({ items: [], total: 0, totalPages: 1 });
  });

  it("handles an empty successful body", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(new Response("", { status: 200 })),
    });
    await expect(client.get("wp/v2/status")).resolves.toBeUndefined();
  });
});

describe("WordPress entities", () => {
  it("gets a post by slug", async () => {
    const post = { id: 7, link: "/hello", slug: "hello", title: { rendered: "Hello" } };
    const fetchImpl = vi.fn<WordPressFetch>(() => Promise.resolve(jsonResponse([post])));
    const client = createWordPressRestClient({ baseUrl: "https://example.com", fetch: fetchImpl });
    await expect(client.getPostBySlug("hello")).resolves.toStrictEqual(post);
  });

  it("gets a page by slug", async () => {
    const page = { id: 7, link: "/hello", slug: "hello", type: "page" };
    const fetchImpl = vi.fn<WordPressFetch>(() => Promise.resolve(jsonResponse([page])));
    const client = createWordPressRestClient({ baseUrl: "https://example.com", fetch: fetchImpl });
    await expect(client.getPageBySlug("hello")).resolves.toStrictEqual(page);
  });

  it("returns undefined when a slug has no result", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(jsonResponse([])),
    });
    await expect(client.getPostBySlug("missing")).resolves.toBeUndefined();
  });

  it("gets an entity by id and passes credentials", async () => {
    const fetchImpl = vi.fn<WordPressFetch>(() =>
      Promise.resolve(jsonResponse({ id: 7, link: "/hello", slug: "hello" })),
    );
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      credentials: "include",
      fetch: fetchImpl,
      headers: { Authorization: "Bearer test" },
    });
    await expect(client.getPost(7)).resolves.toMatchObject({ id: 7 });
    expect(fetchImpl).toHaveBeenCalledWith(expect.any(URL), {
      credentials: "include",
      headers: { Authorization: "Bearer test" },
    });
  });
});

describe("WordPress REST errors", () => {
  it("handles non-object error bodies", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(jsonResponse("Unavailable", { status: 503, statusText: "Unavailable" })),
    });
    await expect(client.getPost(1)).rejects.toBeInstanceOf(WordPressRestError);
  });

  it("handles object error bodies without string messages", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(jsonResponse({ message: 42 }, { status: 400, statusText: "Bad Request" })),
    });
    await expect(client.getPost(1)).rejects.toMatchObject({ status: 400 });
  });

  it("throws a structured error for unsuccessful responses", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () =>
        Promise.resolve(
          jsonResponse(
            { code: "rest_post_invalid_id", message: "Invalid post ID." },
            { status: 404, statusText: "Not Found" },
          ),
        ),
    });
    const request = client.getPost(999);
    await expect(request).rejects.toBeInstanceOf(WordPressRestError);
    await expect(request).rejects.toMatchObject({
      body: { code: "rest_post_invalid_id", message: "Invalid post ID." },
      name: "WordPressRestError",
      status: 404,
      statusText: "Not Found",
    });
  });

  it("rejects invalid JSON", async () => {
    const client = createWordPressRestClient({
      baseUrl: "https://example.com",
      fetch: () => Promise.resolve(new Response("<html>", { status: 200 })),
    });
    await expect(client.getPosts()).rejects.toThrow("WordPress REST returned invalid JSON");
  });
});

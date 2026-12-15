export type WordPressQueryValue = boolean | number | readonly (number | string)[] | string;

export type WordPressFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type WordPressQuery = Record<string, undefined | WordPressQueryValue>;

export interface WordPressRestConfig {
  readonly baseUrl: string;
  readonly credentials?: RequestCredentials;
  readonly fetch?: WordPressFetch;
  readonly headers?: HeadersInit;
}

export interface WordPressRenderedText {
  readonly rendered: string;
}

export interface WordPressEntity {
  readonly content?: WordPressRenderedText;
  readonly date?: string;
  readonly excerpt?: WordPressRenderedText;
  readonly id: number;
  readonly link: string;
  readonly modified?: string;
  readonly slug: string;
  readonly title?: WordPressRenderedText;
  readonly type?: string;
}

export interface WordPressCollection<T> {
  readonly items: T[];
  readonly total: number;
  readonly totalPages: number;
}

function getErrorMessage(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("message" in body)) return undefined;
  return typeof body.message === "string" ? body.message : undefined;
}

export class WordPressRestError extends Error {
  public readonly body: unknown;
  public readonly status: number;
  public readonly statusText: string;
  public readonly url: string;

  public constructor(url: string, response: Response, body: unknown) {
    const message = getErrorMessage(body);
    super(
      message !== undefined && message.length > 0
        ? `WordPress REST request failed: ${message}`
        : `WordPress REST request failed (${response.status})`,
    );
    this.name = "WordPressRestError";
    this.body = body;
    this.status = response.status;
    this.statusText = response.statusText;
    this.url = url;
  }
}

export interface WordPressRestClient {
  readonly get: <T>(path: string, query?: WordPressQuery) => Promise<T>;
  readonly getCollection: <T>(path: string, query?: WordPressQuery) => Promise<WordPressCollection<T>>;
  readonly getPageBySlug: (slug: string, query?: WordPressQuery) => Promise<undefined | WordPressEntity>;
  readonly getPages: (query?: WordPressQuery) => Promise<WordPressCollection<WordPressEntity>>;
  readonly getPost: (id: number, query?: WordPressQuery) => Promise<WordPressEntity>;
  readonly getPostBySlug: (slug: string, query?: WordPressQuery) => Promise<undefined | WordPressEntity>;
  readonly getPosts: (query?: WordPressQuery) => Promise<WordPressCollection<WordPressEntity>>;
  readonly restBaseUrl: string;
}

export function normalizeWordPressBaseUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/\/wp-json\/?$/u, "").replace(/\/+$/u, "");
  return url.origin + (url.pathname === "/" ? "" : url.pathname);
}

function appendQuery(url: URL, query: undefined | WordPressQuery): void {
  if (query === undefined) return;
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) url.searchParams.append(key, String(item));
  }
}

async function parseResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`WordPress REST returned invalid JSON (${response.status})`);
  }
}

function requestInit(config: WordPressRestConfig): RequestInit {
  const init: RequestInit = {};
  if (config.credentials !== undefined) init.credentials = config.credentials;
  if (config.headers !== undefined) init.headers = config.headers;
  return init;
}

async function requestJson<T>(
  fetchImpl: WordPressFetch,
  restBaseUrl: string,
  config: WordPressRestConfig,
  path: string,
  query?: WordPressQuery,
): Promise<T> {
  const normalizedPath = path.replace(/^\/+/u, "");
  const url = new URL(`${restBaseUrl}/${normalizedPath}`);
  appendQuery(url, query);
  const response = await fetchImpl(url, requestInit(config));
  const body = await parseResponse(response);
  if (!response.ok) throw new WordPressRestError(url.toString(), response, body);
  return body as T;
}

async function requestCollection<T>(
  fetchImpl: WordPressFetch,
  restBaseUrl: string,
  config: WordPressRestConfig,
  path: string,
  query?: WordPressQuery,
): Promise<WordPressCollection<T>> {
  const normalizedPath = path.replace(/^\/+/u, "");
  const url = new URL(`${restBaseUrl}/${normalizedPath}`);
  appendQuery(url, query);
  const response = await fetchImpl(url, requestInit(config));
  const body = await parseResponse(response);
  if (!response.ok) throw new WordPressRestError(url.toString(), response, body);
  if (!Array.isArray(body)) throw new Error(`WordPress REST collection "${path}" was not an array`);
  const total = Number(response.headers.get("X-WP-Total") ?? body.length);
  const totalPages = Number(response.headers.get("X-WP-TotalPages") ?? 1);
  return {
    items: body as T[],
    total: Number.isFinite(total) ? total : body.length,
    totalPages: Number.isFinite(totalPages) ? totalPages : 1,
  };
}

export function createWordPressRestClient(config: WordPressRestConfig): WordPressRestClient {
  const siteUrl = normalizeWordPressBaseUrl(config.baseUrl);
  const restBaseUrl = `${siteUrl}/wp-json`;
  const fetchImpl = config.fetch ?? globalThis.fetch;

  return {
    get: (path, query) => requestJson(fetchImpl, restBaseUrl, config, path, query),
    getCollection: (path, query) => requestCollection(fetchImpl, restBaseUrl, config, path, query),
    getPageBySlug: async (slug, query): Promise<undefined | WordPressEntity> => {
      const result = await requestCollection<WordPressEntity>(fetchImpl, restBaseUrl, config, "wp/v2/pages", {
        ...query,
        slug,
      });
      return result.items[0];
    },
    getPages: (query) => requestCollection<WordPressEntity>(fetchImpl, restBaseUrl, config, "wp/v2/pages", query),
    getPost: (id, query) =>
      requestJson<WordPressEntity>(
        fetchImpl,
        restBaseUrl,
        config,
        `wp/v2/posts/${encodeURIComponent(String(id))}`,
        query,
      ),
    getPostBySlug: async (slug, query): Promise<undefined | WordPressEntity> => {
      const result = await requestCollection<WordPressEntity>(fetchImpl, restBaseUrl, config, "wp/v2/posts", {
        ...query,
        slug,
      });
      return result.items[0];
    },
    getPosts: (query) => requestCollection<WordPressEntity>(fetchImpl, restBaseUrl, config, "wp/v2/posts", query),
    restBaseUrl,
  };
}

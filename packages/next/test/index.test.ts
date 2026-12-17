import { loadNativeConfig } from "@i18n-works/unplugin";

import { withI18nWorks, withTurbopack } from "../src/index.js";
import nextLoader from "../src/next-loader.js";
import defaultWithI18nWorks from "../src/webpack.js";

const mockWebpackPlugin = vi.fn<() => { apply: () => void }>((): { apply: () => void } => ({
  apply: (): void => undefined,
}));

vi.mock(import("@i18n-works/unplugin"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createI18nWorksUnplugin: vi.fn<() => ReturnType<typeof actual.createI18nWorksUnplugin>>(() => ({
      ...actual.createI18nWorksUnplugin(actual.loadNativeConfig),
      webpack: mockWebpackPlugin,
    })),
  };
});

const context = {
  buildId: "test",
  dev: false,
  isServer: false,
  webpack: {},
};

describe("withI18nWorks", () => {
  it("adds the webpack plugin to an empty Next.js config", async () => {
    const { createI18nWorksUnplugin } = await import("@i18n-works/unplugin");
    const nextConfig = withI18nWorks();
    const webpackConfig = nextConfig.webpack?.({}, context);

    expect(createI18nWorksUnplugin).toHaveBeenCalledWith(loadNativeConfig, [], { onlyIndexed: true });
    expect(mockWebpackPlugin).toHaveBeenCalledWith();
    expect(webpackConfig?.plugins).toHaveLength(1);
    expect((webpackConfig?.plugins?.[0] as undefined | { apply?: unknown })?.apply).toBeTypeOf("function");
    expect(defaultWithI18nWorks).toBe(withI18nWorks);
    expect(withTurbopack).toBeTypeOf("function");
  });

  it("preserves the existing webpack hook and plugins", () => {
    const existing = { name: "existing-plugin" };
    const nextConfig = withI18nWorks({
      webpack(config) {
        return { ...config, plugins: [existing] };
      },
    });
    const webpackConfig = nextConfig.webpack?.({ plugins: [] }, context);

    expect(webpackConfig?.plugins).toHaveLength(2);
    expect(webpackConfig?.plugins?.[0]).toBe(existing);
    expect((webpackConfig?.plugins?.[1] as undefined | { apply?: unknown })?.apply).toBeTypeOf("function");
  });

  it("preserves other Next.js config properties", () => {
    expect(withI18nWorks({ reactStrictMode: true })).toMatchObject({ reactStrictMode: true });
  });

  it("adds the resource pre-loader and runtime alias", () => {
    const nextConfig = withI18nWorks();
    const webpackConfig = nextConfig.webpack?.({ plugins: [] }, context);
    const rules = webpackConfig?.module?.rules;

    expect(Array.isArray(rules)).toBeTruthy();
    expect(rules).toHaveLength(1);
    expect(webpackConfig?.resolve?.alias?.["@i18n-works/runtime"]).toBeTypeOf("string");
  });
});

describe("nextLoader", () => {
  it("restores the resource path and forwards source", () => {
    let result: Buffer | string | undefined;
    const loaderContext = {
      callback: (_error: Error | null, content?: Buffer | string): void => {
        result = content;
      },
      resource: "",
      resourcePath: "/app/page.tsx",
    };

    nextLoader.call(loaderContext, "export default function Page() {}");

    expect(loaderContext.resource).toBe("/app/page.tsx");
    expect(result).toBe("export default function Page() {}");
  });

  it("keeps the existing resource when resourcePath is absent, and forwards source when neither is set", () => {
    const outputs: (Buffer | string | undefined)[] = [];
    const withResource = {
      callback: (_error: Error | null, content?: Buffer | string): void => {
        outputs.push(content);
      },
      resource: "/app/existing.tsx",
    };
    const withoutResource: {
      callback: (error: Error | null, content?: Buffer | string) => void;
      resource?: string;
    } = {
      callback: (_error: Error | null, content?: Buffer | string): void => {
        outputs.push(content);
      },
    };

    nextLoader.call(withResource, "const a = 1;");
    nextLoader.call(withoutResource, "const b = 2;");

    expect(withResource.resource).toBe("/app/existing.tsx");
    expect(withoutResource.resource).toBeUndefined();
    expect(outputs).toStrictEqual(["const a = 1;", "const b = 2;"]);
  });
});

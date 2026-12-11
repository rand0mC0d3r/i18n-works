import i18nWorks from "@i18n-works/bundler-webpack";

import { withI18nWorks } from "../src/index.js";

vi.mock(import("@i18n-works/bundler-webpack"), () => ({
  default: vi.fn<() => { apply: () => void }>((): { apply: () => void } => ({ apply: (): void => undefined })),
}));

const context = {
  buildId: "test",
  dev: false,
  isServer: false,
  webpack: {},
};

describe("withI18nWorks", () => {
  it("adds the webpack plugin to an empty Next.js config", () => {
    const nextConfig = withI18nWorks();
    const webpackConfig = nextConfig.webpack?.({ plugins: [] }, context);

    expect(i18nWorks).toHaveBeenCalledOnce();
    expect(webpackConfig?.plugins).toHaveLength(1);
    expect((webpackConfig?.plugins?.[0] as undefined | { apply?: unknown })?.apply).toBeTypeOf("function");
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
});

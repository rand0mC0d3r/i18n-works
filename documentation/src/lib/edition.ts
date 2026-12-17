import umbrellaPackage from "../../../packages/i18n-works/package.json";

const version = umbrellaPackage.version;
const tag = `v${version}`;

export const LATEST_EDITION = {
  version,
  tag,
  releaseUrl: `https://github.com/rand0mC0d3r/i18n-works/releases/tag/${tag}`,
} as const;

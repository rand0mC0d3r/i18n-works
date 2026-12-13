import rootPackage from "../../../package.json";

const version = rootPackage.version;
const tag = `v${version}`;

export const LATEST_EDITION = {
  version,
  tag,
  releaseUrl: `https://github.com/rand0mC0d3r/i18n-works/releases/tag/${tag}`,
} as const;

export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  include: ["app/**/*.{ts,tsx,js,jsx}"],
  delivery: process.env.I18N_DELIVERY ?? "build",
  failOnMissingProvider: false,
};

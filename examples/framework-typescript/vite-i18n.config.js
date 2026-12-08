export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  delivery: process.env.I18N_DELIVERY ?? "build",
  failOnMissingProvider: false,
};

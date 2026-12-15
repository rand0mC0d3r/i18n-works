import { t } from "virtual:i18n-works";

const bundler = "Parcel 2";

document.getElementById("app").textContent = t("Built with {bundler} and i18n-works", { bundler });
document.getElementById("count").textContent = t("{count} files translated", { count: 3 });

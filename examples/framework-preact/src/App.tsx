import { t } from "virtual:i18n-works";

export function App() {
  return (
    <main>
      <h1>{t("Save")}</h1>
      <p title={t("Save the current document")}>{t("Hello {name}", { name: "Ada" })}</p>
    </main>
  );
}

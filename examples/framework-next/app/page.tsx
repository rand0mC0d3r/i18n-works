import { t, tt } from "virtual:i18n-works";

export default function Home() {
  return (
    <main>
      <h1>{t("Welcome to Next.js")}</h1>
      <p>{tt("{count} files", { count: 3 })}</p>
    </main>
  );
}

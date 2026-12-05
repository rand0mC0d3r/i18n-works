import { createFileRoute } from "@tanstack/react-router";
import { t } from "virtual:i18n-works";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main>
      <h1>{t("Welcome to TanStack Start")}</h1>
      <p>{t("{count} files", { count: 3 })}</p>
    </main>
  );
}

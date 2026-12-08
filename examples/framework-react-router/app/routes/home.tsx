import { t } from "virtual:i18n-works";

import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [{ title: t("Welcome to React Router") }];
}

export default function Home() {
  return (
    <main>
      <h1>{t("Welcome to React Router")}</h1>
      <p>{t("{count} files", { count: 3 })}</p>
    </main>
  );
}

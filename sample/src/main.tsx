import { createRoot } from "react-dom/client";
import { t } from "virtual:i18n-works";

function App() {
  return <h1>{t("Hello React")}</h1>;
}

createRoot(document.getElementById("root")!).render(<App />);

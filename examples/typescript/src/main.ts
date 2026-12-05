import { fileSummary, greeting } from "./messages.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app) {
  app.innerHTML = `<h1>${greeting("Ada")}</h1><p>${fileSummary(3)}</p>`;
}

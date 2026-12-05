import { t } from "virtual:i18n-works";

class GreetingCard extends HTMLElement {
  connectedCallback() {
    const count = Number(this.getAttribute("count") ?? 0);
    this.innerHTML = `
      <h2>${t("Welcome to Web Components")}</h2>
      <p>${t("{count} files", { count })}</p>
    `;
  }
}

customElements.define("greeting-card", GreetingCard);

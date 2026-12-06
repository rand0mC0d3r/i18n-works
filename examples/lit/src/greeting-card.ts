import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import { t } from "virtual:i18n-works";

@customElement("greeting-card")
export class GreetingCard extends LitElement {
  @property({ type: Number }) count = 0;

  render() {
    return html`
      <h2>${t("Welcome to Lit")}</h2>
      <p>${t("{count} files", { count: this.count })}</p>
    `;
  }
}

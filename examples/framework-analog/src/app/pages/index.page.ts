import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { getLocale, locales, setLocale, subscribe, t, tauto, tt } from "virtual:i18n-works";

import { GreetingComponent } from "../components/greeting.component";

@Component({
  imports: [GreetingComponent],
  selector: "app-home",
  template: `
    <main>
      <h1>{{ heading() }}</h1>
      <p>{{ subtitle }}</p>
      <p>{{ t("Hello, {name}", { name: user() }) }}</p>
      <p>{{ itemSummary() }}</p>
      <button [title]="t('Save the current document')" type="button">{{ t("Save") }}</button>
      @if (showNote()) {
        <p>{{ t("Inline conditional text") }}</p>
      }
      <app-greeting />
      <div>
        @for (code of availableLocales; track code) {
          <button type="button" (click)="chooseLocale(code)">{{ code }}</button>
        }
      </div>
    </main>
  `,
})
export default class HomePage {
  protected readonly availableLocales = locales;
  protected readonly locale = signal(getLocale());
  protected readonly count = signal(3);
  protected readonly showNote = signal(true);
  protected readonly subtitle = tauto("AnalogJS localization example", "Page subtitle");
  protected readonly t = t;
  protected readonly user = signal("Ada");

  protected readonly heading = computed(() => {
    this.locale();
    return t("Welcome to Analog");
  });

  protected readonly itemSummary = computed(() => {
    this.locale();
    return tt("{count} items", { count: this.count() });
  });

  public constructor() {
    const unsubscribe = subscribe((next) => this.locale.set(next));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  protected chooseLocale(code: string): void {
    void setLocale(code);
  }
}

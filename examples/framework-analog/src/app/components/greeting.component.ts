import { Component } from "@angular/core";
import { t } from "virtual:i18n-works";

@Component({
  selector: "app-greeting",
  templateUrl: "./greeting.component.html",
})
export class GreetingComponent {
  protected readonly t = t;
}

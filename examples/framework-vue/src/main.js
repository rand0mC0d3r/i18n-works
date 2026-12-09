import { createApp } from "vue";

import App from "./App.vue";

export function start() {
  const target = document.getElementById("root");
  if (!target) throw new Error("Missing #root element");
  createApp(App).mount(target);
}

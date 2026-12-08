import { mount } from "svelte";

import App from "./App.svelte";

export function start() {
  const target = document.getElementById("root");
  if (!target) throw new Error("Missing #root element");
  mount(App, { target });
}

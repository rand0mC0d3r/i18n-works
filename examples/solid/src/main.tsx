import { render } from "solid-js/web";

import { App } from "./App";

export function start() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing #root element");
  render(() => <App />, root);
}

import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { getVersion, subscribe } from "virtual:i18n-works";

import { App } from "./App";
import { Switcher } from "./Switcher";

function Root() {
  // Re-render the whole tree on locale switches and live catalogue updates, so the text read during render updates.
  const [, setVersion] = useState(getVersion());
  useEffect(() => subscribe(() => setVersion(getVersion())), []);
  return (
    <>
      <Switcher />
      <App />
    </>
  );
}

export function start() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing #root element");
  render(<Root />, root);
}

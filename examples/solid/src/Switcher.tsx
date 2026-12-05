import { createMemo, createSignal, onCleanup } from "solid-js";
import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

export function Switcher() {
  const [version, setVersion] = createSignal(getVersion());
  onCleanup(subscribe(() => setVersion(getVersion())));
  const current = createMemo(() => (version(), getLocale()));
  return (
    <select value={current()} onChange={(e) => setLocale(e.currentTarget.value)}>
      {locales.map((code) => (
        <option value={code} translate="no">
          {code}
        </option>
      ))}
    </select>
  );
}

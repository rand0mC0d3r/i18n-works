import { getLocale, locales, setLocale } from "virtual:i18n-works";

export function Switcher() {
  return (
    <select value={getLocale()} onChange={(e) => void setLocale(e.currentTarget.value)}>
      {locales.map((code) => (
        <option key={code} value={code} translate="no">
          {code}
        </option>
      ))}
    </select>
  );
}

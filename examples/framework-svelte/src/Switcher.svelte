<script>
  import { derived, readable } from "svelte/store";
  import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

  const version = readable(getVersion(), (set) => subscribe(() => set(getVersion())));
  const current = derived(version, () => getLocale());
</script>

<select value={$current} onchange={(e) => setLocale(e.currentTarget.value)}>
  {#each locales as code (code)}
    <option value={code} translate="no">{code}</option>
  {/each}
</select>

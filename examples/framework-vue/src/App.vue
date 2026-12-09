<script setup>
import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";
import { onUnmounted, ref } from "vue";

// Bound in the template so Vue re-renders on locale switches and live catalogue updates.
const version = ref(getVersion());
const unsubscribe = subscribe(() => {
  version.value = getVersion();
});
onUnmounted(unsubscribe);

function onChange(event) {
  void setLocale(event.target.value);
}
</script>

<template>
  <main :data-version="version">
    <label>
      <span>{{ t("Language") }}</span>
      <select :value="getLocale()" @change="onChange">
        <option v-for="code in locales" :key="code" :value="code">{{ code }}</option>
      </select>
    </label>
    <h1>{{ t("Save") }}</h1>
    <p :title="t('Save the current document')">{{ t("Hello {name}", { name: "Ada" }) }}</p>
  </main>
</template>

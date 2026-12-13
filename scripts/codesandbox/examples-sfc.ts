import { svelteAdapter } from "@i18n-works/framework-svelte";
import { vueAdapter } from "@i18n-works/framework-vue";

import { REACT_EXAMPLE_STYLES } from "./react-styles";
import {
  ALLOWED_HOSTS_SNIPPET,
  buildCatalogFiles,
  buildHtmlDocument,
  buildI18nConfig,
  buildTasksJson,
  EXAMPLE_LOCALES,
  NODE22_SETUP_SH,
} from "./shared";
import type { GeneratedExample } from "./types";

const SVELTE_INBOX = `<script>
  import { t, tt } from "virtual:i18n-works";

  let { name, count, version } = $props();
  let greeting = $derived.by(() => {
    void version;
    return t("Hello {name}", { name });
  });
  let filesText = $derived.by(() => {
    void version;
    return tt("{count} files", { count });
  });
</script>

<section class="inbox" aria-label={t("Inbox")}>
  <p class="greeting">{greeting}</p>
  <p class="files">{filesText}</p>
</section>
`;

const SVELTE_APP = `<script>
  import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";
  import Inbox from "./Inbox.svelte";

  const LOCALE_LABELS = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };
  let version = $state(getVersion());
  let name = $state("Ada");
  let count = $state(3);
  let saved = $state(false);

  $effect(() => subscribe(() => { version = getVersion(); }));

  let activeLocale = $derived.by(() => { void version; return getLocale(); });
  let eyebrow = $derived.by(() => { void version; return t("Svelte + Vite live example"); });
  let heading = $derived.by(() => { void version; return t("Inbox"); });
  let langLabel = $derived.by(() => { void version; return t("Language"); });
  let nameLabel = $derived.by(() => { void version; return t("Name"); });
  let countLabel = $derived.by(() => { void version; return t("Count"); });
  let saveLabel = $derived.by(() => { void version; return saved ? t("Saved") : t("Save"); });
</script>

<main class="shell">
  <header class="header">
    <div>
      <p class="eyebrow">{eyebrow}</p>
      <h1>{heading}</h1>
    </div>
    <div class="locales" role="group" aria-label={langLabel}>
      {#each locales as code}
        <button
          type="button"
          class={code === activeLocale ? "pill active" : "pill"}
          aria-pressed={code === activeLocale}
          onclick={() => void setLocale(code)}
        >
          <span>{code.toUpperCase()}</span>
          <small>{LOCALE_LABELS[code] ?? code}</small>
        </button>
      {/each}
    </div>
  </header>

  <Inbox name={name || "Ada"} {count} {version} />

  <div class="controls">
    <label class="field">
      <span>{nameLabel}</span>
      <input type="text" bind:value={name} oninput={() => { saved = false; }} />
    </label>

    <div class="field">
      <span>{countLabel}</span>
      <div class="stepper">
        <button type="button" onclick={() => { count = Math.max(0, count - 1); saved = false; }}>-</button>
        <output>{count}</output>
        <button type="button" onclick={() => { count += 1; saved = false; }}>+</button>
      </div>
    </div>

    <button type="button" class="save-btn" onclick={() => { saved = true; }}>{saveLabel}</button>
  </div>
</main>
`;

const SVELTE_MAIN_JS = `import { mount } from "svelte";

import App from "./App.svelte";
import "./styles.css";

mount(App, { target: document.getElementById("root") });
`;

const VUE_INBOX = `<script setup>
import { t, tt } from "virtual:i18n-works";

defineProps({
  count: { required: true, type: Number },
  name: { required: true, type: String },
  version: { required: true, type: Number },
});
</script>

<template>
  <section class="inbox" :data-version="version" :aria-label="t('Inbox')">
    <p class="greeting">{{ t("Hello {name}", { name }) }}</p>
    <p class="files">{{ tt("{count} files", { count }) }}</p>
  </section>
</template>
`;

const VUE_APP = `<script setup>
import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";
import { onUnmounted, ref } from "vue";

import Inbox from "./Inbox.vue";

const LOCALE_LABELS = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };
const version = ref(getVersion());
const name = ref("Ada");
const count = ref(3);
const saved = ref(false);

const unsubscribe = subscribe(() => {
  version.value = getVersion();
});
onUnmounted(unsubscribe);

function chooseLocale(code) {
  void setLocale(code);
}
</script>

<template>
  <main class="shell" :data-version="version">
    <header class="header">
      <div>
        <p class="eyebrow">{{ t("Vue + Vite live example") }}</p>
        <h1>{{ t("Inbox") }}</h1>
      </div>
      <div class="locales" role="group" :aria-label="t('Language')">
        <button
          v-for="code in locales"
          :key="code"
          type="button"
          :class="code === getLocale() ? 'pill active' : 'pill'"
          :aria-pressed="code === getLocale()"
          @click="chooseLocale(code)"
        >
          <span>{{ code.toUpperCase() }}</span>
          <small>{{ LOCALE_LABELS[code] ?? code }}</small>
        </button>
      </div>
    </header>

    <Inbox :name="name || 'Ada'" :count="count" :version="version" />

    <div class="controls">
      <label class="field">
        <span>{{ t("Name") }}</span>
        <input v-model="name" type="text" @input="saved = false" />
      </label>

      <div class="field">
        <span>{{ t("Count") }}</span>
        <div class="stepper">
          <button type="button" @click="count = Math.max(0, count - 1); saved = false">-</button>
          <output>{{ count }}</output>
          <button type="button" @click="count += 1; saved = false">+</button>
        </div>
      </div>

      <button type="button" class="save-btn" @click="saved = true">
        {{ saved ? t("Saved") : t("Save") }}
      </button>
    </div>
  </main>
</template>
`;

const VUE_MAIN_JS = `import { createApp } from "vue";

import App from "./App.vue";
import "./styles.css";

createApp(App).mount("#root");
`;

function viteConfig(importLine: string, pluginsExpr: string): string {
  return `${importLine}
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [${pluginsExpr}],
  server: {
    allowedHosts: ${ALLOWED_HOSTS_SNIPPET},
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
});
`;
}

export async function generateSvelteExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({ "src/App.svelte": SVELTE_APP, "src/Inbox.svelte": SVELTE_INBOX }, [
    svelteAdapter,
  ]);
  const pkg = JSON.stringify(
    {
      dependencies: { "@i18n-works/framework-svelte": `^${version}`, "i18n-works": `^${version}`, svelte: "5.61.0" },
      devDependencies: { "@sveltejs/vite-plugin-svelte": "7.3.3", vite: "8.4.2" },
      name: "i18n-works-svelte-preview",
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  );
  return {
    buildCommand: "npm run build",
    description: "Generated Svelte 5 + Vite example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/Inbox.svelte",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Svelte preview", "/src/main.js"),
      "package.json": `${pkg}\n`,
      "src/App.svelte": SVELTE_APP,
      "src/Inbox.svelte": SVELTE_INBOX,
      "src/main.js": SVELTE_MAIN_JS,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "vite.config.ts": viteConfig('import { svelte } from "@sveltejs/vite-plugin-svelte";', "i18nWorks(), svelte()"),
    },
    key: "svelte",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "svelte", "vite"],
    title: "i18n-works — Svelte + Vite live example",
    version,
  };
}

export async function generateVueExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({ "src/App.vue": VUE_APP, "src/Inbox.vue": VUE_INBOX }, [vueAdapter]);
  const pkg = JSON.stringify(
    {
      dependencies: { "@i18n-works/framework-vue": `^${version}`, "i18n-works": `^${version}`, vue: "3.5.47" },
      devDependencies: { "@vitejs/plugin-vue": "6.1.1", vite: "8.4.2" },
      name: "i18n-works-vue-preview",
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  );
  return {
    buildCommand: "npm run build",
    description: "Generated Vue 3 + Vite example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/Inbox.vue",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Vue preview", "/src/main.js"),
      "package.json": `${pkg}\n`,
      "src/App.vue": VUE_APP,
      "src/Inbox.vue": VUE_INBOX,
      "src/main.js": VUE_MAIN_JS,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "vite.config.ts": viteConfig('import vue from "@vitejs/plugin-vue";', "i18nWorks(), vue()"),
    },
    key: "vue",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "vite", "vue"],
    title: "i18n-works — Vue + Vite live example",
    version,
  };
}

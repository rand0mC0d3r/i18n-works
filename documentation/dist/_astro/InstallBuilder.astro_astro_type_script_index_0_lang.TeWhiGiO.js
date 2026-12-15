var e={npm:{dev:`npm install -D`,prod:`npm install`},pnpm:{dev:`pnpm add -D`,prod:`pnpm add`},yarn:{dev:`yarn add -D`,prod:`yarn add`},bun:{dev:`bun add -d`,prod:`bun add`}};function t(t,n,r){let i=e[t];if(r===`analog`)return{command:`${i.dev} i18n-works @i18n-works/framework-analog`,configFile:`vite.config.ts`,configCode:`import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import i18nWorks from "@i18n-works/framework-analog";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [analog(), angular(), i18nWorks()],
});`,noteHtml:`Extracts TypeScript and Angular inline/external templates, and rewrites compiled output after <code>@analogjs/vite-plugin-angular</code>.`,guideHref:`./getting-started/installation/analog/`,guideLabel:`Open AnalogJS install guide`};if(r===`next`&&n!==`turbopack`)return{command:`${i.prod} i18n-works @i18n-works/framework-next`,configFile:`next.config.mjs`,configCode:`import { withI18nWorks } from "@i18n-works/framework-next";

export default withI18nWorks({
  reactStrictMode: true,
});`,noteHtml:`Uses Next.js 15+ with the webpack bundler (<code>next build --webpack</code>). Pick Turbopack above for Next.js Turbopack builds.`,guideHref:`./getting-started/installation/next/`,guideLabel:`Open Next.js install guide`};let a=[],o=`vite.config.ts`,s=``,c=``,l=`./getting-started/installation/${n}/`,u=`Open ${{vite:`Vite`,esbuild:`esbuild`,rollup:`Rollup`,webpack:`webpack`,rspack:`rspack`,bun:`Bun`,parcel:`Parcel 2`,turbopack:`Turbopack`}[n]} install guide`;return n===`vite`?(a.push(`i18n-works`),c=`Installs the Vite plugin, shared engine, browser runtime, and <code>vite-i18n</code> CLI. Requires Vite 4.4+ and Node.js 22.18+.`,o=`vite.config.ts`,s=`import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});`):n===`esbuild`?(a.push(`@i18n-works/bundler-esbuild`,`esbuild`,`i18n-works`),c=`Requires esbuild 0.17+ and Node.js 22.18+. Includes the shared runtime and <code>vite-i18n</code> CLI via <code>i18n-works</code>.`,o=`build.mjs`,s=`import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  plugins: [i18nWorks()],
});`):n===`rollup`?(a.push(`@i18n-works/bundler-rollup`,`rollup`,`i18n-works`,`@rollup/plugin-node-resolve`),c=`Requires Rollup 4.0+ and Node.js 22.18+. Includes <code>@rollup/plugin-node-resolve</code> to resolve the runtime import.`,o=`rollup.config.mjs`,s=`import i18nWorks from "@i18n-works/bundler-rollup";
import resolve from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.js",
  output: { file: "dist/main.js", format: "es" },
  plugins: [i18nWorks(), resolve()],
};`):n===`webpack`?(a.push(`@i18n-works/bundler-webpack`,`webpack`,`webpack-cli`,`i18n-works`),c=`Requires webpack 5.61+ and Node.js 22.18+. Reads options from plain ESM <code>i18n-works.config.js</code>.`,o=`webpack.config.mjs`,s=`import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  mode: "production",
  entry: "./src/main.js",
  plugins: [i18nWorks()],
};`):n===`rspack`?(a.push(`@i18n-works/bundler-rspack`,`@rspack/core`,`@rspack/cli`,`i18n-works`),c=`Requires rspack 2.0+ and Node.js 22.18+. Uses the same <code>i18n-works.config.js</code> as every other bundler.`,o=`rspack.config.mjs`,s=`import i18nWorks from "@i18n-works/bundler-rspack";

export default {
  mode: "production",
  entry: "./src/main.js",
  plugins: [i18nWorks()],
};`):n===`bun`?(a.push(`@i18n-works/bundler-bun`,`i18n-works`),c=`Requires Bun 1.2.22+ with <code>Bun.build</code>. Bun reads <code>.env.local</code> and TypeScript config files natively.`,o=`build.ts`,s=`import i18nWorks from "@i18n-works/bundler-bun";

await Bun.build({
  entrypoints: ["src/main.js"],
  outdir: "dist",
  plugins: [i18nWorks()],
});`):n===`parcel`?(a.push(`@i18n-works/bundler-parcel`,`parcel`,`i18n-works`),c=`Requires Parcel 2.9+ and Node.js 22.18+. Registers the resolver and transformer in <code>.parcelrc</code>.`,o=`.parcelrc`,s=`{
  "extends": "@parcel/config-default",
  "resolvers": ["./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs", "..."],
  "transformers": {
    "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": [
      "./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs",
      "..."
    ]
  }
}`):n===`turbopack`&&(a.push(`@i18n-works/bundler-turbopack`,`i18n-works`),c=`Requires Next.js 15.3+ (default in Next.js 16) and Node.js 22.18+. Wires Turbopack <code>rules</code> and <code>resolveAlias</code>.`,o=`next.config.mjs`,s=`import i18nWorks from "@i18n-works/bundler-turbopack";

export default {
  turbopack: i18nWorks(),
};`),r===`svelte`?(a.push(`@i18n-works/framework-svelte`),n===`vite`?(o=`vite.config.ts`,s=`import { svelte } from "@sveltejs/vite-plugin-svelte";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), svelte()],
});`,c=`Loads the Svelte 5 adapter automatically for <code>.svelte</code> files. Place <code>i18nWorks()</code> before <code>svelte()</code>.`,l=`./getting-started/installation/svelte/`,u=`Open Svelte install guide`):c+=` Adds the <code>.svelte</code> source adapter (requires Svelte 5.0+).`):r===`vue`?(a.push(`@i18n-works/framework-vue`),n===`vite`?(o=`vite.config.ts`,s=`import vue from "@vitejs/plugin-vue";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), vue()],
});`,c=`Loads the Vue 3 adapter automatically for <code>.vue</code> templates and <code>&lt;script setup&gt;</code>. Place <code>i18nWorks()</code> before <code>vue()</code>.`,l=`./getting-started/installation/vue/`,u=`Open Vue install guide`):c+=` Adds the <code>.vue</code> source adapter (requires Vue 3.0+).`):r===`astro`&&(a.push(`@i18n-works/framework-astro`,`@astrojs/compiler`),n===`vite`?(o=`astro.config.mjs`,s=`import { defineConfig } from "astro/config";
import i18nWorks from "i18n-works";

export default defineConfig({
  vite: {
    plugins: [i18nWorks()],
  },
});`,c=`Astro 7 requires <code>@astrojs/compiler</code> alongside <code>@i18n-works/framework-astro</code>. Build with <code>astro build</code>.`,l=`./getting-started/installation/astro/`,u=`Open Astro install guide`):c+=` Adds the <code>.astro</code> adapter and <code>@astrojs/compiler</code>.`),{command:`${i.dev} ${a.join(` `)}`,configFile:o,configCode:s,noteHtml:c,guideHref:l,guideLabel:u}}var n=new WeakMap,r=``;function i(e,t){let i=e.nextElementSibling,a=n.get(e);a!==void 0&&window.clearTimeout(a),e.removeAttribute(`data-copied`),e.removeAttribute(`data-failed`);let o=t?`Copied`:`Copy failed`;o===r&&(o+=`\xA0`),r=o,i&&(i.textContent=``),e.offsetWidth,e.setAttribute(t?`data-copied`:`data-failed`,``),requestAnimationFrame(()=>{i&&(i.textContent=o)}),n.set(e,window.setTimeout(()=>{e.removeAttribute(`data-copied`),e.removeAttribute(`data-failed`),i&&(i.textContent=``)},2e3))}async function a(e,t){let n=t.innerText.trim();if(n)try{await navigator.clipboard.writeText(n),i(e,!0)}catch{i(e,!1)}}window.__i18nCopyHandlerBound||(window.__i18nCopyHandlerBound=!0,`CommandEvent`in window?document.addEventListener(`command`,e=>{let t=e;t.command===`--copy`&&t.source instanceof HTMLButtonElement&&e.target instanceof HTMLElement&&a(t.source,e.target)},!0):document.addEventListener(`click`,e=>{if(e.defaultPrevented||!(e.target instanceof Element))return;let t=e.target.closest(`button[command="--copy"]`);if(!t)return;let n=t.getAttribute(`commandfor`);if(!n)return;let r=document.getElementById(n);r&&a(t,r)}));var o=class extends HTMLElement{pm=`npm`;bundler=`vite`;framework=`standard`;connectedCallback(){this.addEventListener(`click`,e=>{if(!(e.target instanceof Element))return;let t=e.target.closest(`button.pill-btn`);if(!t)return;let n=t.dataset.group,r=t.dataset.value;n&&r&&(n===`pm`?this.pm=r:n===`bundler`?(this.bundler=r,this.framework===`next`&&this.bundler!==`webpack`&&this.bundler!==`turbopack`&&(this.framework=`standard`),this.bundler===`turbopack`&&(this.framework=`next`),this.framework===`analog`&&this.bundler!==`vite`&&(this.framework=`standard`),this.bundler===`bun`&&(this.pm=`bun`)):n===`framework`&&(this.framework=r,this.framework===`next`&&this.bundler!==`turbopack`?this.bundler=`webpack`:(this.framework===`astro`||this.framework===`analog`)&&(this.bundler=`vite`)),this.render())}),this.render()}render(){this.querySelectorAll(`button.pill-btn[data-group="pm"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.value===this.pm))}),this.querySelectorAll(`button.pill-btn[data-group="bundler"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.value===this.bundler))}),this.querySelectorAll(`button.pill-btn[data-group="framework"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.value===this.framework))});let e=t(this.pm,this.bundler,this.framework),n=this.querySelector(`#ib-command-code`);n&&(n.textContent=e.command);let r=this.querySelector(`[data-role="config-filename"]`);r&&(r.textContent=e.configFile);let i=this.querySelector(`#ib-config-code`);i&&(i.textContent=e.configCode);let a=this.querySelector(`[data-role="note"]`);a&&(a.innerHTML=e.noteHtml);let o=this.querySelector(`[data-role="guide-link"]`);o&&(o.href=e.guideHref);let s=this.querySelector(`[data-role="guide-label"]`);s&&(s.textContent=e.guideLabel)}};customElements.get(`i18n-install-builder`)||customElements.define(`i18n-install-builder`,o);
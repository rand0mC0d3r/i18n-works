import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildI18nConfig, EXAMPLE_LOCALES, previewPathFor, VIRTUAL_TYPES_DTS } from "./shared";
import type { GeneratedExample } from "./types";

const ANALOG_INDEX_PAGE = `import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { getLocale, locales, setLocale, subscribe, t, tt } from "virtual:i18n-works";

const LOCALE_LABELS: Record<string, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
};

@Component({
  selector: "app-home",
  template: \`
    <main class="shell">
      <header class="header">
        <div>
          <p class="eyebrow">{{ eyebrow() }}</p>
          <h1>{{ heading() }}</h1>
        </div>
        <div class="locales" role="group" [attr.aria-label]="languageLabel()">
          @for (code of availableLocales; track code) {
            <button
              type="button"
              [class]="code === locale() ? 'pill active' : 'pill'"
              [attr.aria-pressed]="code === locale()"
              (click)="chooseLocale(code)"
            >
              <span>{{ code.toUpperCase() }}</span>
              <small>{{ labelFor(code) }}</small>
            </button>
          }
        </div>
      </header>

      <section class="inbox" [attr.aria-label]="heading()">
        <p class="greeting">{{ greeting() }}</p>
        <p class="files">{{ filesText() }}</p>
      </section>

      <div class="controls">
        <label class="field">
          <span>{{ nameLabel() }}</span>
          <input type="text" [value]="name()" (input)="onNameInput($event)" />
        </label>

        <div class="field">
          <span>{{ countLabel() }}</span>
          <div class="stepper">
            <button type="button" (click)="decrement()">-</button>
            <output>{{ count() }}</output>
            <button type="button" (click)="increment()">+</button>
          </div>
        </div>

        <button type="button" class="save-btn" (click)="save()">{{ saveLabel() }}</button>
      </div>
    </main>
  \`,
})
export default class HomePage {
  protected readonly availableLocales = locales;
  protected readonly count = signal(3);
  protected readonly locale = signal(getLocale());
  protected readonly name = signal("Ada");
  protected readonly saved = signal(false);

  protected readonly eyebrow = computed(() => { this.locale(); return t("AnalogJS + Vite live example"); });
  protected readonly heading = computed(() => { this.locale(); return t("Inbox"); });
  protected readonly languageLabel = computed(() => { this.locale(); return t("Language"); });
  protected readonly nameLabel = computed(() => { this.locale(); return t("Name"); });
  protected readonly countLabel = computed(() => { this.locale(); return t("Count"); });
  protected readonly greeting = computed(() => { this.locale(); return t("Hello {name}", { name: this.name() || "Ada" }); });
  protected readonly filesText = computed(() => { this.locale(); return tt("{count} files", { count: this.count() }); });
  protected readonly saveLabel = computed(() => { this.locale(); return this.saved() ? t("Saved") : t("Save"); });

  public constructor() {
    const unsubscribe = subscribe((next) => this.locale.set(next));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  protected chooseLocale(code: string): void { void setLocale(code); }
  protected labelFor(code: string): string { return LOCALE_LABELS[code] ?? code; }
  protected onNameInput(event: Event): void { this.name.set((event.target as HTMLInputElement).value); this.saved.set(false); }
  protected decrement(): void { this.count.update((v) => Math.max(0, v - 1)); this.saved.set(false); }
  protected increment(): void { this.count.update((v) => v + 1); this.saved.set(false); }
  protected save(): void { this.saved.set(true); }
}
`;

const ANALOG_TSCONFIG = `${JSON.stringify(
  {
    angularCompilerOptions: {
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    compilerOptions: {
      importHelpers: true,
      lib: ["ESNext", "dom"],
      module: "ESNext",
      moduleResolution: "bundler",
      skipLibCheck: true,
      strict: true,
      target: "ESNext",
    },
    include: ["src/**/*.ts", "src/**/*.d.ts"],
  },
  null,
  2,
)}\n`;

const ANALOG_BASE = previewPathFor("analog");

const ANALOG_VITE_CONFIG = `import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import i18nWorks from "@i18n-works/framework-analog";
import { defineConfig } from "vite";

export default defineConfig({
  base: "${ANALOG_BASE}",
  build: { target: ["es2022"] },
  plugins: [analog({ prerender: { routes: [] }, ssr: false }), angular(), i18nWorks()],
  resolve: { mainFields: ["module"] },
});
`;

function buildAnalogPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "@analogjs/router": "3.1.0",
        "@angular/common": "22.3.3",
        "@angular/compiler": "22.3.3",
        "@angular/core": "22.3.3",
        "@angular/platform-browser": "22.3.3",
        "@angular/platform-server": "22.3.3",
        "@angular/router": "22.3.3",
        "@i18n-works/framework-analog": `^${version}`,
        "i18n-works": `^${version}`,
        rxjs: "7.8.2",
        tslib: "2.8.1",
      },
      devDependencies: {
        "@analogjs/platform": "3.1.0",
        "@analogjs/vite-plugin-angular": "3.1.0",
        "@angular/build": "22.3.1",
        "@angular/compiler-cli": "22.3.3",
        typescript: "6.0.3",
        vite: "8.4.2",
      },
      name: "i18n-works-analog-preview",
      overrides: { vite: "$vite" },
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export function generateAnalogExample(version: string): GeneratedExample {
  return {
    buildCommand: "npm run build",
    description: "Generated AnalogJS + Angular + Vite example running i18n-works with runtime locale switching.",
    entryFile: "src/app/pages/index.page.ts",
    exampleDir: "framework-analog",
    files: {
      "i18n-works.config.js": buildI18nConfig({ offlineProvider: true }),
      "index.html": `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>i18n-works AnalogJS preview</title>\n    <base href="${ANALOG_BASE}" />\n  </head>\n  <body>\n    <app-root></app-root>\n    <script type="module" src="/src/main.ts"></script>\n  </body>\n</html>\n`,
      "package.json": buildAnalogPkg(version),
      "src/app/app.config.ts": `import { provideFileRouter } from "@analogjs/router";\nimport type { ApplicationConfig } from "@angular/core";\nimport { provideBrowserGlobalErrorListeners } from "@angular/core";\n\nexport const appConfig: ApplicationConfig = {\n  providers: [provideBrowserGlobalErrorListeners(), provideFileRouter()],\n};\n`,
      "src/app/app.ts": `import { Component } from "@angular/core";\nimport { RouterOutlet } from "@angular/router";\n\n@Component({ imports: [RouterOutlet], selector: "app-root", template: "<router-outlet />" })\nexport class App {}\n`,
      "src/app/pages/index.page.ts": ANALOG_INDEX_PAGE,
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/main.ts": `import { bootstrapApplication } from "@angular/platform-browser";\nimport { App } from "./app/app";\nimport { appConfig } from "./app/app.config";\nimport "./styles.css";\n\nvoid bootstrapApplication(App, appConfig);\n`,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "src/vite-env.d.ts": `/// <reference types="vite/client" />\n`,
      "tsconfig.app.json": `{\n  "extends": "./tsconfig.json",\n  "compilerOptions": {\n    "outDir": "./out-tsc/app",\n    "rootDir": "./src",\n    "types": []\n  },\n  "files": ["src/main.ts"],\n  "include": ["src/**/*.d.ts", "src/app/pages/**/*.page.ts"]\n}\n`,
      "tsconfig.json": ANALOG_TSCONFIG,
      "vite.config.ts": ANALOG_VITE_CONFIG,
    },
    key: "analog",
    locales: EXAMPLE_LOCALES,
    outDir: "dist",
    previewPath: ANALOG_BASE,
    sourceFiles: ["src/app/pages/index.page.ts", "vite.config.ts", "i18n-works.config.js"],
    title: "i18n-works — AnalogJS + Vite live example",
    version,
  };
}

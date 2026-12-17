import type { TurbopackLoader, TurbopackLoaderCallback, TurbopackLoaderContext } from "./shared.js";

interface IndexModule {
  createTurbopackRuntimeLoader(): TurbopackLoader;
}

const INDEX_ENTRY = "./index.js";
let loaderPromise: Promise<TurbopackLoader> | undefined;

async function loadDelegate(): Promise<TurbopackLoader> {
  loaderPromise ??= (import(INDEX_ENTRY) as Promise<IndexModule>).then((module) =>
    module.createTurbopackRuntimeLoader(),
  );
  return loaderPromise;
}

async function runDelegated(
  context: TurbopackLoaderContext,
  source: Buffer | string,
  finish: TurbopackLoaderCallback,
): Promise<void> {
  try {
    const delegate = await loadDelegate();
    delegate.call(context, source);
  } catch (error: unknown) {
    finish(error instanceof Error ? error : new Error(String(error)));
  }
}

/**
 * CommonJS wrapper required by Turbopack's `loader-runner` (`require.resolve`), delegating to the ESM runtime loader on
 * first invocation so ESM-only `@i18n-works/*` dependencies load natively.
 */
function i18nWorksTurbopackRuntimeLoader(this: TurbopackLoaderContext, source: Buffer | string): void {
  const finish = this.async();
  const context: TurbopackLoaderContext = {
    async: () => finish,
    ...(this.addDependency === undefined ? {} : { addDependency: this.addDependency.bind(this) }),
    ...(this.emitWarning === undefined ? {} : { emitWarning: this.emitWarning.bind(this) }),
    ...(this.resourcePath === undefined ? {} : { resourcePath: this.resourcePath }),
    ...(this.rootContext === undefined ? {} : { rootContext: this.rootContext }),
    ...(this.sourceMap === undefined ? {} : { sourceMap: this.sourceMap }),
  };
  void runDelegated(context, source, finish);
}

export default i18nWorksTurbopackRuntimeLoader;

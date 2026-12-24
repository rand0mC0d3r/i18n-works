import { buildDiagramSvg } from "../../../scripts/docs-photos/template.js";
import type { DiagramSpec } from "../../../scripts/docs-photos/template.js";
import logoSvg from "../assets/i18n-works/logo.svg?raw";

/** Replaces a canonical fallback image with an SVG rendered from the current page's translated diagram data. */
export function renderLocalizedDiagram(element: HTMLElement): void {
  const image = element.querySelector<HTMLImageElement>("img");
  const serializedSpec = element.dataset.diagramSpec;
  if (!image || !serializedSpec) return;

  const render = (): void => {
    if (image.dataset.runtimeDiagram === "true") return;
    const spec = JSON.parse(serializedSpec) as DiagramSpec;
    const svg = buildDiagramSvg(spec, logoSvg);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    image.src = url;
    image.dataset.runtimeDiagram = "true";
  };

  if (image.loading === "eager" || typeof IntersectionObserver === "undefined") {
    render();
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      render();
    },
    { rootMargin: "200px" },
  );
  observer.observe(element);
}

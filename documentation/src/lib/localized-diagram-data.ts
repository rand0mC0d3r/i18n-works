import { collectTranslatableStrings, translateDiagramSpec } from "../../../scripts/docs-photos/i18n.js";
import { ALL_DIAGRAM_SPECS } from "../../../scripts/docs-photos/specs.js";
import type { DiagramSpec } from "../../../scripts/docs-photos/template.js";
import { DIAGRAM_STRINGS } from "./diagram-strings";

const sourceStrings = collectTranslatableStrings(ALL_DIAGRAM_SPECS);
const translations = new Map(sourceStrings.map((source, index) => [source, DIAGRAM_STRINGS[index] ?? source]));
const localizedDiagrams = new Map(
  ALL_DIAGRAM_SPECS.map((spec) => [
    spec.filename,
    translateDiagramSpec(spec, (source) => translations.get(source) ?? source),
  ]),
);

/** Returns the active build locale's diagram data for client-side SVG rendering. */
export function getLocalizedDiagramSpec(filename: string): DiagramSpec | undefined {
  return localizedDiagrams.get(filename);
}

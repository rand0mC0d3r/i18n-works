import { INSTALL_BUNDLER_SPECS } from "./specs-install-bundlers.js";
import { INSTALL_FRAMEWORK_SPECS } from "./specs-install-frameworks.js";
import { ROOT_SPECS_A } from "./specs-root-a.js";
import { ROOT_SPECS_B } from "./specs-root-b.js";
import { ROOT_SPECS_C } from "./specs-root-c.js";
import { ROOT_SPECS_D } from "./specs-root-d.js";
import { ROOT_SPECS_E } from "./specs-root-e.js";
import type { DiagramSpec } from "./template.js";

export const ALL_DIAGRAM_SPECS: readonly DiagramSpec[] = [
  ...ROOT_SPECS_A,
  ...ROOT_SPECS_B,
  ...ROOT_SPECS_C,
  ...ROOT_SPECS_D,
  ...ROOT_SPECS_E,
  ...INSTALL_FRAMEWORK_SPECS,
  ...INSTALL_BUNDLER_SPECS,
];

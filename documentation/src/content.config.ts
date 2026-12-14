import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";

import { DOC_ICON_NAMES } from "./lib/page-icons";

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        icon: z.enum(DOC_ICON_NAMES).optional(),
      }),
    }),
  }),
};

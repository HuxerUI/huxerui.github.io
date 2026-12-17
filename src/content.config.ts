import { defineCollection } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

const localeDirectories = new Set(["zh-cn"]);

export const collections = {
  docs: defineCollection({
    loader: docsLoader({
      generateId: ({ entry }) => {
        const normalized = entry
          .replace(/\\/g, "/")
          .replace(/\.(md|mdx)$/i, "")
          .replace(/(^|\/)index$/, "");
        if (!normalized) {
          return "docs";
        }
        const [first, ...rest] = normalized.split("/");
        if (localeDirectories.has(first)) {
          const suffix = rest.join("/");
          return suffix ? `${first}/docs/${suffix}` : `${first}/docs`;
        }
        return `docs/${normalized}`;
      },
    }),
    schema: docsSchema(),
  }),
};

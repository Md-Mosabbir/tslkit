import type { MetadataRoute } from "next";
import { ITEMS } from "@registry/manifest";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/editor`, changeFrequency: "monthly", priority: 0.9 },
    ...ITEMS.map((i) => ({
      url: `${SITE.url}/c/${i.name}`,
      changeFrequency: "monthly" as const,
      priority: i.category === "lib" ? 0.4 : 0.7,
    })),
  ];
}

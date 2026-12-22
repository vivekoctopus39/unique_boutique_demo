import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getCategories } from "@/lib/categories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const categories = (await getCategories()).filter((c) => c.isVisible).map(({ slug }) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    ...categories,
    {
      url: `${SITE_URL}/new-arrivals`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/track-order`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}

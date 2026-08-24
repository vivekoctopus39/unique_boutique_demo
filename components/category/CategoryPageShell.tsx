import type { Metadata } from "next";
import type { ReactNode } from "react";
import CategoryBanner from "./CategoryBanner";
import JsonLd from "@/components/ui/JsonLd";
import { getByCategory } from "@/data/mockProducts";
import { CATEGORY_META } from "@/data/categories";
import { breadcrumbJsonLd, categoryJsonLd } from "@/lib/seo";
import type { CategorySlug } from "@/types";

/** Builds the per-route metadata for a category, including canonical + OG. */
export function categoryMetadata(slug: CategorySlug): Metadata {
  const meta = CATEGORY_META[slug];
  const url = `/${slug}`;
  const title = `${meta.title} — ${meta.eyebrow}`;

  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description: meta.description,
      images: [{ url: meta.banner, alt: meta.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: meta.description,
      images: [meta.banner],
    },
  };
}

export default function CategoryPageShell({
  slug,
  children,
}: {
  slug: CategorySlug;
  children: ReactNode;
}) {
  const meta = CATEGORY_META[slug];
  const items = getByCategory(slug);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: meta.title, path: `/${slug}` },
        ])}
      />
      <JsonLd data={categoryJsonLd(slug, items)} />

      <CategoryBanner meta={meta} count={items.length} />
      {children}
    </>
  );
}

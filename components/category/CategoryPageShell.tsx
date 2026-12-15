import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import CategoryBanner from "./CategoryBanner";
import JsonLd from "@/components/ui/JsonLd";
import { getCategory } from "@/lib/categories";
import { breadcrumbJsonLd, categoryJsonLd } from "@/lib/seo";
import type { CategorySlug, Product } from "@/types";

/** Builds the per-route metadata for a category, including canonical + OG. */
export async function categoryMetadata(slug: CategorySlug): Promise<Metadata> {
  const meta = await getCategory(slug);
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

export default async function CategoryPageShell({
  slug,
  items,
  children,
}: {
  slug: CategorySlug;
  items: Product[];
  children: ReactNode;
}) {
  const meta = await getCategory(slug);
  // Hidden from the store in the admin Categories page.
  if (!meta.isVisible) notFound();

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: meta.title, path: `/${slug}` },
        ])}
      />
      <JsonLd data={categoryJsonLd(meta, items)} />

      <CategoryBanner meta={meta} count={items.length} />
      {children}
    </>
  );
}

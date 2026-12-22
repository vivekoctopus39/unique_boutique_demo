import { BRAND } from "@/data/site";
import type { CategoryMeta } from "@/data/categories";
import type { Product } from "@/types";
import type { StoreSettings } from "@/lib/settings-defaults";
import { hasRating } from "@/lib/utils";

/**
 * Canonical origin for metadata, sitemap and JSON-LD.
 * Set NEXT_PUBLIC_SITE_URL in the deploy environment before going live.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "https://www.uniqueboutique.in";

export const absoluteUrl = (path = "/"): string =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/* --------------------------- JSON-LD builders --------------------------- */

export function organizationJsonLd(site: Pick<StoreSettings, "phone" | "email" | "instagram" | "facebook" | "youtube">) {
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "@id": `${SITE_URL}/#organization`,
    name: BRAND.name,
    description:
      "Kolkata-born ethnic fashion brand creating handcrafted, designer-inspired lehengas, sarees, suits and occasion wear in inclusive and extended sizes.",
    url: SITE_URL,
    logo: absoluteUrl("/logo.jpeg"),
    image: absoluteUrl("/logo.jpeg"),
    telephone: site.phone,
    email: site.email,
    priceRange: "₹₹₹",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kolkata",
      addressRegion: "West Bengal",
      addressCountry: "IN",
    },
    sameAs: [site.instagram, site.facebook, site.youtube].filter(Boolean),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: BRAND.name,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-IN",
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Product list markup for a category page. */
export function categoryJsonLd(meta: CategoryMeta, products: Product[]) {
  const slug = meta.slug;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${meta.title} — ${BRAND.name}`,
    description: meta.description,
    url: absoluteUrl(`/${slug}`),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.title,
          image: product.image,
          description: product.work
            ? `${product.work} in ${product.fabric}. Colour: ${product.color}.`
            : `${product.fabric}. Colour: ${product.color}.`,
          category: meta.title,
          material: product.fabric,
          color: product.color,
          brand: { "@type": "Brand", name: BRAND.name },
          // Search engines see a rating only where the shop shows one (admin → product form).
          ...(hasRating(product)
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: product.rating,
                  reviewCount: product.reviewCount,
                },
              }
            : {}),
          offers: {
            "@type": "Offer",
            price: product.price,
            priceCurrency: "INR",
            availability: product.preBooking
              ? "https://schema.org/PreOrder"
              : "https://schema.org/InStock",
            url: absoluteUrl(`/${slug}`),
          },
        },
      })),
    },
  };
}

/** Serialises JSON-LD safely for inline injection. */
export const jsonLdScript = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");

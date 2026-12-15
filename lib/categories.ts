import { connection } from "next/server";
import db from "@/lib/db";
import { CATEGORY_META, type CategoryMeta } from "@/data/categories";
import { NAV_ITEMS } from "@/data/site";
import type { CategorySlug, NavItem } from "@/types";

/**
 * Category settings edited in the admin app (name, tagline, banner, order,
 * visibility). The five routes themselves stay fixed; built-in values from
 * data/categories.ts are the fallback if the database can't be reached.
 */
export interface CategorySettings extends CategoryMeta {
  navLabel: string;
  sortOrder: number;
  isVisible: boolean;
}

const DEFAULTS: CategorySettings[] = Object.values(CATEGORY_META).map((meta, index) => ({
  ...meta,
  navLabel: NAV_ITEMS.find((item) => item.href === `/${meta.slug}`)?.label ?? meta.title,
  sortOrder: index,
  isVisible: true,
}));

export async function getCategories(): Promise<CategorySettings[]> {
  await connection();
  try {
    const result = await db.query<{
      slug: CategorySlug;
      nav_label: string;
      title: string;
      eyebrow: string;
      description: string;
      banner_url: string;
      sort_order: number;
      is_visible: boolean;
    }>(
      `SELECT slug, nav_label, title, eyebrow, description, banner_url, sort_order, is_visible
       FROM categories ORDER BY sort_order, slug`,
    );
    if (result.rows.length === 0) return DEFAULTS;
    return result.rows.map((row) => ({
      slug: row.slug,
      navLabel: row.nav_label,
      title: row.title,
      eyebrow: row.eyebrow,
      description: row.description,
      banner: row.banner_url,
      sortOrder: row.sort_order,
      isVisible: row.is_visible,
    }));
  } catch {
    console.error("Loading categories failed; using built-in defaults");
    return DEFAULTS;
  }
}

export async function getCategory(slug: CategorySlug): Promise<CategorySettings> {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) ?? DEFAULTS.find((c) => c.slug === slug)!;
}

/** The static mega-menu items, renamed, reordered and filtered by the admin settings. */
export function buildNavItems(categories: CategorySettings[]): NavItem[] {
  return categories
    .filter((c) => c.isVisible)
    .map((c) => {
      const item = NAV_ITEMS.find((nav) => nav.href === `/${c.slug}`);
      return item ? { ...item, label: c.navLabel } : null;
    })
    .filter((item): item is NavItem => item !== null);
}

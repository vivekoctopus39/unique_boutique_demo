import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";

export const GET = withAdmin(async () => {
  const result = await db.query(
    `SELECT c.*,
            (SELECT COUNT(*) FROM products p WHERE p.category = c.slug)::int AS total_products,
            (SELECT COUNT(*) FROM products p WHERE p.category = c.slug AND p.is_published)::int AS live_products
     FROM categories c
     ORDER BY c.sort_order, c.slug`,
  );
  return NextResponse.json({
    categories: result.rows.map((c) => ({
      slug: c.slug,
      navLabel: c.nav_label,
      title: c.title,
      eyebrow: c.eyebrow,
      description: c.description,
      bannerUrl: c.banner_url,
      sortOrder: c.sort_order,
      isVisible: c.is_visible,
      updatedAt: c.updated_at,
      totalProducts: c.total_products,
      liveProducts: c.live_products,
    })),
  });
});

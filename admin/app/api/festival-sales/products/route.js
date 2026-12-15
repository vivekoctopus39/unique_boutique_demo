import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { OPEN_SALE } from "../_sale.js";

/** Products that can be put on a festival sale, flagged when already in an open one. */
export const GET = withAdmin(async () => {
  const result = await db.query(
    `SELECT p.id, p.title, p.category, p.image_url, p.price, p.is_published,
            EXISTS (
              SELECT 1 FROM festival_sale_products fp
              JOIN festival_sales fs ON fs.id = fp.sale_id
              WHERE fp.product_id = p.id AND ${OPEN_SALE}
            ) AS in_open_sale
     FROM products p
     ORDER BY p.created_at DESC, p.id`,
  );
  return NextResponse.json({
    products: result.rows.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      image: p.image_url,
      price: Number(p.price),
      isPublished: p.is_published,
      inActiveSale: p.in_open_sale,
    })),
  });
});

/**
 * SQL column: the discount of the live festival sale a product (`p`) is in, or NULL.
 * Keep the "live" rule in step with admin/app/api/festival-sales/_sale.js.
 */
export const FESTIVAL_DISCOUNT_SQL = `
  (SELECT fs.discount_percent FROM festival_sale_products fp
     JOIN festival_sales fs ON fs.id = fp.sale_id
    WHERE fp.product_id = p.id AND fs.stopped_at IS NULL
      AND fs.starts_at <= NOW() AND fs.ends_at > NOW()
    ORDER BY fs.discount_percent DESC
    LIMIT 1)`;

/**
 * SQL column: the same live sale as a JSON object `{festival_name, discount_percent, ends_at}`,
 * so the storefront can name the festival and count down to its end.
 */
export const FESTIVAL_SALE_SQL = `
  (SELECT to_jsonb(sale) FROM (
     SELECT fs.festival_name, fs.discount_percent, fs.ends_at
       FROM festival_sale_products fp
       JOIN festival_sales fs ON fs.id = fp.sale_id
      WHERE fp.product_id = p.id AND fs.stopped_at IS NULL
        AND fs.starts_at <= NOW() AND fs.ends_at > NOW()
      ORDER BY fs.discount_percent DESC
      LIMIT 1
   ) AS sale)`;

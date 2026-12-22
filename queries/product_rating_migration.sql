-- =====================================================================
--  Product rating display (idempotent). Run with `npm run db:migrate`.
--  Each product's rating (products.rating) and review count (products.review_count)
--  are typed in by the admin on the product form. This switch lets the admin hide the
--  "★ 4.8 (31)" line on the store for a product without clearing the numbers.
-- =====================================================================

ALTER TABLE products ADD COLUMN IF NOT EXISTS show_rating BOOLEAN NOT NULL DEFAULT TRUE;

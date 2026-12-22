-- =====================================================================
--  Homepage highlights (idempotent). Run with `npm run db:migrate`.
--  Festival sales and exhibitions can be promoted in the band at the very
--  top of the storefront home page; the admin switches each one on or off
--  and can add a short promo line.
-- =====================================================================

ALTER TABLE festival_sales ADD COLUMN IF NOT EXISTS show_on_home BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE festival_sales ADD COLUMN IF NOT EXISTS home_tagline TEXT    NOT NULL DEFAULT '';

ALTER TABLE exhibitions    ADD COLUMN IF NOT EXISTS show_on_home BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE exhibitions    ADD COLUMN IF NOT EXISTS home_tagline TEXT    NOT NULL DEFAULT '';

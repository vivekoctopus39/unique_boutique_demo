-- =====================================================================
--  Product hover videos (idempotent). Run with `npm run db:migrate`.
--  Short clips uploaded from the admin app, stored in the database like
--  product_images so both apps can serve them at /api/videos/:id.
--  products.hover_video_url already exists (products_migration.sql).
-- =====================================================================

CREATE TABLE IF NOT EXISTS product_videos (
    id          BIGSERIAL PRIMARY KEY,
    mime        TEXT        NOT NULL CHECK (mime IN ('video/mp4', 'video/webm')),
    data        BYTEA       NOT NULL,
    byte_size   INTEGER     NOT NULL CHECK (byte_size > 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

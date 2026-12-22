-- =====================================================================
--  Product showcase videos (idempotent). Run with `npm run db:migrate`.
--  Vertical clips shown in the home page "Product Showcase" carousel,
--  just before the live-shopping section. Managed on the admin
--  Showcase Videos page; the clips themselves live in product_videos
--  (videos_migration.sql) and are served at /api/videos/:id.
-- =====================================================================

CREATE TABLE IF NOT EXISTS showcase_videos (
    id            BIGSERIAL PRIMARY KEY,
    title         TEXT        NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
    video_url     TEXT        NOT NULL,
    poster_url    TEXT        NOT NULL DEFAULT '',             -- optional cover image
    product_id    TEXT        REFERENCES products (id) ON DELETE SET NULL,
    position      INTEGER     NOT NULL DEFAULT 0,              -- lower shows first
    is_published  BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_showcase_videos_order ON showcase_videos (position, id) WHERE is_published;

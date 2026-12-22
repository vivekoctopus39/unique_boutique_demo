-- =====================================================================
--  Category settings + newsletter subscribers (idempotent).
--  Run with `npm run db:migrate`; `npm run db:seed` fills categories
--  from data/categories.ts.
-- =====================================================================

-- The five storefront categories are fixed routes; admins edit how they read.
CREATE TABLE IF NOT EXISTS categories (
    slug        TEXT PRIMARY KEY
        CHECK (slug IN ('saree', 'suits', 'premium-design-collection', 'indo-western', 'lehenga')),
    nav_label   TEXT        NOT NULL,           -- short label in the menu, e.g. "Saree"
    title       TEXT        NOT NULL,           -- page heading, e.g. "Sarees"
    eyebrow     TEXT        NOT NULL DEFAULT '',
    description TEXT        NOT NULL DEFAULT '',
    banner_url  TEXT        NOT NULL,
    sort_order  INTEGER     NOT NULL DEFAULT 0,
    is_visible  BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The lehenga category once was spelt 'lahanga': move an existing row over.
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_slug_check;
DELETE FROM categories WHERE slug = 'lahanga' AND EXISTS (SELECT 1 FROM categories WHERE slug = 'lehenga');
UPDATE categories SET slug = 'lehenga' WHERE slug = 'lahanga';
UPDATE categories SET nav_label = 'Lehenga' WHERE slug = 'lehenga' AND nav_label = 'Lahanga';
UPDATE categories SET title = 'Lehenga' WHERE slug = 'lehenga' AND title = 'Lahanga';
ALTER TABLE categories ADD CONSTRAINT categories_slug_check
    CHECK (slug IN ('saree', 'suits', 'premium-design-collection', 'indo-western', 'lehenga'));

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id               BIGSERIAL PRIMARY KEY,
    email            CITEXT      NOT NULL UNIQUE,
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    source           TEXT        NOT NULL DEFAULT 'footer',   -- footer | admin
    subscribed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unsubscribed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_newsletter_active ON newsletter_subscribers (is_active, subscribed_at DESC);

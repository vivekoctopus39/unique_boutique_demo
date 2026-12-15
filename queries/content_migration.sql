-- =====================================================================
--  Category settings + newsletter subscribers (idempotent).
--  Run with `npm run db:migrate`; `npm run db:seed` fills categories
--  from data/categories.ts.
-- =====================================================================

-- The five storefront categories are fixed routes; admins edit how they read.
CREATE TABLE IF NOT EXISTS categories (
    slug        TEXT PRIMARY KEY
        CHECK (slug IN ('saree', 'suits', 'premium-design-collection', 'indo-western', 'lahanga')),
    nav_label   TEXT        NOT NULL,           -- short label in the menu, e.g. "Saree"
    title       TEXT        NOT NULL,           -- page heading, e.g. "Sarees"
    eyebrow     TEXT        NOT NULL DEFAULT '',
    description TEXT        NOT NULL DEFAULT '',
    banner_url  TEXT        NOT NULL,
    sort_order  INTEGER     NOT NULL DEFAULT 0,
    is_visible  BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id               BIGSERIAL PRIMARY KEY,
    email            CITEXT      NOT NULL UNIQUE,
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    source           TEXT        NOT NULL DEFAULT 'footer',   -- footer | admin
    subscribed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unsubscribed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_newsletter_active ON newsletter_subscribers (is_active, subscribed_at DESC);

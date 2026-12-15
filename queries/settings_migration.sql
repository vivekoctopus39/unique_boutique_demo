-- =====================================================================
--  Exhibitions + store settings (idempotent). Run with `npm run db:migrate`;
--  `npm run db:seed` imports the starter exhibitions from data/exhibitions.ts.
-- =====================================================================

-- Upcoming vs past is derived from end_date, so nothing needs flipping by hand.
CREATE TABLE IF NOT EXISTS exhibitions (
    id            BIGSERIAL PRIMARY KEY,
    city          TEXT        NOT NULL,          -- card headline, e.g. "Noida"
    state         TEXT        NOT NULL,
    venue         TEXT        NOT NULL,
    area          TEXT        NOT NULL DEFAULT '',
    start_date    DATE        NOT NULL,
    end_date      DATE        NOT NULL,
    timing        TEXT        NOT NULL DEFAULT '',
    image_url     TEXT        NOT NULL,
    is_published  BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT exhibition_dates_ordered CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_exhibitions_dates ON exhibitions (end_date DESC) WHERE is_published;

-- One row of store-wide settings, edited on the admin Settings page.
CREATE TABLE IF NOT EXISTS store_settings (
    id                       BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
    phone                    TEXT          NOT NULL,
    whatsapp                 TEXT          NOT NULL,
    email                    TEXT          NOT NULL,
    address                  TEXT          NOT NULL,
    instagram                TEXT          NOT NULL DEFAULT '',
    instagram_handle         TEXT          NOT NULL DEFAULT '',
    facebook                 TEXT          NOT NULL DEFAULT '',
    facebook_live            TEXT          NOT NULL DEFAULT '',
    youtube                  TEXT          NOT NULL DEFAULT '',
    free_shipping_threshold  NUMERIC(10,2) NOT NULL DEFAULT 4999 CHECK (free_shipping_threshold >= 0),
    shipping_fee             NUMERIC(10,2) NOT NULL DEFAULT 149  CHECK (shipping_fee >= 0),
    delivery_days            INTEGER       NOT NULL DEFAULT 7    CHECK (delivery_days BETWEEN 1 AND 90),
    low_stock_threshold      INTEGER       NOT NULL DEFAULT 3    CHECK (low_stock_threshold BETWEEN 0 AND 1000),
    updated_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Starting values = what the storefront showed before (data/site.ts, lib/pricing.ts).
INSERT INTO store_settings
    (id, phone, whatsapp, email, address, instagram, instagram_handle, facebook, facebook_live, youtube)
VALUES
    (TRUE, '+91 91634 74500', '+91 91634 74500', 'care@uniqueboutique.in', 'Kolkata, West Bengal, India',
     'https://instagram.com/uniqueboutique', '@uniqueboutique', 'https://facebook.com/uniqueboutique',
     'https://facebook.com/uniqueboutique/live', 'https://youtube.com/@uniqueboutique')
ON CONFLICT (id) DO NOTHING;

-- Link to the current / latest Facebook Live video. When set, the home page plays it in place.
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS facebook_live_video TEXT NOT NULL DEFAULT '';

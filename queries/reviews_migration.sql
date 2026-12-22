-- =====================================================================
--  Customer reviews (idempotent). Run with `npm run db:migrate`.
--  Only admins write reviews (admin app → Reviews); the storefront reads
--  the published ones for the home page "Customer Reviews" section.
-- =====================================================================

CREATE TABLE IF NOT EXISTS reviews (
    id             BIGSERIAL PRIMARY KEY,
    customer_name  TEXT        NOT NULL,
    location       TEXT        NOT NULL DEFAULT '',          -- e.g. "Kolkata"
    rating         SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body           TEXT        NOT NULL,
    image_url      TEXT        NOT NULL DEFAULT '',          -- optional customer photo
    review_date    DATE        NOT NULL DEFAULT CURRENT_DATE,
    is_published   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_published ON reviews (review_date DESC, id DESC) WHERE is_published;

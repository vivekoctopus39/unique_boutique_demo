-- =====================================================================
--  Festival sales (idempotent). Managed from the admin Festival Sales page;
--  the storefront and order API apply the discount while a sale is live.
--  A sale is live when stopped_at IS NULL AND starts_at <= NOW() < ends_at.
-- =====================================================================

CREATE TABLE IF NOT EXISTS festival_sales (
    id                BIGSERIAL PRIMARY KEY,
    festival_name     TEXT          NOT NULL CHECK (char_length(festival_name) BETWEEN 2 AND 120),
    discount_percent  NUMERIC(5, 2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
    starts_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    ends_at           TIMESTAMPTZ   NOT NULL,
    stopped_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS festival_sale_products (
    sale_id     BIGINT NOT NULL REFERENCES festival_sales (id) ON DELETE CASCADE,
    product_id  TEXT   NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    PRIMARY KEY (sale_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_festival_sale_products_product ON festival_sale_products (product_id);

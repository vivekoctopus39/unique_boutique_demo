-- =====================================================================
--  Orders + tracking (idempotent). Run with `npm run db:migrate`.
--  Products still live in `data/mockProducts.ts`, so order_items keeps
--  the mock product id as TEXT plus a snapshot of title/price/image.
-- =====================================================================

CREATE TABLE IF NOT EXISTS orders (
    id                  BIGSERIAL PRIMARY KEY,
    reference           TEXT           NOT NULL UNIQUE,      -- e.g. 'UB-261212-K7Q2XM'
    customer_id         BIGINT         NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
    status              TEXT           NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'packed', 'shipped', 'out_for_delivery',
                          'delivered', 'cancelled')),

    -- Contact + shipping snapshot at the time of purchase
    contact_name        TEXT           NOT NULL,
    contact_email       CITEXT         NOT NULL,
    contact_phone       TEXT           NOT NULL,
    ship_line1          TEXT           NOT NULL,
    ship_line2          TEXT,
    ship_city           TEXT           NOT NULL,
    ship_state          TEXT           NOT NULL,
    ship_postal_code    TEXT           NOT NULL,
    ship_country        TEXT           NOT NULL DEFAULT 'IN',

    subtotal            NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee        NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    total               NUMERIC(12, 2) NOT NULL CHECK (total >= 0),

    courier             TEXT,
    awb                 TEXT,
    estimated_delivery  DATE,
    placed_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer  ON orders (customer_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status    ON orders (status);

CREATE TABLE IF NOT EXISTS order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id  TEXT           NOT NULL,
    title       TEXT           NOT NULL,
    size_label  TEXT           NOT NULL,
    unit_price  NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    quantity    INTEGER        NOT NULL CHECK (quantity > 0),
    image_url   TEXT
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);

CREATE TABLE IF NOT EXISTS order_tracking_events (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    status      TEXT        NOT NULL,
    label       TEXT        NOT NULL,
    description TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracking_order ON order_tracking_events (order_id, occurred_at);

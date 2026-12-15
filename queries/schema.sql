-- =====================================================================
--  Unique Boutique — proposed relational schema (PostgreSQL dialect)
--
--  REFERENCE ONLY. Nothing in this folder is executed by the app.
--  The storefront currently runs entirely on static mock data in
--  `data/mockProducts.ts`. Keep this file in sync with `types/index.ts`
--  so the eventual backend phase has a head start.
-- =====================================================================

-- ---------------------------------------------------------------------
--  Enumerations
-- ---------------------------------------------------------------------
CREATE TYPE category_slug AS ENUM (
    'saree',
    'suits',
    'premium-design-collection',
    'indo-western',
    'lahanga'
);

CREATE TYPE suit_subtype AS ENUM (
    '3-piece-set',
    '2-piece-set',
    'co-ord-set',
    'kurtis'
);

CREATE TYPE product_badge AS ENUM (
    'New',
    'Bestseller',
    'Limited Edition',
    'Exclusive',
    'Handcrafted'
);

CREATE TYPE order_status AS ENUM (
    'pending',
    'confirmed',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'returned'
);

CREATE TYPE exhibition_format AS ENUM (
    'pop_up_store',
    'trunk_show',
    'bridal_preview',
    'made_to_measure_consultation'
);

-- ---------------------------------------------------------------------
--  Catalogue
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id            BIGSERIAL PRIMARY KEY,
    slug          category_slug NOT NULL UNIQUE,
    title         TEXT          NOT NULL,
    eyebrow       TEXT,
    description   TEXT,
    banner_url    TEXT,
    sort_order    INTEGER       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    id             BIGSERIAL PRIMARY KEY,
    sku            TEXT           NOT NULL UNIQUE,
    slug           TEXT           NOT NULL UNIQUE,
    title          TEXT           NOT NULL,
    category_id    BIGINT         NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    subcategory    suit_subtype,                     -- only meaningful for 'suits'
    price          NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    mrp            NUMERIC(10, 2) CHECK (mrp IS NULL OR mrp >= price),
    fabric         TEXT           NOT NULL,
    color          TEXT           NOT NULL,
    work           TEXT           NOT NULL,
    badge          product_badge,
    rating         NUMERIC(2, 1)  NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
    review_count   INTEGER        NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    is_new_arrival BOOLEAN        NOT NULL DEFAULT FALSE,
    is_exclusive   BOOLEAN        NOT NULL DEFAULT FALSE,
    on_sale        BOOLEAN        NOT NULL DEFAULT FALSE,
    sale_ends_at   TIMESTAMPTZ,
    is_published   BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    -- A subcategory only applies to the suits tree.
    CONSTRAINT subcategory_only_for_suits CHECK (
        subcategory IS NULL
        OR category_id IN (SELECT id FROM categories WHERE slug = 'suits')
    )
);

CREATE INDEX idx_products_category      ON products (category_id);
CREATE INDEX idx_products_subcategory   ON products (subcategory) WHERE subcategory IS NOT NULL;
CREATE INDEX idx_products_price         ON products (price);
CREATE INDEX idx_products_new_arrival   ON products (is_new_arrival) WHERE is_new_arrival;
CREATE INDEX idx_products_on_sale       ON products (on_sale) WHERE on_sale;
CREATE INDEX idx_products_created_at    ON products (created_at DESC);

CREATE TABLE product_images (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT  NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    url         TEXT    NOT NULL,
    alt_text    TEXT,
    is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
    position    INTEGER NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX idx_one_primary_image
    ON product_images (product_id) WHERE is_primary;

CREATE TABLE product_sizes (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT  NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    label       TEXT    NOT NULL,        -- 'S', 'M', 'Free Size', 'Made to Measure'
    stock_qty   INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    position    INTEGER NOT NULL DEFAULT 0,

    UNIQUE (product_id, label)
);

-- Make-to-order pieces available for pre-booking.
CREATE TABLE product_prebookings (
    product_id        BIGINT PRIMARY KEY REFERENCES products (id) ON DELETE CASCADE,
    deposit_amount    NUMERIC(10, 2) NOT NULL CHECK (deposit_amount >= 0),
    expected_delivery TEXT           NOT NULL,   -- e.g. '4–6 weeks'
    slots_total       INTEGER        NOT NULL CHECK (slots_total >= 0),
    slots_left        INTEGER        NOT NULL CHECK (slots_left >= 0),
    note              TEXT,

    CONSTRAINT slots_left_within_total CHECK (slots_left <= slots_total)
);

-- ---------------------------------------------------------------------
--  Customers, cart and wishlist
-- ---------------------------------------------------------------------
CREATE TABLE customers (
    id            BIGSERIAL PRIMARY KEY,
    full_name     TEXT        NOT NULL,
    email         CITEXT      NOT NULL UNIQUE,
    phone         TEXT        UNIQUE,
    password_hash TEXT,                    -- NULL for OTP-only accounts
    is_verified   BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE addresses (
    id           BIGSERIAL PRIMARY KEY,
    customer_id  BIGINT  NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    line1        TEXT    NOT NULL,
    line2        TEXT,
    city         TEXT    NOT NULL,
    state        TEXT    NOT NULL,
    postal_code  TEXT    NOT NULL,
    country      TEXT    NOT NULL DEFAULT 'IN',
    is_default   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE carts (
    id           BIGSERIAL PRIMARY KEY,
    customer_id  BIGINT      REFERENCES customers (id) ON DELETE CASCADE,
    session_key  TEXT,                     -- guest carts
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT cart_owner_present CHECK (
        customer_id IS NOT NULL OR session_key IS NOT NULL
    )
);

CREATE TABLE cart_items (
    id          BIGSERIAL PRIMARY KEY,
    cart_id     BIGINT  NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
    product_id  BIGINT  NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    size_label  TEXT    NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),

    UNIQUE (cart_id, product_id, size_label)
);

CREATE TABLE wishlist_items (
    customer_id BIGINT      NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    product_id  BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (customer_id, product_id)
);

-- ---------------------------------------------------------------------
--  Orders and tracking
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    id                 BIGSERIAL PRIMARY KEY,
    reference          TEXT           NOT NULL UNIQUE,   -- 'UB-2026-84120'
    customer_id        BIGINT         REFERENCES customers (id) ON DELETE SET NULL,
    shipping_address_id BIGINT        REFERENCES addresses (id) ON DELETE SET NULL,
    status             order_status   NOT NULL DEFAULT 'pending',
    subtotal           NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee       NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total              NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    is_prebooking      BOOLEAN        NOT NULL DEFAULT FALSE,
    deposit_paid       NUMERIC(10, 2) NOT NULL DEFAULT 0,
    courier            TEXT,
    awb                TEXT,
    estimated_delivery DATE,
    placed_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_customer  ON orders (customer_id);
CREATE INDEX idx_orders_status    ON orders (status);
CREATE INDEX idx_orders_placed_at ON orders (placed_at DESC);

CREATE TABLE order_items (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id   BIGINT         REFERENCES products (id) ON DELETE SET NULL,
    title        TEXT           NOT NULL,   -- snapshot at purchase time
    size_label   TEXT           NOT NULL,
    unit_price   NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    quantity     INTEGER        NOT NULL CHECK (quantity > 0),
    image_url    TEXT
);

CREATE TABLE order_tracking_events (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT       NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    label       TEXT         NOT NULL,
    description TEXT,
    status      order_status NOT NULL,
    occurred_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    position    INTEGER      NOT NULL DEFAULT 0
);

CREATE INDEX idx_tracking_order ON order_tracking_events (order_id, position);

-- ---------------------------------------------------------------------
--  Marketing: exhibitions, newsletter, live shopping
-- ---------------------------------------------------------------------
CREATE TABLE states (
    code       CHAR(2) PRIMARY KEY,
    name       TEXT    NOT NULL UNIQUE,
    vote_count INTEGER NOT NULL DEFAULT 0 CHECK (vote_count >= 0)
);

CREATE TABLE exhibitions (
    id          BIGSERIAL PRIMARY KEY,
    state_code  CHAR(2)           NOT NULL REFERENCES states (code) ON DELETE CASCADE,
    city        TEXT              NOT NULL,
    venue       TEXT,
    format      exhibition_format NOT NULL,
    starts_on   DATE              NOT NULL,
    ends_on     DATE              NOT NULL,
    is_public   BOOLEAN           NOT NULL DEFAULT TRUE,

    CONSTRAINT exhibition_dates_ordered CHECK (ends_on >= starts_on)
);

CREATE TABLE exhibition_interests (
    id             BIGSERIAL PRIMARY KEY,
    state_code     CHAR(2)           NOT NULL REFERENCES states (code) ON DELETE CASCADE,
    full_name      TEXT              NOT NULL,
    city           TEXT              NOT NULL,
    phone          TEXT              NOT NULL,
    email          CITEXT            NOT NULL,
    preferred_format exhibition_format NOT NULL,
    created_at     TIMESTAMPTZ       NOT NULL DEFAULT NOW(),

    -- One registration per person per state.
    UNIQUE (state_code, email)
);

CREATE INDEX idx_interest_state ON exhibition_interests (state_code);

CREATE TABLE newsletter_subscribers (
    id            BIGSERIAL PRIMARY KEY,
    email         CITEXT      NOT NULL UNIQUE,
    is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE live_streams (
    id             BIGSERIAL PRIMARY KEY,
    title          TEXT        NOT NULL,
    platform       TEXT        NOT NULL DEFAULT 'facebook',
    stream_url     TEXT        NOT NULL,
    thumbnail_url  TEXT,
    scheduled_for  TIMESTAMPTZ,
    duration_secs  INTEGER,
    is_live        BOOLEAN     NOT NULL DEFAULT FALSE,
    is_replay      BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE instagram_posts (
    id          BIGSERIAL PRIMARY KEY,
    external_id TEXT        NOT NULL UNIQUE,
    image_url   TEXT        NOT NULL,
    caption     TEXT,
    permalink   TEXT        NOT NULL,
    likes       INTEGER     NOT NULL DEFAULT 0,
    comments    INTEGER     NOT NULL DEFAULT 0,
    posted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

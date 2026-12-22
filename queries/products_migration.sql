-- =====================================================================
--  Catalogue in the database (idempotent). Run with `npm run db:migrate`,
--  then `npm run db:seed-products` once to import data/mockProducts.ts.
--  Managed from the admin app in `admin/`; read by the storefront.
-- =====================================================================

CREATE TABLE IF NOT EXISTS products (
    id                  TEXT PRIMARY KEY,                  -- 'sar-001', 'sar-k3x9q2'
    slug                TEXT           NOT NULL UNIQUE,
    title               TEXT           NOT NULL,
    category            TEXT           NOT NULL
        CHECK (category IN ('saree', 'suits', 'premium-design-collection', 'indo-western', 'lehenga')),
    subcategory         TEXT,                              -- checked by products_subcategory_check below
    premium_line        TEXT
        CHECK (premium_line IS NULL OR premium_line IN ('saree', 'suits', 'indo-western', 'lehenga')),
    price               NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    mrp                 NUMERIC(10, 2) CHECK (mrp IS NULL OR mrp >= price),
    image_url           TEXT           NOT NULL,
    hover_image_url     TEXT,
    hover_video_url     TEXT,
    fabric              TEXT           NOT NULL,
    color               TEXT           NOT NULL,
    work                TEXT           NOT NULL,
    badge               TEXT
        CHECK (badge IS NULL OR badge IN ('New', 'Bestseller', 'Limited Edition', 'Exclusive', 'Handcrafted')),
    rating              NUMERIC(2, 1)  NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
    review_count        INTEGER        NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    is_new_arrival      BOOLEAN        NOT NULL DEFAULT FALSE,
    is_exclusive        BOOLEAN        NOT NULL DEFAULT FALSE,
    on_sale             BOOLEAN        NOT NULL DEFAULT FALSE,
    sale_ends_at        TIMESTAMPTZ,
    prebook_deposit     NUMERIC(10, 2) CHECK (prebook_deposit IS NULL OR prebook_deposit >= 0),
    prebook_delivery    TEXT,
    prebook_slots_left  INTEGER        CHECK (prebook_slots_left IS NULL OR prebook_slots_left >= 0),
    prebook_note        TEXT,
    is_published        BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- The category once was spelt 'lahanga'. Lift the checks, move existing rows
-- to 'lehenga', then put the checks back with the new spelling.
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_subcategory_check;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_premium_line_check;
UPDATE products SET category = 'lehenga' WHERE category = 'lahanga';
UPDATE products SET premium_line = 'lehenga' WHERE premium_line = 'lahanga';
ALTER TABLE products ADD CONSTRAINT products_category_check
    CHECK (category IN ('saree', 'suits', 'premium-design-collection', 'indo-western', 'lehenga'));
ALTER TABLE products ADD CONSTRAINT products_premium_line_check
    CHECK (premium_line IS NULL OR premium_line IN ('saree', 'suits', 'indo-western', 'lehenga'));

-- Sections ("subcategory") for suits, saree, indo western and lehenga. Replaces
-- the original suits-only check on existing databases. Keep in step with
-- admin/lib/catalog.js (SUBCATEGORIES) and data/mockProducts.ts.
ALTER TABLE products ADD CONSTRAINT products_subcategory_check CHECK (
    subcategory IS NULL
    OR (category = 'suits'        AND subcategory IN ('3-piece-set', '2-piece-set', 'co-ord-set', 'kurtis'))
    OR (category = 'saree'        AND subcategory IN ('kanjivaram-silk', 'banarasi-katan', 'chanderi-cotton', 'organza-tissue', 'bridal-sarees'))
    OR (category = 'indo-western' AND subcategory IN ('cape-drape-sets', 'dhoti-jumpsuits', 'pre-draped-sarees', 'sharara-sets'))
    OR (category = 'lehenga'      AND subcategory IN ('bridal-lehengas', 'sangeet-mehendi', 'reception-edit', 'heirloom-lehengas'))
);

CREATE INDEX IF NOT EXISTS idx_products_category  ON products (category) WHERE is_published;
CREATE INDEX IF NOT EXISTS idx_products_created   ON products (created_at DESC);

-- stock_qty NULL = made to order (no stock limit)
CREATE TABLE IF NOT EXISTS product_sizes (
    product_id  TEXT    NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    label       TEXT    NOT NULL,
    stock_qty   INTEGER CHECK (stock_qty IS NULL OR stock_qty >= 0),
    position    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, label)
);
-- NULL price = use the product's base price (rows created before per-size pricing)
ALTER TABLE product_sizes ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2) CHECK (price IS NULL OR price >= 0);

-- Uploaded photos live in the database so both apps can serve /api/images/:id
CREATE TABLE IF NOT EXISTS product_images (
    id          BIGSERIAL PRIMARY KEY,
    mime        TEXT        NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
    data        BYTEA       NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE product_images DROP CONSTRAINT IF EXISTS product_images_mime_check;
ALTER TABLE product_images ADD CONSTRAINT product_images_mime_check
    CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif'));

-- Admin access and account deactivation
ALTER TABLE customers ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_role_check') THEN
        ALTER TABLE customers ADD CONSTRAINT customers_role_check CHECK (role IN ('customer', 'admin'));
    END IF;
END $$;

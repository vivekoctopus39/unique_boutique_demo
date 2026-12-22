-- =====================================================================
--  Custom Tailor-Fit special orders (idempotent). Run with `npm run db:migrate`.
--
--  1. A logged-in customer picks "Custom Tailor-Fit" on a product and sends
--     measurements + contact/delivery details  → status 'pending'.
--     No order or payment exists yet.
--  2. The admin (Tailor-Fit Requests page) approves with a final price,
--     rejects, or asks for corrections ('changes_requested'; the customer
--     edits and resubmits → back to 'pending').
--  3. An approved request can be checked out once → 'ordered'; the order
--     item keeps a snapshot of the measurements. If an online payment is
--     abandoned the request goes back to 'approved'.
-- =====================================================================

CREATE TABLE IF NOT EXISTS tailor_fit_requests (
    id                BIGSERIAL PRIMARY KEY,
    reference         TEXT           NOT NULL UNIQUE,            -- e.g. 'TF-261217-K7Q2'
    customer_id       BIGINT         NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
    product_id        TEXT           REFERENCES products (id) ON DELETE SET NULL,
    -- Snapshot of the product when the request was made
    product_title     TEXT           NOT NULL,
    product_image     TEXT           NOT NULL DEFAULT '',
    base_price        NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),

    unit              TEXT           NOT NULL CHECK (unit IN ('in', 'cm')),
    measurements      JSONB          NOT NULL,                   -- { "bust": 34, "waist": 28, ... }
    instructions      TEXT           NOT NULL DEFAULT '',

    contact_name      TEXT           NOT NULL,
    contact_phone     TEXT           NOT NULL,
    contact_email     CITEXT         NOT NULL,
    ship_line1        TEXT           NOT NULL,
    ship_line2        TEXT           NOT NULL DEFAULT '',
    ship_landmark     TEXT           NOT NULL DEFAULT '',
    ship_city         TEXT           NOT NULL,
    ship_state        TEXT           NOT NULL,
    ship_postal_code  TEXT           NOT NULL,

    status            TEXT           NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'changes_requested', 'approved', 'rejected', 'ordered', 'cancelled')),
    approved_price    NUMERIC(10, 2) CHECK (approved_price IS NULL OR approved_price >= 0),
    admin_note        TEXT           NOT NULL DEFAULT '',
    reviewed_at       TIMESTAMPTZ,
    order_id          BIGINT         REFERENCES orders (id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CHECK (status <> 'approved' OR approved_price IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_tailor_fit_customer ON tailor_fit_requests (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tailor_fit_status   ON tailor_fit_requests (status, created_at DESC);

-- The order line for a tailor-fit piece points back at its request and keeps
-- the approved measurements, even if the request is edited later.
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS tailor_fit_request_id BIGINT
    REFERENCES tailor_fit_requests (id) ON DELETE SET NULL;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS tailor_fit JSONB;   -- { reference, unit, measurements, instructions }

-- Per product: does the pop-up offer "Custom Tailor-Fit"? Set on the admin product form.
-- Starts off for sarees (incl. premium sarees, which are draped, not stitched) and on for the rest.
ALTER TABLE products ADD COLUMN IF NOT EXISTS offers_tailor_fit BOOLEAN;
UPDATE products SET offers_tailor_fit = NOT (category = 'saree' OR COALESCE(premium_line, '') = 'saree')
WHERE offers_tailor_fit IS NULL;
ALTER TABLE products ALTER COLUMN offers_tailor_fit SET DEFAULT TRUE;
ALTER TABLE products ALTER COLUMN offers_tailor_fit SET NOT NULL;

-- =====================================================================
--  Payments (Razorpay + Cash on Delivery). Idempotent; `npm run db:migrate`.
--
--  Online orders are created as 'pending_payment' holding reserved stock,
--  and become 'confirmed' only after Razorpay's signature is verified.
--  COD orders are 'confirmed' immediately with payment_status 'pending'.
--  Existing rows predate payments, so they default to a settled state.
-- =====================================================================

-- 1) Allow the new 'pending_payment' fulfilment state.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check2;
ALTER TABLE orders ADD CONSTRAINT orders_status_check2
    CHECK (status IN ('pending_payment', 'confirmed', 'packed', 'shipped',
                      'out_for_delivery', 'delivered', 'cancelled'));

-- 2) Payment columns.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method     TEXT;             -- 'razorpay' | 'cod'
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status     TEXT NOT NULL DEFAULT 'paid';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_order_id  TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at            TIMESTAMPTZ;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('pending', 'advance_paid', 'paid', 'failed', 'refunded')); -- advance_paid: prebooking_migration.sql

-- 3) Lookups: Razorpay order id (verify + webhook) and the abandoned-order sweep.
CREATE INDEX IF NOT EXISTS idx_orders_rzp
    ON orders (razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_pending
    ON orders (placed_at) WHERE status = 'pending_payment';

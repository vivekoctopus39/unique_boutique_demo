-- =====================================================================
--  Pre-booking orders (idempotent). Run with `npm run db:migrate`.
--
--  A pre-booking is paid in two parts: the advance at checkout, and the
--  balance (which includes shipping) once the piece is ready.
--    orders.status         stays 'confirmed' until the balance is paid, then
--                          follows the usual packed -> shipped -> delivered.
--    orders.payment_status 'advance_paid' after the first payment (allowed by
--                          payments_migration.sql), 'paid' after the second.
--    orders.prebook_stage  where production stands, set by the admin.
-- =====================================================================

ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_prebooking   BOOLEAN        NOT NULL DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS prebook_stage   TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS prebook_delivery TEXT;                        -- e.g. '4–6 weeks', as promised when booking
ALTER TABLE orders ADD COLUMN IF NOT EXISTS advance_amount  NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS balance_amount  NUMERIC(12, 2) NOT NULL DEFAULT 0; -- total - advance_amount
ALTER TABLE orders ADD COLUMN IF NOT EXISTS balance_razorpay_order_id   TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS balance_razorpay_payment_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS balance_paid_at TIMESTAMPTZ;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_prebook_check;
ALTER TABLE orders ADD CONSTRAINT orders_prebook_check CHECK (
    (NOT is_prebooking AND prebook_stage IS NULL)
    OR (is_prebooking AND prebook_stage IN ('booked', 'in_production', 'ready')
        AND advance_amount > 0 AND balance_amount >= 0 AND advance_amount + balance_amount = total)
);

CREATE INDEX IF NOT EXISTS idx_orders_balance_rzp
    ON orders (balance_razorpay_order_id) WHERE balance_razorpay_order_id IS NOT NULL;

-- Which lines took a pre-booking slot, and the advance charged per piece.
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS is_prebook   BOOLEAN        NOT NULL DEFAULT FALSE;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_advance NUMERIC(10, 2);

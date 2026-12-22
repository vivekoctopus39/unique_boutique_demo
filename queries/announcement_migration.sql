-- =====================================================================
--  Top announcement bar (idempotent). Run with `npm run db:migrate`.
--  The dark strip above the logo rotates through: free-shipping message,
--  the highlighted festival sale, new-arrival products and an optional
--  custom message. Edited on the admin Settings page.
-- =====================================================================

ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_interval_ms       INTEGER  NOT NULL DEFAULT 5000;
-- Seconds each message takes to scroll past in the marquee (was a 1.5 s flip before).
ALTER TABLE store_settings ALTER COLUMN announce_interval_ms SET DEFAULT 5000;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_show_shipping     BOOLEAN  NOT NULL DEFAULT TRUE;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_show_sale         BOOLEAN  NOT NULL DEFAULT TRUE;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_show_new_arrivals BOOLEAN  NOT NULL DEFAULT TRUE;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_new_arrivals_count SMALLINT NOT NULL DEFAULT 5;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_message           TEXT     NOT NULL DEFAULT '';
-- "Pre-booking available", shown while a pre-booking product has slots left.
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS announce_show_prebooking   BOOLEAN  NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'store_settings_announce_ranges') THEN
    ALTER TABLE store_settings ADD CONSTRAINT store_settings_announce_ranges CHECK (
      announce_interval_ms BETWEEN 1000 AND 10000
      AND announce_new_arrivals_count BETWEEN 1 AND 12
    );
  END IF;
END $$;

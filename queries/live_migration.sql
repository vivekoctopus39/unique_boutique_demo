-- =====================================================================
--  Social media live (idempotent). Run with `npm run db:migrate`.
--  One row per platform for the home page "Shop with us live" section:
--  Facebook Live and Instagram Live cards side by side. Managed on the
--  admin Live Shopping page.
--
--  Facebook: video_url is a single public video / live link that plays in
--  the card (and a live broadcast is detected automatically when
--  FACEBOOK_PAGE_ID + FACEBOOK_PAGE_ACCESS_TOKEN are set).
--  Instagram: live streams can't be embedded on other sites, so the card
--  shows the cover picture and links to watch_url; is_live_now adds the
--  LIVE badge.
-- =====================================================================

CREATE TABLE IF NOT EXISTS live_channels (
    platform         TEXT        PRIMARY KEY CHECK (platform IN ('facebook', 'instagram')),
    is_enabled       BOOLEAN     NOT NULL DEFAULT TRUE,
    is_live_now      BOOLEAN     NOT NULL DEFAULT FALSE,
    title            TEXT        NOT NULL DEFAULT '',
    schedule_label   TEXT        NOT NULL DEFAULT '',
    description      TEXT        NOT NULL DEFAULT '',
    cover_image_url  TEXT        NOT NULL DEFAULT '',
    watch_url        TEXT        NOT NULL DEFAULT '',
    video_url        TEXT        NOT NULL DEFAULT '',
    -- [{ "title": "...", "url": "https://...", "image": "..." }], at most 3
    replays          JSONB       NOT NULL DEFAULT '[]'::jsonb,
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Facebook starts from what the site showed before (data/site.ts + Settings).
INSERT INTO live_channels (platform, title, schedule_label, description, cover_image_url, watch_url, video_url, replays)
SELECT 'facebook',
       'Bridal Trousseau Live — Autumn Edit',
       'Every Friday · 8:00 PM IST',
       'Shop the new arrivals as we drape them on camera, ask for fabric close-ups in the comments, and reserve pieces live with a comment code.',
       'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1600&q=70',
       COALESCE(NULLIF(s.facebook_live, ''), s.facebook, ''),
       COALESCE(s.facebook_live_video, ''),
       '[]'::jsonb
FROM (SELECT 1) AS one
LEFT JOIN store_settings s ON s.id
ON CONFLICT (platform) DO NOTHING;

INSERT INTO live_channels (platform, title, schedule_label, description, cover_image_url, watch_url)
SELECT 'instagram',
       'Styling Sessions on Instagram Live',
       'Every Tuesday · 7:00 PM IST',
       'Quick try-ons, draping tips and first looks at new pieces — comment to ask for a close-up or to reserve a piece.',
       'https://images.unsplash.com/photo-1583846783214-7229a91b20ed?auto=format&fit=crop&w=900&q=70',
       COALESCE(s.instagram, '')
FROM (SELECT 1) AS one
LEFT JOIN store_settings s ON s.id
ON CONFLICT (platform) DO NOTHING;

-- =====================================================================
--  Home page hero carousel (idempotent). Run with `npm run db:migrate`.
--  Slides of the carousel at the very top of the storefront home page,
--  managed on the admin "Hero Slider" page. Seeded once with the original
--  brand book slides so the storefront looks the same until edited.
-- =====================================================================

CREATE TABLE IF NOT EXISTS hero_slides (
    id            BIGSERIAL PRIMARY KEY,
    eyebrow       TEXT        NOT NULL DEFAULT '' CHECK (char_length(eyebrow) <= 80),
    title         TEXT        NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
    description   TEXT        NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
    signature     TEXT        NOT NULL DEFAULT '' CHECK (char_length(signature) <= 140),
    image_url     TEXT        NOT NULL,
    cta_label     TEXT        NOT NULL DEFAULT 'Shop now' CHECK (char_length(cta_label) <= 40),
    cta_href      TEXT        NOT NULL DEFAULT '/',
    tone          TEXT        NOT NULL DEFAULT 'cream' CHECK (tone IN ('cream', 'blush', 'brown', 'rose')),
    position      INTEGER     NOT NULL DEFAULT 0,              -- lower shows first
    is_published  BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hero_slides_order ON hero_slides (position, id) WHERE is_published;

INSERT INTO hero_slides (eyebrow, title, description, signature, image_url, cta_label, cta_href, tone, position)
SELECT * FROM (VALUES
  ('Brand Book · Unique Boutique', 'Celebrate Each Day as a Special Occasion.',
   'Handcrafted in Kolkata. Designed for every woman. Created to make luxury more accessible.',
   'Where craftsmanship meets celebration.',
   'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1600&q=70',
   'Shop lehengas', '/lehenga', 'cream', 1),
  ('Brand Book · Accessible Luxury', 'Designer spirit. Handcrafted soul.',
   'Luxury, for Unique Boutique, is not defined by an unreachable price. It is defined by craftsmanship, detail, design, quality and beauty.',
   'Beautiful fashion, made more accessible.',
   'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=900&q=70',
   'Explore the premium collection', '/premium-design-collection', 'brown', 2),
  ('Brand Book · Our Craft', 'The art is in the detail.',
   'Zardozi, embroidery and embellishment that transform an outfit into an occasion piece. The closer you look, the more there is to discover.',
   'Handcrafted details. Designed to be remembered.',
   'https://images.unsplash.com/photo-1600950207944-0d63e8edbc3f?auto=format&fit=crop&w=900&q=70',
   'Shop zardozi lehengas', '/lehenga', 'blush', 3),
  ('Brand Book · Inclusive Beauty', 'Luxury Has No Size.',
   'Our collections extend across a broad range of sizes, including 2+ and extended sizing — because size should never determine how special fashion can make you feel.',
   'Different bodies. Different stories. Same celebration.',
   'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1600&q=70',
   'Shop suits', '/suits', 'rose', 4),
  ('Brand Book · Campaign', 'Every Day Is an Occasion.',
   'A beautiful saree for an ordinary day. A lehenga for a special evening. A suit for a family celebration.',
   'Celebrate yourself. Celebrate your moments. Celebrate each day.',
   'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&w=1600&q=70',
   'Shop sarees', '/saree', 'cream', 5),
  ('Brand Book · Crafted in Kolkata', 'Crafted in Kolkata. Celebrated Everywhere.',
   'We don''t simply source fashion. We create it — from design and craftsmanship to finishing, rooted in tradition and created for today.',
   'Every beautiful garment has a story behind the stitches.',
   'https://images.unsplash.com/photo-1533659124865-d6072dc035e1?auto=format&fit=crop&w=1600&q=70',
   'Discover the collection', '/premium-design-collection', 'brown', 6)
) AS seed(eyebrow, title, description, signature, image_url, cta_label, cta_href, tone, position)
WHERE NOT EXISTS (SELECT 1 FROM hero_slides);

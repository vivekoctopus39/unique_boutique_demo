-- =====================================================================
--  Unique Boutique — seed data mirroring `data/mockProducts.ts`
--
--  REFERENCE ONLY. Do not run this against any environment as part of
--  the current phase; the storefront reads from static TypeScript data.
-- =====================================================================

-- ---------------------------------------------------------------------
--  Categories
-- ---------------------------------------------------------------------
INSERT INTO categories (slug, title, eyebrow, description, sort_order) VALUES
  ('saree', 'Sarees', 'Handloom & heritage',
   'Kanjivaram, Banarasi, Chanderi and organza drapes sourced straight from weaving clusters.', 1),
  ('suits', 'Suits', 'Everyday to festive',
   'Chikankari, hand block and embroidered sets across four silhouettes.', 2),
  ('premium-design-collection', 'Premium Design Collection', 'The atelier',
   'Couture made to measure and finished by hand. Numbered pieces in single-digit runs.', 3),
  ('indo-western', 'Indo Western', 'Fusion silhouettes',
   'Cape drapes, dhoti jumpsuits and pre-draped sarees for sangeets and cocktails.', 4),
  ('lehenga', 'Lehenga', 'Bridal & festive',
   'Lehengas in raw silk, organza and tissue brocade, cut to your measurements.', 5);

-- ---------------------------------------------------------------------
--  Products — sarees
-- ---------------------------------------------------------------------
INSERT INTO products
  (sku, slug, title, category_id, subcategory, price, mrp, fabric, color, work,
   badge, rating, review_count, is_new_arrival, is_exclusive, on_sale, sale_ends_at, created_at)
VALUES
  ('SAR-001', 'kanjivaram-silk-saree-rani-pink', 'Rani Pink Kanjivaram Silk Saree',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 18990, 24990,
   'Pure Kanjivaram Silk', 'Rani Pink', 'Zari Border & Temple Pallu',
   'Bestseller', 4.8, 214, TRUE, FALSE, FALSE, NULL, '2026-08-12'),

  ('SAR-002', 'banarasi-katan-saree-ivory', 'Ivory Banarasi Katan Silk Saree',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 14500, 19000,
   'Katan Silk', 'Ivory & Gold', 'Handwoven Meenakari Buti',
   'Handcrafted', 4.7, 132, TRUE, FALSE, TRUE, '2026-08-29 20:00:00+05:30', '2026-08-09'),

  ('SAR-003', 'chanderi-cotton-silk-saree-sage', 'Sage Green Chanderi Cotton Silk Saree',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 4890, 6990,
   'Chanderi Cotton Silk', 'Sage Green', 'Hand Block Print',
   NULL, 4.5, 88, FALSE, FALSE, TRUE, '2026-08-27 20:00:00+05:30', '2026-07-30'),

  ('SAR-004', 'organza-floral-saree-blush', 'Blush Organza Saree with Hand Painted Florals',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 8990, NULL,
   'Pure Organza', 'Blush', 'Hand Painted',
   'New', 4.6, 41, TRUE, FALSE, FALSE, NULL, '2026-08-16'),

  ('SAR-005', 'tussar-silk-saree-mustard', 'Mustard Tussar Silk Saree',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 7450, 9950,
   'Tussar Silk', 'Mustard', 'Kantha Embroidery',
   NULL, 4.4, 67, FALSE, FALSE, TRUE, '2026-08-26 20:00:00+05:30', '2026-07-22'),

  ('SAR-006', 'bridal-tissue-saree-maroon', 'Maroon Bridal Tissue Saree',
   (SELECT id FROM categories WHERE slug = 'saree'), NULL, 32500, NULL,
   'Tissue Silk', 'Deep Maroon', 'Zardozi & Sequin',
   'Limited Edition', 4.9, 56, FALSE, TRUE, FALSE, NULL, '2026-08-04');

-- ---------------------------------------------------------------------
--  Products — suits (all four subtypes)
-- ---------------------------------------------------------------------
INSERT INTO products
  (sku, slug, title, category_id, subcategory, price, mrp, fabric, color, work,
   badge, rating, review_count, is_new_arrival, is_exclusive, on_sale, sale_ends_at, created_at)
VALUES
  ('SUT-001', 'chikankari-3-piece-suit-white', 'Ivory Chikankari 3 Piece Suit Set',
   (SELECT id FROM categories WHERE slug = 'suits'), '3-piece-set', 6990, 9490,
   'Cotton Mul', 'Ivory', 'Lucknowi Chikankari',
   'Bestseller', 4.7, 302, TRUE, FALSE, TRUE, '2026-08-28 20:00:00+05:30', '2026-08-14'),

  ('SUT-002', 'velvet-3-piece-suit-emerald', 'Emerald Velvet 3 Piece Suit with Dupatta',
   (SELECT id FROM categories WHERE slug = 'suits'), '3-piece-set', 12990, NULL,
   'Micro Velvet', 'Emerald', 'Dori & Sequin Embroidery',
   'New', 4.6, 74, TRUE, FALSE, FALSE, NULL, '2026-08-18'),

  ('SUT-003', 'silk-3-piece-suit-rust', 'Rust Silk Anarkali 3 Piece Set',
   (SELECT id FROM categories WHERE slug = 'suits'), '3-piece-set', 10450, 13900,
   'Dola Silk', 'Rust', 'Gota Patti',
   NULL, 4.5, 119, FALSE, FALSE, TRUE, '2026-08-30 20:00:00+05:30', '2026-07-28'),

  ('SUT-004', 'cotton-3-piece-suit-indigo', 'Indigo Hand Block 3 Piece Suit Set',
   (SELECT id FROM categories WHERE slug = 'suits'), '3-piece-set', 3990, NULL,
   'Cotton Cambric', 'Indigo', 'Bagru Hand Block',
   NULL, 4.3, 145, FALSE, FALSE, FALSE, NULL, '2026-07-12'),

  ('SUT-005', 'linen-2-piece-suit-powder-blue', 'Powder Blue Linen 2 Piece Suit',
   (SELECT id FROM categories WHERE slug = 'suits'), '2-piece-set', 4290, 5490,
   'Pure Linen', 'Powder Blue', 'Thread Embroidery',
   NULL, 4.4, 96, TRUE, FALSE, TRUE, '2026-08-25 20:00:00+05:30', '2026-08-11'),

  ('SUT-006', 'muslin-2-piece-suit-peach', 'Peach Muslin 2 Piece Straight Suit',
   (SELECT id FROM categories WHERE slug = 'suits'), '2-piece-set', 3450, NULL,
   'Muslin', 'Peach', 'Schiffli',
   NULL, 4.2, 58, FALSE, FALSE, FALSE, NULL, '2026-07-19'),

  ('SUT-007', 'rayon-2-piece-suit-olive', 'Olive Rayon 2 Piece Suit Set',
   (SELECT id FROM categories WHERE slug = 'suits'), '2-piece-set', 2790, 3990,
   'Rayon Slub', 'Olive', 'Printed',
   NULL, 4.1, 203, FALSE, FALSE, TRUE, '2026-08-24 20:00:00+05:30', '2026-06-28'),

  ('SUT-008', 'kota-doria-2-piece-suit-lemon', 'Lemon Kota Doria 2 Piece Suit',
   (SELECT id FROM categories WHERE slug = 'suits'), '2-piece-set', 3890, NULL,
   'Kota Doria', 'Lemon', 'Zari Checks',
   'New', 4.5, 33, TRUE, FALSE, FALSE, NULL, '2026-08-17'),

  ('SUT-009', 'co-ord-set-terracotta-print', 'Terracotta Printed Co-ord Set',
   (SELECT id FROM categories WHERE slug = 'suits'), 'co-ord-set', 4590, 5990,
   'Viscose Crepe', 'Terracotta', 'Digital Print',
   'Bestseller', 4.6, 178, FALSE, FALSE, TRUE, '2026-08-31 20:00:00+05:30', '2026-08-06'),

  ('SUT-010', 'co-ord-set-ivory-cutwork', 'Ivory Cutwork Co-ord Set',
   (SELECT id FROM categories WHERE slug = 'suits'), 'co-ord-set', 6790, NULL,
   'Cotton Poplin', 'Ivory', 'Cutwork Embroidery',
   'New', 4.7, 44, TRUE, FALSE, FALSE, NULL, '2026-08-19'),

  ('SUT-011', 'co-ord-set-black-mirror', 'Black Mirror Work Co-ord Set',
   (SELECT id FROM categories WHERE slug = 'suits'), 'co-ord-set', 7990, 10500,
   'Georgette', 'Black', 'Kutch Mirror Work',
   NULL, 4.5, 61, FALSE, FALSE, TRUE, '2026-08-27 20:00:00+05:30', '2026-07-25'),

  ('SUT-012', 'co-ord-set-sand-stripe', 'Sand Stripe Relaxed Co-ord Set',
   (SELECT id FROM categories WHERE slug = 'suits'), 'co-ord-set', 3290, NULL,
   'Cotton Dobby', 'Sand', 'Yarn Dyed Stripe',
   NULL, 4.2, 87, FALSE, FALSE, FALSE, NULL, '2026-07-02'),

  ('SUT-013', 'kurti-chikankari-white', 'White Chikankari Straight Kurti',
   (SELECT id FROM categories WHERE slug = 'suits'), 'kurtis', 2190, 2990,
   'Cotton Mul', 'White', 'Chikankari',
   'Bestseller', 4.6, 412, FALSE, FALSE, TRUE, '2026-08-26 20:00:00+05:30', '2026-08-08'),

  ('SUT-014', 'kurti-a-line-wine', 'Wine A-Line Embroidered Kurti',
   (SELECT id FROM categories WHERE slug = 'suits'), 'kurtis', 1890, NULL,
   'Rayon', 'Wine', 'Thread Embroidery',
   NULL, 4.3, 156, FALSE, FALSE, FALSE, NULL, '2026-07-15'),

  ('SUT-015', 'kurti-angrakha-teal', 'Teal Angrakha Kurti',
   (SELECT id FROM categories WHERE slug = 'suits'), 'kurtis', 2490, 3290,
   'Cotton Silk', 'Teal', 'Hand Block',
   NULL, 4.4, 98, TRUE, FALSE, TRUE, '2026-08-29 20:00:00+05:30', '2026-08-13'),

  ('SUT-016', 'kurti-flared-mustard', 'Mustard Flared Kalidar Kurti',
   (SELECT id FROM categories WHERE slug = 'suits'), 'kurtis', 2790, NULL,
   'Chanderi', 'Mustard', 'Gota Trim',
   'New', 4.5, 37, TRUE, FALSE, FALSE, NULL, '2026-08-20');

-- ---------------------------------------------------------------------
--  Products — premium design collection
-- ---------------------------------------------------------------------
INSERT INTO products
  (sku, slug, title, category_id, subcategory, price, mrp, fabric, color, work,
   badge, rating, review_count, is_new_arrival, is_exclusive, on_sale, sale_ends_at, created_at)
VALUES
  ('PRM-001', 'couture-bridal-lehenga-crimson', 'Crimson Couture Bridal Ensemble',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 118000, NULL,
   'Raw Silk & Net', 'Crimson', 'Hand Zardozi, 900+ hours',
   'Limited Edition', 5.0, 18, FALSE, TRUE, FALSE, NULL, '2026-08-15'),

  ('PRM-002', 'signature-drape-gown-champagne', 'Champagne Signature Drape Gown',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 64500, NULL,
   'Italian Satin', 'Champagne', 'Crystal & Pearl Hand Work',
   'Exclusive', 4.9, 26, TRUE, TRUE, FALSE, NULL, '2026-08-18'),

  ('PRM-003', 'heritage-banarasi-bridal-saree', 'Heritage Banarasi Bridal Saree',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 89000, 105000,
   'Pure Zari Katan', 'Red & Gold', 'Kadhwa Handloom',
   'Handcrafted', 5.0, 12, FALSE, TRUE, TRUE, '2026-09-02 20:00:00+05:30', '2026-07-29'),

  ('PRM-004', 'atelier-sherwani-drape-set-ink', 'Ink Atelier Drape Sherwani Set',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 72000, NULL,
   'Silk Brocade', 'Ink Blue', 'Resham & Antique Zari',
   'Exclusive', 4.8, 9, FALSE, TRUE, FALSE, NULL, '2026-08-02'),

  ('PRM-005', 'mirror-couture-cape-set-onyx', 'Onyx Mirror Couture Cape Set',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 54000, NULL,
   'Crepe & Organza', 'Onyx', 'Mirror & Bead Hand Work',
   NULL, 4.7, 21, FALSE, TRUE, FALSE, NULL, '2026-07-20'),

  ('PRM-006', 'ivory-pearl-trousseau-lehenga', 'Ivory Pearl Trousseau Lehenga',
   (SELECT id FROM categories WHERE slug = 'premium-design-collection'), NULL, 96500, NULL,
   'Silk Organza', 'Ivory', 'Pearl & Cutdana',
   'Limited Edition', 5.0, 7, TRUE, TRUE, FALSE, NULL, '2026-08-21');

-- ---------------------------------------------------------------------
--  Products — indo western
-- ---------------------------------------------------------------------
INSERT INTO products
  (sku, slug, title, category_id, subcategory, price, mrp, fabric, color, work,
   badge, rating, review_count, is_new_arrival, is_exclusive, on_sale, sale_ends_at, created_at)
VALUES
  ('IND-001', 'indo-western-cape-set-midnight', 'Midnight Cape Drape Indo Western Set',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 11990, 15990,
   'Crepe & Shimmer Net', 'Midnight Blue', 'Sequin Cascade',
   'Bestseller', 4.7, 92, TRUE, FALSE, TRUE, '2026-08-28 20:00:00+05:30', '2026-08-10'),

  ('IND-002', 'dhoti-jumpsuit-blush', 'Blush Dhoti Draped Jumpsuit',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 8490, NULL,
   'Georgette', 'Blush', 'Hand Embroidered Belt',
   'New', 4.5, 38, TRUE, FALSE, FALSE, NULL, '2026-08-19'),

  ('IND-003', 'pre-draped-saree-gown-emerald', 'Emerald Pre-Draped Saree Gown',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 13500, 17500,
   'Lycra Satin', 'Emerald', 'Structured Drape',
   NULL, 4.6, 64, FALSE, FALSE, TRUE, '2026-08-30 20:00:00+05:30', '2026-07-26'),

  ('IND-004', 'sharara-jacket-set-ivory', 'Ivory Sharara Jacket Set',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 9990, NULL,
   'Chanderi & Net', 'Ivory', 'Resham Jaal',
   NULL, 4.4, 51, FALSE, FALSE, FALSE, NULL, '2026-07-08'),

  ('IND-005', 'asymmetric-tunic-set-charcoal', 'Charcoal Asymmetric Tunic Set',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 6990, 8990,
   'Cotton Satin', 'Charcoal', 'Panel Embroidery',
   NULL, 4.3, 73, FALSE, FALSE, TRUE, '2026-08-25 20:00:00+05:30', '2026-06-30'),

  ('IND-006', 'fusion-corset-lehenga-lilac', 'Lilac Fusion Corset Lehenga',
   (SELECT id FROM categories WHERE slug = 'indo-western'), NULL, 24500, NULL,
   'Organza & Satin', 'Lilac', '3D Floral Applique',
   'Limited Edition', 4.8, 29, FALSE, TRUE, FALSE, NULL, '2026-08-05');

-- ---------------------------------------------------------------------
--  Products — lehenga
-- ---------------------------------------------------------------------
INSERT INTO products
  (sku, slug, title, category_id, subcategory, price, mrp, fabric, color, work,
   badge, rating, review_count, is_new_arrival, is_exclusive, on_sale, sale_ends_at, created_at)
VALUES
  ('LAH-001', 'bridal-lehenga-scarlet', 'Scarlet Bridal Lehenga Choli',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 68500, 82000,
   'Raw Silk', 'Scarlet', 'Zardozi & Dabka',
   'Bestseller', 4.9, 88, FALSE, FALSE, TRUE, '2026-09-01 20:00:00+05:30', '2026-08-07'),

  ('LAH-002', 'sangeet-lehenga-fuchsia', 'Fuchsia Sangeet Lehenga Set',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 34900, NULL,
   'Georgette', 'Fuchsia', 'Mirror & Sequin',
   'New', 4.7, 42, TRUE, FALSE, FALSE, NULL, '2026-08-18'),

  ('LAH-003', 'mehendi-lehenga-lime', 'Lime Mehendi Lehenga with Cape',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 27500, 34500,
   'Organza', 'Lime', 'Gota Patti & Mirror',
   NULL, 4.6, 55, FALSE, FALSE, TRUE, '2026-08-29 20:00:00+05:30', '2026-07-24'),

  ('LAH-004', 'reception-lehenga-pearl-grey', 'Pearl Grey Reception Lehenga',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 45900, NULL,
   'Satin Organza', 'Pearl Grey', 'Cutdana & Pearl',
   'Exclusive', 4.8, 31, TRUE, TRUE, FALSE, NULL, '2026-08-20'),

  ('LAH-005', 'festive-lehenga-rani', 'Rani Pink Festive Lehenga Set',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 18900, 23900,
   'Chinon', 'Rani Pink', 'Thread & Sequin',
   NULL, 4.4, 108, FALSE, FALSE, TRUE, '2026-08-26 20:00:00+05:30', '2026-07-05'),

  ('LAH-006', 'heirloom-lehenga-antique-gold', 'Antique Gold Heirloom Lehenga',
   (SELECT id FROM categories WHERE slug = 'lehenga'), NULL, 92000, NULL,
   'Tissue Brocade', 'Antique Gold', 'Handwoven Zari & Zardozi',
   'Limited Edition', 5.0, 11, FALSE, TRUE, FALSE, NULL, '2026-08-01');

-- ---------------------------------------------------------------------
--  Pre-booking configuration
-- ---------------------------------------------------------------------
INSERT INTO product_prebookings
  (product_id, deposit_amount, expected_delivery, slots_total, slots_left, note)
VALUES
  ((SELECT id FROM products WHERE sku = 'SAR-006'), 6500,  '5–7 weeks',   10, 6,
   'Made to order by our Varanasi atelier with bespoke pallu sizing.'),
  ((SELECT id FROM products WHERE sku = 'PRM-001'), 25000, '10–14 weeks',  6, 3,
   'Includes two in-atelier fittings and bespoke dupatta detailing.'),
  ((SELECT id FROM products WHERE sku = 'PRM-004'), 18000, '8–10 weeks',   8, 4,
   'Full bespoke tailoring with a virtual measurement session.'),
  ((SELECT id FROM products WHERE sku = 'IND-006'), 5000,  '4–6 weeks',   12, 8,
   'Corset is fitted to your measurements before dispatch.'),
  ((SELECT id FROM products WHERE sku = 'LAH-006'), 20000, '9–12 weeks',   2, 2,
   'Woven to order on a pit loom — only two pieces per season.');

-- ---------------------------------------------------------------------
--  Sizes — representative rows
-- ---------------------------------------------------------------------
INSERT INTO product_sizes (product_id, label, stock_qty, position)
SELECT p.id, 'Free Size', 8, 0
FROM products p
JOIN categories c ON c.id = p.category_id
WHERE c.slug = 'saree';

INSERT INTO product_sizes (product_id, label, stock_qty, position)
SELECT p.id, s.label, 5, s.position
FROM products p
JOIN categories c ON c.id = p.category_id
CROSS JOIN (VALUES ('S', 0), ('M', 1), ('L', 2), ('XL', 3)) AS s(label, position)
WHERE c.slug IN ('suits', 'indo-western');

-- Couture pieces: standard sizes, made to order (no stock limit). Custom fits go
-- through the Custom Tailor-Fit request flow instead of a "Made to Measure" size.
INSERT INTO product_sizes (product_id, label, stock_qty, position)
SELECT p.id, s.label, NULL, s.position
FROM products p
JOIN categories c ON c.id = p.category_id
CROSS JOIN (VALUES ('S', 0), ('M', 1), ('L', 2), ('XL', 3), ('XXL', 4)) AS s(label, position)
WHERE c.slug = 'premium-design-collection';

-- ---------------------------------------------------------------------
--  States and exhibition demand
-- ---------------------------------------------------------------------
INSERT INTO states (code, name, vote_count) VALUES
  ('DL', 'Delhi', 412),
  ('MH', 'Maharashtra', 596),
  ('WB', 'West Bengal', 388),
  ('GJ', 'Gujarat', 341),
  ('KA', 'Karnataka', 297),
  ('PB', 'Punjab', 268),
  ('RJ', 'Rajasthan', 244),
  ('TN', 'Tamil Nadu', 231),
  ('TG', 'Telangana', 209),
  ('UP', 'Uttar Pradesh', 198),
  ('KL', 'Kerala', 154),
  ('MP', 'Madhya Pradesh', 133),
  ('AS', 'Assam', 97),
  ('OD', 'Odisha', 88);

INSERT INTO exhibitions (state_code, city, venue, format, starts_on, ends_on) VALUES
  ('MH', 'Mumbai',    'The Studio, Bandra West', 'trunk_show',   '2026-09-05', '2026-09-07'),
  ('DL', 'New Delhi', 'Chattarpur Farms',        'pop_up_store', '2026-09-12', '2026-09-14');

-- ---------------------------------------------------------------------
--  Live shopping and social
-- ---------------------------------------------------------------------
INSERT INTO live_streams
  (title, platform, stream_url, scheduled_for, duration_secs, is_live, is_replay)
VALUES
  ('Bridal Trousseau Live — Autumn Edit', 'facebook',
   'https://facebook.com/uniqueboutique/live', '2026-08-28 20:00:00+05:30', NULL, TRUE,  FALSE),
  ('Kanjivaram Weaving Special', 'facebook',
   'https://facebook.com/uniqueboutique',      '2026-08-14 20:00:00+05:30', 2892, FALSE, TRUE),
  ('Chikankari Suits Under Rs 8k', 'facebook',
   'https://facebook.com/uniqueboutique',      '2026-08-07 20:00:00+05:30', 2200, FALSE, TRUE),
  ('Sangeet Lehenga Styling', 'facebook',
   'https://facebook.com/uniqueboutique',      '2026-07-31 20:00:00+05:30', 3125, FALSE, TRUE);

-- ---------------------------------------------------------------------
--  Demo order used by the tracking screens
-- ---------------------------------------------------------------------
INSERT INTO orders
  (reference, customer_id, status, subtotal, shipping_fee, total,
   courier, awb, estimated_delivery, placed_at)
VALUES
  ('UB-2026-84120', NULL, 'shipped', 25980, 0, 25980,
   'BlueDart Express', 'BD8841203771', '2026-08-24', '2026-08-16 10:24:00+05:30');

INSERT INTO order_items (order_id, product_id, title, size_label, unit_price, quantity)
VALUES
  ((SELECT id FROM orders WHERE reference = 'UB-2026-84120'),
   (SELECT id FROM products WHERE sku = 'SUT-001'),
   'Ivory Chikankari 3 Piece Suit Set', 'M', 6990, 1),
  ((SELECT id FROM orders WHERE reference = 'UB-2026-84120'),
   (SELECT id FROM products WHERE sku = 'SAR-001'),
   'Rani Pink Kanjivaram Silk Saree', 'Free Size', 18990, 1);

INSERT INTO order_tracking_events
  (order_id, label, description, status, occurred_at, position)
VALUES
  ((SELECT id FROM orders WHERE reference = 'UB-2026-84120'),
   'Order confirmed', 'Payment received and order logged with the studio.',
   'confirmed', '2026-08-16 10:24:00+05:30', 0),
  ((SELECT id FROM orders WHERE reference = 'UB-2026-84120'),
   'Quality check & packing', 'Pieces steamed, inspected and packed in cloth bags.',
   'packed', '2026-08-18 16:10:00+05:30', 1),
  ((SELECT id FROM orders WHERE reference = 'UB-2026-84120'),
   'Shipped', 'Handed to BlueDart Express from our Mumbai warehouse.',
   'shipped', '2026-08-19 09:02:00+05:30', 2);

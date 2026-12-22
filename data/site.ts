import type { NavItem, LookbookSlide, InstaPost, TrackedOrder } from "@/types";
import { IMG } from "./images";

export const BRAND = {
  name: "Unique Boutique",
  tagline: "Celebrate Each Day as a Special Occasion",
  phone: "+91 91634 74500",
  whatsapp: "+91 91634 74500",
  email: "care@uniqueboutique.in",
  address: "Kolkata, West Bengal, India",
  instagram: "https://instagram.com/uniqueboutique",
  facebook: "https://facebook.com/uniqueboutique",
  facebookLive: "https://facebook.com/uniqueboutique/live",
  youtube: "https://youtube.com/@uniqueboutique",
  handle: "@uniqueboutique",
} as const;

/* --------------------------- Main navigation -------------------------- */

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Saree",
    href: "/saree",
    blurb: "Handloom weaves and drapes from Banaras, Kanchipuram and Bengal.",
    tagline: "Six yards, traced back to the loom it came off.",
    highlights: [
      { label: "Kanjivaram Silk", href: "/saree?type=kanjivaram-silk" },
      { label: "Banarasi Katan", href: "/saree?type=banarasi-katan" },
      { label: "Chanderi & Cotton", href: "/saree?type=chanderi-cotton" },
      { label: "Organza & Tissue", href: "/saree?type=organza-tissue" },
      { label: "Bridal Sarees", href: "/saree?type=bridal-sarees" },
      { label: "Shop all sarees", href: "/saree" },
    ],
    previews: [
      { label: "Kanjivaram Edit", image: IMG.saree1, href: "/saree?type=kanjivaram-silk" },
      { label: "Banarasi Heritage", image: IMG.saree2, href: "/saree?type=banarasi-katan" },
      { label: "Everyday Chanderi", image: IMG.saree3, href: "/saree?type=chanderi-cotton" },
    ],
  },
  {
    label: "Suits",
    href: "/suits",
    blurb: "Chikankari, hand block and festive sets in four silhouettes.",
    badge: "Sale",
    badgeTone: "pink",
    tagline: "Four silhouettes, filtered by the fit you actually wear.",
    highlights: [
      { label: "3 piece set", href: "/suits?type=3-piece-set" },
      { label: "2 piece set", href: "/suits?type=2-piece-set" },
      { label: "co-ord set", href: "/suits?type=co-ord-set" },
      { label: "kurtis", href: "/suits?type=kurtis" },
      { label: "Shop all suits", href: "/suits" },
    ],
    previews: [
      { label: "Chikankari Sets", image: IMG.suit1, href: "/suits?type=3-piece-set" },
      { label: "Festive Velvet", image: IMG.suit2, href: "/suits?type=3-piece-set" },
      { label: "Co-ord Edit", image: IMG.suit3, href: "/suits?type=co-ord-set" },
    ],
  },
  {
    label: "Premium Design Collection",
    href: "/premium-design-collection",
    blurb:
      "The saree, suits, indo western and lehenga lines, remade as atelier couture.",
    badge: "Atelier",
    badgeTone: "brown",
    tagline: "Every section, in its couture edition.",
    highlights: [
      { label: "Premium Sarees", href: "/premium-design-collection?line=saree" },
      { label: "Premium Suits", href: "/premium-design-collection?line=suits" },
      {
        label: "Premium Indo Western",
        href: "/premium-design-collection?line=indo-western",
      },
      { label: "Premium Lehenga", href: "/premium-design-collection?line=lehenga" },
    ],
    previews: [
      {
        label: "Premium Sarees",
        image: IMG.premium3,
        href: "/premium-design-collection?line=saree",
      },
      {
        label: "Premium Suits",
        image: IMG.premium4,
        href: "/premium-design-collection?line=suits",
      },
      {
        label: "Premium Indo Western",
        image: IMG.premium2,
        href: "/premium-design-collection?line=indo-western",
      },
      {
        label: "Premium Lehenga",
        image: IMG.premium1,
        href: "/premium-design-collection?line=lehenga",
      },
    ],
  },
  {
    label: "Indo Western",
    href: "/indo-western",
    blurb: "Fusion silhouettes built for sangeets, cocktails and travel.",
    badge: "New",
    badgeTone: "pink",
    tagline: "Built for a sangeet in Udaipur and a dinner in Lisbon.",
    highlights: [
      { label: "Cape & Drape Sets", href: "/indo-western?type=cape-drape-sets" },
      { label: "Dhoti Jumpsuits", href: "/indo-western?type=dhoti-jumpsuits" },
      { label: "Pre-Draped Sarees", href: "/indo-western?type=pre-draped-sarees" },
      { label: "Sharara Sets", href: "/indo-western?type=sharara-sets" },
      { label: "Shop all indo western", href: "/indo-western" },
    ],
    previews: [
      { label: "Cape Drapes", image: IMG.indo1, href: "/indo-western?type=cape-drape-sets" },
      { label: "Fusion Jumpsuits", image: IMG.indo2, href: "/indo-western?type=dhoti-jumpsuits" },
      { label: "Pre-Draped Edit", image: IMG.indo3, href: "/indo-western?type=pre-draped-sarees" },
    ],
  },
  {
    label: "Lehenga",
    href: "/lehenga",
    blurb: "Bridal and festive lehengas, from mehendi lime to bridal scarlet.",
    tagline: "From mehendi lime to bridal scarlet, cut to your measurements.",
    highlights: [
      { label: "Bridal Lehengas", href: "/lehenga?type=bridal-lehengas" },
      { label: "Sangeet & Mehendi", href: "/lehenga?type=sangeet-mehendi" },
      { label: "Reception Edit", href: "/lehenga?type=reception-edit" },
      { label: "Heirloom Lehengas", href: "/lehenga?type=heirloom-lehengas" },
      { label: "Shop all lehengas", href: "/lehenga" },
    ],
    previews: [
      { label: "Bridal Scarlet", image: IMG.lehenga1, href: "/lehenga?type=bridal-lehengas" },
      { label: "Sangeet Edit", image: IMG.lehenga2, href: "/lehenga?type=sangeet-mehendi" },
      { label: "Mehendi Brights", image: IMG.lehenga3, href: "/lehenga?type=sangeet-mehendi" },
    ],
  },
];

/* ------------------------- Brand book carousel ------------------------ */

/*
 * Customer-facing stories from the client's Brand Book 2026 — its tagline,
 * positioning and three campaigns — in the client's own words. Each slide
 * sends the shopper to the collection that story is about.
 * Images are stock placeholders until the campaign shoot is delivered.
 */
export const LOOKBOOK_SLIDES: LookbookSlide[] = [
  {
    id: "lb-1",
    eyebrow: "Brand Book · Unique Boutique",
    title: "Celebrate Each Day as a Special Occasion.",
    description:
      "Handcrafted in Kolkata. Designed for every woman. Created to make luxury more accessible.",
    signature: "Where craftsmanship meets celebration.",
    image: IMG.editorial1,
    ctaLabel: "Shop lehengas",
    ctaHref: "/lehenga",
    tone: "cream",
  },
  {
    id: "lb-2",
    eyebrow: "Brand Book · Accessible Luxury",
    title: "Designer spirit. Handcrafted soul.",
    description:
      "Luxury, for Unique Boutique, is not defined by an unreachable price. It is defined by craftsmanship, detail, design, quality and beauty.",
    signature: "Beautiful fashion, made more accessible.",
    image: IMG.premium1,
    ctaLabel: "Explore the premium collection",
    ctaHref: "/premium-design-collection",
    tone: "brown",
  },
  {
    id: "lb-3",
    eyebrow: "Brand Book · Our Craft",
    title: "The art is in the detail.",
    description:
      "Zardozi, embroidery and embellishment that transform an outfit into an occasion piece. The closer you look, the more there is to discover.",
    signature: "Handcrafted details. Designed to be remembered.",
    image: IMG.lehenga1,
    ctaLabel: "Shop zardozi lehengas",
    ctaHref: "/lehenga",
    tone: "blush",
  },
  {
    id: "lb-4",
    eyebrow: "Brand Book · Inclusive Beauty",
    title: "Luxury Has No Size.",
    description:
      "Our collections extend across a broad range of sizes, including 2+ and extended sizing — because size should never determine how special fashion can make you feel.",
    signature: "Different bodies. Different stories. Same celebration.",
    image: IMG.editorial2,
    ctaLabel: "Shop suits",
    ctaHref: "/suits",
    tone: "rose",
  },
  {
    id: "lb-5",
    eyebrow: "Brand Book · Campaign",
    title: "Every Day Is an Occasion.",
    description:
      "A beautiful saree for an ordinary day. A lehenga for a special evening. A suit for a family celebration.",
    signature: "Celebrate yourself. Celebrate your moments. Celebrate each day.",
    image: IMG.editorial3,
    ctaLabel: "Shop sarees",
    ctaHref: "/saree",
    tone: "cream",
  },
  {
    id: "lb-6",
    eyebrow: "Brand Book · Crafted in Kolkata",
    title: "Crafted in Kolkata. Celebrated Everywhere.",
    description:
      "We don't simply source fashion. We create it — from design and craftsmanship to finishing, rooted in tradition and created for today.",
    signature: "Every beautiful garment has a story behind the stitches.",
    image: IMG.editorial4,
    ctaLabel: "Discover the collection",
    ctaHref: "/premium-design-collection",
    tone: "brown",
  },
];

/* ----------------------------- Insta feed ----------------------------- */

export const INSTA_POSTS: InstaPost[] = [
  {
    id: "ig-1",
    image: IMG.craft1,
    caption: "Behind the loom in Varanasi — 14 days for one pallu.",
    likes: 2840,
    comments: 96,
    href: BRAND.instagram,
  },
  {
    id: "ig-2",
    image: IMG.craft2,
    caption: "Aditi in the Ivory Chikankari 3 piece. Bridal shower ready.",
    likes: 1962,
    comments: 74,
    href: BRAND.instagram,
  },
  {
    id: "ig-3",
    image: IMG.craft3,
    caption: "New in — Blush Organza with hand painted florals.",
    likes: 3410,
    comments: 141,
    href: BRAND.instagram,
  },
  {
    id: "ig-4",
    image: IMG.craft4,
    caption: "Mirror work close-up from the Kutch capsule.",
    likes: 1508,
    comments: 52,
    href: BRAND.instagram,
  },
  {
    id: "ig-5",
    image: IMG.craft5,
    caption: "Trunk show, Bandra store. Saturdays, 11am–7pm.",
    likes: 2211,
    comments: 88,
    href: BRAND.instagram,
  },
  {
    id: "ig-6",
    image: IMG.craft6,
    caption: "The Scarlet Bridal Lehenga, styled three ways.",
    likes: 4025,
    comments: 203,
    href: BRAND.instagram,
  },
];

/* --------------------------- Facebook Live ---------------------------- */

export const LIVE_SCHEDULE = {
  nextStreamLabel: "Every Friday · 8:00 PM IST",
  nextStreamTitle: "Bridal Trousseau Live — Autumn Edit",
  description:
    "Shop the new arrivals as we drape them on camera, ask for fabric close-ups in the comments, and reserve pieces live with a comment code.",
  thumbnail: IMG.editorial2,
  viewers: "4.2k",
  replays: [
    { id: "r1", title: "Kanjivaram Weaving Special", duration: "48:12", image: IMG.craft1 },
    { id: "r2", title: "Chikankari Suits Under ₹8k", duration: "36:40", image: IMG.suit1 },
    { id: "r3", title: "Sangeet Lehenga Styling", duration: "52:05", image: IMG.lehenga2 },
  ],
};

/* --------------------------- Order tracking --------------------------- */

/** Demo order used by the tracking dialog and `/track-order`. */
export const DEMO_ORDER: TrackedOrder = {
  id: "UB-2026-84120",
  placedOn: "16 Aug 2026",
  courier: "BlueDart Express",
  awb: "BD8841203771",
  estimatedDelivery: "24 Aug 2026",
  items: [
    { title: "Ivory Chikankari 3 Piece Suit Set", qty: 1, image: IMG.suit1 },
    { title: "Rani Pink Kanjivaram Silk Saree", qty: 1, image: IMG.saree1 },
  ],
  stages: [
    {
      label: "Order confirmed",
      description: "Payment received and order logged with the studio.",
      date: "16 Aug, 10:24 AM",
      done: true,
    },
    {
      label: "Quality check & packing",
      description: "Pieces steamed, inspected and packed in cloth bags.",
      date: "18 Aug, 04:10 PM",
      done: true,
    },
    {
      label: "Shipped",
      description: "Handed to BlueDart Express from our Mumbai warehouse.",
      date: "19 Aug, 09:02 AM",
      done: true,
    },
    {
      label: "Out for delivery",
      description: "Arriving with your local delivery partner.",
      date: "Expected 24 Aug",
      done: false,
    },
    {
      label: "Delivered",
      description: "Signature required at handover.",
      date: "Expected 24 Aug",
      done: false,
    },
  ],
};

/* ------------------------------- Footer ------------------------------- */

export const FOOTER_LINKS = {
  shop: [
    { label: "Saree", href: "/saree" },
    { label: "Suits", href: "/suits" },
    { label: "Premium Design Collection", href: "/premium-design-collection" },
    { label: "Indo Western", href: "/indo-western" },
    { label: "Lehenga", href: "/lehenga" },
  ],
  help: [
    { label: "Track your order", href: "/track-order" },
    // Opens the size-guide pop-up (components/ui/SizeGuideModal.tsx) instead of a page.
    { label: "Size guide", href: "#size-guide", action: "size-guide" },
    { label: "Shipping & delivery", href: "/track-order" },
    { label: "Returns & exchange", href: "/track-order" },
    { label: "Contact us", href: "/track-order" },
  ],
  about: [
    { label: "Our story", href: "/premium-design-collection" },
    { label: "Artisan partners", href: "/premium-design-collection" },
    { label: "Exhibitions & pop-ups", href: "/#exhibition" },
    { label: "Live Shopping", href: "/#live-shopping" },
  ],
  policies: [
    { label: "Privacy Policy", href: "/track-order" },
    { label: "Terms of Service", href: "/track-order" },
    { label: "Refund Policy", href: "/track-order" },
  ],
};

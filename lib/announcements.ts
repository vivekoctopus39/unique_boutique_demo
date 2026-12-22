import { connection } from "next/server";
import db from "@/lib/db";
import { getHomeExhibitions, type ExhibitionHighlight } from "@/lib/highlights";
import type { CategorySlug } from "@/types";

export type AnnouncementItem =
  | { kind: "shipping"; id: string; threshold: number }
  | { kind: "message"; id: string; text: string }
  | {
      kind: "sale";
      id: string;
      name: string;
      discountPercent: number;
      tagline: string;
      status: "live" | "upcoming";
      startsAt: string;
      endsAt: string;
    }
  | ({ kind: "exhibition" } & ExhibitionHighlight)
  | { kind: "prebooking"; id: string; fromAmount: number }
  | { kind: "new-arrival"; id: string; title: string; image: string; category: CategorySlug };

export type Announcements = {
  /** How long each message takes to scroll past in the marquee. */
  intervalMs: number;
  items: AnnouncementItem[];
};

const FALLBACK: Announcements = {
  intervalMs: 5000,
  items: [{ kind: "shipping", id: "shipping", threshold: 4999 }],
};

/**
 * Messages for the dark strip above the logo, in rotation order. All of it is
 * managed in the admin app: Settings → "Top announcement bar" (what to show and
 * how fast), Festival Sales ("Show in the top announcement bar"), Exhibitions ("Highlight in the top sliding bar") and the
 * product form's "New arrival" checkbox.
 */
export async function getAnnouncements(): Promise<Announcements> {
  await connection();
  try {
    const settings = await db.query<{
      announce_interval_ms: number;
      announce_show_shipping: boolean;
      announce_show_sale: boolean;
      announce_show_new_arrivals: boolean;
      announce_show_prebooking: boolean;
      announce_new_arrivals_count: number;
      announce_message: string;
      free_shipping_threshold: string;
      shipping_fee: string;
    }>(
      `SELECT announce_interval_ms, announce_show_shipping, announce_show_sale,
              announce_show_new_arrivals, announce_new_arrivals_count, announce_message,
              announce_show_prebooking,
              free_shipping_threshold, shipping_fee
       FROM store_settings WHERE id LIMIT 1`,
    );
    const s = settings.rows[0];
    if (!s) return FALLBACK;

    const [sale, exhibitions, arrivals, prebooking] = await Promise.all([
      s.announce_show_sale ? loadSale() : Promise.resolve(null),
      getHomeExhibitions(),
      s.announce_show_new_arrivals ? loadNewArrivals(s.announce_new_arrivals_count) : Promise.resolve([]),
      s.announce_show_prebooking ? loadPrebooking() : Promise.resolve(null),
    ]);

    const items: AnnouncementItem[] = [];
    if (sale) items.push(sale);
    items.push(...exhibitions.map((e) => ({ kind: "exhibition" as const, ...e })));
    if (prebooking) items.push(prebooking);
    // Free shipping only makes sense while there is a fee to waive.
    if (s.announce_show_shipping && Number(s.shipping_fee) > 0) {
      items.push({ kind: "shipping", id: "shipping", threshold: Number(s.free_shipping_threshold) });
    }
    if (s.announce_message.trim()) items.push({ kind: "message", id: "message", text: s.announce_message.trim() });
    items.push(...arrivals);

    return { intervalMs: s.announce_interval_ms, items };
  } catch {
    // Also lands here before `npm run db:migrate` has added the announcement columns.
    console.error("Loading the announcement bar failed; using the default message");
    return FALLBACK;
  }
}

/** The festival sale the admin highlighted: a live one (ending soonest) wins over an upcoming one. */
async function loadSale(): Promise<AnnouncementItem | null> {
  const result = await db.query<{
    id: string;
    festival_name: string;
    discount_percent: string;
    home_tagline: string;
    is_live: boolean;
    starts_at: Date;
    ends_at: Date;
  }>(
    `SELECT fs.id, fs.festival_name, fs.discount_percent, fs.home_tagline, fs.starts_at, fs.ends_at,
            fs.starts_at <= NOW() AS is_live
     FROM festival_sales fs
     WHERE fs.show_on_home AND fs.stopped_at IS NULL AND fs.ends_at > NOW()
     ORDER BY (fs.starts_at <= NOW()) DESC,
              CASE WHEN fs.starts_at <= NOW() THEN fs.ends_at ELSE fs.starts_at END
     LIMIT 1`,
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    kind: "sale",
    id: `sale-${row.id}`,
    name: row.festival_name,
    discountPercent: Number(row.discount_percent),
    tagline: row.home_tagline,
    status: row.is_live ? "live" : "upcoming",
    startsAt: new Date(row.starts_at).toISOString(),
    endsAt: new Date(row.ends_at).toISOString(),
  };
}

/** "Pre-booking available" with the lowest booking amount; null when every slot is taken. */
async function loadPrebooking(): Promise<AnnouncementItem | null> {
  const result = await db.query<{ from_amount: string | null }>(
    `SELECT MIN(p.prebook_deposit) AS from_amount
     FROM products p
     WHERE p.is_published AND p.prebook_deposit > 0 AND p.prebook_slots_left > 0
       AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = p.category AND NOT c.is_visible)`,
  );
  const from = result.rows[0]?.from_amount;
  return from ? { kind: "prebooking", id: "prebooking", fromAmount: Number(from) } : null;
}

/** A product is announced as new for this long after it was added; then it leaves the bar by itself. */
const NEW_ARRIVAL_DAYS = 7;

/** Newest products ticked "New arrival" in the admin product form and added in the last week. */
async function loadNewArrivals(limit: number): Promise<AnnouncementItem[]> {
  const result = await db.query<{ id: string; title: string; image_url: string; category: CategorySlug }>(
    `SELECT id, title, image_url, category
     FROM products
     WHERE is_published AND is_new_arrival
       AND created_at > NOW() - make_interval(days => $2)
     ORDER BY created_at DESC, id
     LIMIT $1`,
    [limit, NEW_ARRIVAL_DAYS],
  );
  return result.rows.map((row) => ({
    kind: "new-arrival",
    id: `new-${row.id}`,
    title: row.title,
    image: row.image_url,
    category: row.category,
  }));
}

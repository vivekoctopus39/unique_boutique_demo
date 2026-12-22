import { connection } from "next/server";
import db from "@/lib/db";
import { LOOKBOOK_SLIDES } from "@/data/site";
import type { LookbookSlide } from "@/types";

/**
 * Slides of the carousel at the top of the home page: the published ones, in the
 * admin's order (admin → Hero Slider). Falls back to the built-in brand book slides
 * when the table is missing (before `npm run db:migrate`) or the query fails.
 * An admin who hides every slide gets an empty list, and the carousel is not shown.
 */
export async function getHeroSlides(): Promise<LookbookSlide[]> {
  await connection();
  try {
    const result = await db.query<{
      id: string;
      eyebrow: string;
      title: string;
      description: string;
      signature: string;
      image_url: string;
      cta_label: string;
      cta_href: string;
      tone: LookbookSlide["tone"];
    }>(
      `SELECT id, eyebrow, title, description, signature, image_url, cta_label, cta_href, tone
       FROM hero_slides
       WHERE is_published
       ORDER BY position, id
       LIMIT 12`,
    );
    return result.rows.map((row) => ({
      id: `hero-${row.id}`,
      eyebrow: row.eyebrow,
      title: row.title,
      description: row.description,
      signature: row.signature || undefined,
      image: row.image_url,
      ctaLabel: row.cta_label,
      ctaHref: row.cta_href,
      tone: row.tone,
    }));
  } catch {
    console.error("Loading the hero slides failed");
    return LOOKBOOK_SLIDES;
  }
}

import { connection } from "next/server";
import db from "@/lib/db";
import type { CategorySlug } from "@/types";

export type ShowcaseVideo = {
  id: string;
  title: string;
  video: string;
  poster: string;
  /** Collection page of the product in the video, for "Shop now". Null when none is linked. */
  shopHref: string | null;
};

/** Published showcase videos in the admin's order (admin → Showcase Videos). */
export async function getShowcaseVideos(): Promise<ShowcaseVideo[]> {
  await connection();
  try {
    const result = await db.query<{
      id: string;
      title: string;
      video_url: string;
      poster_url: string;
      category: CategorySlug | null;
    }>(
      // A hidden product keeps its video but loses the "Shop now" link.
      `SELECT v.id, v.title, v.video_url, v.poster_url,
              CASE WHEN p.is_published THEN p.category END AS category
       FROM showcase_videos v
       LEFT JOIN products p ON p.id = v.product_id
       WHERE v.is_published
       ORDER BY v.position, v.id
       LIMIT 20`,
    );
    return result.rows.map((row) => ({
      id: `sv-${row.id}`,
      title: row.title,
      video: row.video_url,
      poster: row.poster_url,
      shopHref: row.category ? `/${row.category}` : null,
    }));
  } catch {
    // Also lands here before `npm run db:migrate` has created the table.
    console.error("Loading showcase videos failed");
    return [];
  }
}

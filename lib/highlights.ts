import { connection } from "next/server";
import db from "@/lib/db";

export type ExhibitionHighlight = {
  id: string;
  city: string;
  state: string;
  venue: string;
  area: string;
  timing: string;
  image: string;
  tagline: string;
  status: "live" | "upcoming";
  startDate: string;
  endDate: string;
};

/**
 * Exhibitions promoted in the sliding announcement bar (lib/announcements.ts): published,
 * ticked "Highlight at top of homepage", on now or upcoming, soonest first, at most two.
 */
export async function getHomeExhibitions(): Promise<ExhibitionHighlight[]> {
  await connection();
  try {
    const result = await db.query<{
      id: string;
      city: string;
      state: string;
      venue: string;
      area: string;
      timing: string;
      image_url: string;
      home_tagline: string;
      is_live: boolean;
      start_label: string;
      end_label: string;
    }>(
      // Dates formatted in SQL: node-postgres turns DATE into a local-midnight Date, which can shift a day.
      `SELECT id, city, state, venue, area, timing, image_url, home_tagline,
              start_date <= (NOW() AT TIME ZONE 'Asia/Kolkata')::date AS is_live,
              to_char(start_date, 'FMDD Mon YYYY') AS start_label,
              to_char(end_date, 'FMDD Mon YYYY') AS end_label
       FROM exhibitions
       WHERE is_published AND show_on_home
         AND end_date >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date
       ORDER BY start_date, id
       LIMIT 2`,
    );
    return result.rows.map((row) => ({
      id: `ex-${row.id}`,
      city: row.city,
      state: row.state,
      venue: row.venue,
      area: row.area,
      timing: row.timing,
      image: row.image_url,
      tagline: row.home_tagline,
      status: row.is_live ? "live" : "upcoming",
      startDate: row.start_label,
      endDate: row.end_label,
    }));
  } catch {
    console.error("Loading the homepage exhibition highlights failed");
    return [];
  }
}

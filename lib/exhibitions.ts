import { connection } from "next/server";
import db from "@/lib/db";
import type { Exhibition } from "@/data/exhibitions";

/**
 * Published exhibitions from the database (managed in the admin app).
 * Status comes from the dates: an exhibition is "past" once its last day has
 * ended in India time, so nothing needs flipping by hand.
 */
export async function getExhibitions(): Promise<{ upcoming: Exhibition[]; past: Exhibition[] }> {
  await connection();
  try {
    const result = await db.query<{
      id: string;
      city: string;
      state: string;
      venue: string;
      area: string;
      start_label: string;
      end_label: string;
      timing: string;
      image_url: string;
      is_past: boolean;
    }>(
      // Formatted in SQL: node-postgres turns DATE into a local-midnight Date, which can shift a day.
      `SELECT id, city, state, venue, area, timing, image_url,
              to_char(start_date, 'FMDD Mon YYYY') AS start_label,
              to_char(end_date, 'FMDD Mon YYYY') AS end_label,
              end_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::date AS is_past
       FROM exhibitions
       WHERE is_published
       ORDER BY start_date`,
    );
    const all: Exhibition[] = result.rows.map((row) => ({
      id: `ex-${row.id}`,
      city: row.city,
      state: row.state,
      venue: row.venue,
      area: row.area,
      startDate: row.start_label,
      endDate: row.end_label,
      timing: row.timing,
      image: row.image_url,
      status: row.is_past ? "past" : "upcoming",
    }));
    return {
      upcoming: all.filter((e) => e.status === "upcoming"),
      // Most recent first for the past tab.
      past: all.filter((e) => e.status === "past").reverse(),
    };
  } catch {
    console.error("Loading exhibitions failed");
    return { upcoming: [], past: [] };
  }
}

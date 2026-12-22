import { connection } from "next/server";
import db from "@/lib/db";

export type Review = {
  id: string;
  customerName: string;
  location: string;
  rating: number;
  body: string;
  image: string;
  date: string;
};

/**
 * Published customer reviews, newest first. Only admins can write them
 * (admin app → Reviews); the storefront never accepts reviews itself.
 */
export async function getReviews(limit = 12): Promise<Review[]> {
  await connection();
  try {
    const result = await db.query<{
      id: string;
      customer_name: string;
      location: string;
      rating: number;
      body: string;
      image_url: string;
      date_label: string;
    }>(
      // Formatted in SQL: node-postgres turns DATE into a local-midnight Date, which can shift a day.
      `SELECT id, customer_name, location, rating, body, image_url,
              to_char(review_date, 'FMDD Mon YYYY') AS date_label
       FROM reviews
       WHERE is_published
       ORDER BY review_date DESC, id DESC
       LIMIT $1`,
      [limit],
    );
    return result.rows.map((row) => ({
      id: `rv-${row.id}`,
      customerName: row.customer_name,
      location: row.location,
      rating: row.rating,
      body: row.body,
      image: row.image_url,
      date: row.date_label,
    }));
  } catch {
    // Also lands here before `npm run db:migrate` has created the table.
    console.error("Loading reviews failed");
    return [];
  }
}

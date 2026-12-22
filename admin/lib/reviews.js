/** Shared pieces of the admin review routes. */
import { badRequest, str } from "./http.js";

const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);
const isIsoDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

export const SELECT = `
  SELECT id, customer_name, location, rating, body, image_url, is_published, updated_at,
         to_char(review_date, 'YYYY-MM-DD') AS review_date
  FROM reviews`;

export const toDto = (r) => ({
  id: String(r.id),
  customerName: r.customer_name,
  location: r.location,
  rating: r.rating,
  body: r.body,
  imageUrl: r.image_url,
  reviewDate: r.review_date,
  isPublished: r.is_published,
  updatedAt: r.updated_at,
});

/** Validates an add/edit form body. */
export function parseReview(body = {}) {
  const customerName = str(body.customerName, 80);
  const location = str(body.location, 80);
  // Keep the reviewer's line breaks; only trim the ends.
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 1000) : "";
  const imageUrl = str(body.imageUrl, 500);
  const rating = Number(body.rating);
  if (customerName.length < 2) throw badRequest("Enter the customer's name.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest("Choose a rating from 1 to 5 stars.");
  if (text.length < 10) throw badRequest("Write the review (at least 10 characters).");
  if (imageUrl && !isImageUrl(imageUrl)) throw badRequest("The photo upload didn't work. Upload it again.");
  if (!isIsoDate(body.reviewDate)) throw badRequest("Choose the review date.");
  return {
    customerName,
    location,
    rating,
    body: text,
    imageUrl,
    reviewDate: body.reviewDate,
    isPublished: body.isPublished !== false,
  };
}

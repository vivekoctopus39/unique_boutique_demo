/** Shared pieces of the admin showcase-video routes. */
import { badRequest, str } from "./http.js";

// An uploaded clip (/api/videos/:id) or a direct https link to an MP4/WebM file.
const isVideoUrl = (v) => /^\/api\/videos\/\d+$/.test(v) || /^https:\/\/[^\s]+\.(mp4|webm)(\?[^\s]*)?$/i.test(v);
const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);

export const SELECT = `
  SELECT v.id, v.title, v.video_url, v.poster_url, v.product_id, v.position, v.is_published, v.updated_at,
         p.title AS product_title, p.category AS product_category
  FROM showcase_videos v
  LEFT JOIN products p ON p.id = v.product_id`;

export const toDto = (v) => ({
  id: String(v.id),
  title: v.title,
  videoUrl: v.video_url,
  posterUrl: v.poster_url,
  productId: v.product_id ?? "",
  productTitle: v.product_title ?? "",
  productCategory: v.product_category ?? "",
  position: v.position,
  isPublished: v.is_published,
  updatedAt: v.updated_at,
});

/** Validates an add/edit form body. */
export function parseShowcase(body = {}) {
  const title = str(body.title, 120);
  const videoUrl = str(body.videoUrl, 500);
  const posterUrl = str(body.posterUrl, 500);
  const productId = str(body.productId, 64);
  if (title.length < 2) throw badRequest("Enter a title for the video.");
  if (!isVideoUrl(videoUrl)) throw badRequest("Upload the video (MP4 or WebM).");
  if (posterUrl && !isImageUrl(posterUrl)) throw badRequest("The cover image upload didn't work. Upload it again.");
  return { title, videoUrl, posterUrl, productId: productId || null, isPublished: body.isPublished !== false };
}

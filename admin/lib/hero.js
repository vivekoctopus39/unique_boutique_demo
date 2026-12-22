/** Shared pieces of the admin hero-slider routes. */
import { badRequest, str } from "./http.js";

export const TONES = ["cream", "blush", "brown", "rose"];

// An uploaded photo (/api/images/:id) or a direct https link.
const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);
// A page on the store ("/lehenga") or a full https link.
const isLink = (v) => /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v);

export const SELECT = `
  SELECT id, eyebrow, title, description, signature, image_url, cta_label, cta_href, tone, position, is_published, updated_at
  FROM hero_slides`;

export const toDto = (s) => ({
  id: String(s.id),
  eyebrow: s.eyebrow,
  title: s.title,
  description: s.description,
  signature: s.signature,
  imageUrl: s.image_url,
  ctaLabel: s.cta_label,
  ctaHref: s.cta_href,
  tone: s.tone,
  position: s.position,
  isPublished: s.is_published,
  updatedAt: s.updated_at,
});

/** Validates an add/edit form body. */
export function parseSlide(body = {}) {
  const title = str(body.title, 120);
  const imageUrl = str(body.imageUrl, 500);
  const ctaLabel = str(body.ctaLabel, 40) || "Shop now";
  const ctaHref = str(body.ctaHref, 300) || "/";
  const tone = TONES.includes(body.tone) ? body.tone : "cream";
  if (title.length < 2) throw badRequest("Enter a headline for the slide.");
  if (!isImageUrl(imageUrl)) throw badRequest("Upload a photo for the slide.");
  if (!isLink(ctaHref)) throw badRequest('The button link must start with "/" (e.g. /lehenga) or "https://".');
  return {
    eyebrow: str(body.eyebrow, 80),
    title,
    description: str(body.description, 400),
    signature: str(body.signature, 140),
    imageUrl,
    ctaLabel,
    ctaHref,
    tone,
    isPublished: body.isPublished !== false,
  };
}

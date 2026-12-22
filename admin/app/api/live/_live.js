import { badRequest, str } from "../../../lib/http.js";

export const PLATFORMS = ["facebook", "instagram"];
const MAX_REPLAYS = 3;

const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);

export const toDto = (c) => ({
  platform: c.platform,
  isEnabled: c.is_enabled,
  isLiveNow: c.is_live_now,
  title: c.title,
  scheduleLabel: c.schedule_label,
  description: c.description,
  coverImageUrl: c.cover_image_url,
  watchUrl: c.watch_url,
  videoUrl: c.video_url,
  replays: Array.isArray(c.replays) ? c.replays : [],
  updatedAt: c.updated_at,
});

function httpsUrl(value, label) {
  const text = str(value, 300);
  if (!text) return "";
  if (!/^https:\/\/[^\s]+$/.test(text)) throw badRequest(`${label} must be a full https:// link.`);
  return text;
}

/** Validates everything but the Facebook video link (that one needs a network check). */
export function parseChannel(platform, body = {}) {
  const name = platform === "facebook" ? "Facebook" : "Instagram";
  const coverImageUrl = str(body.coverImageUrl, 500);
  if (coverImageUrl && !isImageUrl(coverImageUrl)) throw badRequest("The cover picture upload didn't work. Upload it again.");

  const replays = (Array.isArray(body.replays) ? body.replays : [])
    .map((r, i) => {
      const title = str(r?.title, 100);
      const url = httpsUrl(r?.url, `Recorded stream ${i + 1} link`);
      const image = str(r?.image, 500);
      if (!title && !url) return null; // an empty row is simply skipped
      if (!title) throw badRequest(`Give recorded stream ${i + 1} a title.`);
      if (!url) throw badRequest(`Add a link for "${title}".`);
      if (image && !isImageUrl(image)) throw badRequest(`The picture for "${title}" didn't upload. Upload it again.`);
      return { title, url, image };
    })
    .filter(Boolean);
  if (replays.length > MAX_REPLAYS) throw badRequest(`Show at most ${MAX_REPLAYS} recorded streams.`);

  return {
    isEnabled: body.isEnabled !== false,
    isLiveNow: body.isLiveNow === true,
    title: str(body.title, 120),
    scheduleLabel: str(body.scheduleLabel, 80),
    description: str(body.description, 400),
    coverImageUrl,
    watchUrl: httpsUrl(body.watchUrl, `${name} live link`),
    replays,
  };
}

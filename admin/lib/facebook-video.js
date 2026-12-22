/** Checks and cleans up an admin-pasted Facebook video / live link (admin → Live Shopping). */
import { badRequest, str } from "./http.js";

const FACEBOOK_HOSTS = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"]);

/** "" when empty; throws unless the link points to one Facebook video, live stream or reel. */
export function facebookVideoUrl(value) {
  const text = str(value, 300);
  if (!text) return "";
  let u;
  try { u = new URL(text); } catch { throw badRequest("The Facebook video link must be a full https:// link."); }
  if (u.protocol !== "https:") throw badRequest("The Facebook video link must be a full https:// link.");
  const path = u.pathname;
  const ok =
    (u.hostname === "fb.watch" && path.length > 1) ||
    (FACEBOOK_HOSTS.has(u.hostname) &&
      (/\/videos\/[^/]+/.test(path) || /^\/reel\/[^/]+/.test(path) || /^\/share\/[vr]\/[^/]+/.test(path) ||
        (path.startsWith("/watch") && u.searchParams.has("v"))));
  if (!ok) {
    throw badRequest(
      "The Facebook video link must point to one video, e.g. https://www.facebook.com/yourpage/videos/1234567890 — a page link can't be played on the website.",
    );
  }
  return text;
}

/** A direct link to one video (not a share shortcut), trimmed of tracking parameters, or null. */
function directVideoUrl(text) {
  let u;
  try { u = new URL(text); } catch { return null; }
  if (u.protocol !== "https:" || !FACEBOOK_HOSTS.has(u.hostname)) return null;
  const path = u.pathname;
  if (/\/videos\/[^/]+/.test(path) || /^\/reel\/[^/]+/.test(path)) {
    return `https://www.facebook.com${path}`;
  }
  if (path.startsWith("/watch") && u.searchParams.get("v")) {
    return `https://www.facebook.com${path}?v=${encodeURIComponent(u.searchParams.get("v"))}`;
  }
  return null;
}

/**
 * Share shortcuts (Share → Copy link: /share/v/…, /share/r/…, fb.watch/…) open fine in a
 * browser, but Facebook's embedded player can't follow them and shows "Video unavailable".
 * Follow the redirect once, on save, and store the video's real address instead.
 * If Facebook doesn't answer, the pasted link is kept so saving never fails because of this.
 */
export async function resolveFacebookShareLink(text) {
  if (!text) return text;
  const direct = directVideoUrl(text);
  if (direct) return direct;
  let next = text;
  for (let hop = 0; hop < 4; hop++) {
    let response;
    try {
      response = await fetch(next, {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        // Facebook answers its own link-preview crawler with a plain redirect; a browser
        // user agent gets a login wall instead.
        headers: { "User-Agent": "facebookexternalhit/1.1" },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      return text;
    }
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return text;
    next = new URL(location, next).toString();
    const resolved = directVideoUrl(next);
    if (resolved) return resolved;
  }
  return text;
}

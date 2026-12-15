/**
 * Facebook only lets a specific public video / live stream be embedded (not a whole page),
 * through its video plugin. These helpers turn an admin-pasted link into the plugin URL.
 */

const FACEBOOK_HOSTS = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"]);

/** True for links to a single Facebook video, live stream or reel. */
export function isFacebookVideoUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.hostname === "fb.watch") return url.pathname.length > 1;
  if (!FACEBOOK_HOSTS.has(url.hostname)) return false;
  const path = url.pathname;
  return (
    /\/videos\/[^/]+/.test(path) ||
    /^\/reel\/[^/]+/.test(path) ||
    /^\/share\/[vr]\/[^/]+/.test(path) ||
    (path.startsWith("/watch") && url.searchParams.has("v"))
  );
}

/** The embeddable player URL for a Facebook video link, or null if it isn't one. */
export function facebookEmbedUrl(videoUrl: string, options: { autoplay?: boolean } = {}): string | null {
  if (!videoUrl || !isFacebookVideoUrl(videoUrl)) return null;
  const params = new URLSearchParams({ href: videoUrl, show_text: "false", width: "1280", t: "0" });
  // Browsers only allow autoplay without a tap when the video starts muted; the player
  // shows an unmute button. Used for live broadcasts so visitors see the stream at once.
  if (options.autoplay) {
    params.set("autoplay", "true");
    params.set("mute", "1");
  }
  return `https://www.facebook.com/plugins/video.php?${params.toString()}`;
}

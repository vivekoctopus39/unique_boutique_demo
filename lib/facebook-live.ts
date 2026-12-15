// Server-only: reads FACEBOOK_PAGE_ACCESS_TOKEN. Import it only from server components / route handlers.
import { facebookEmbedUrl } from "@/lib/facebook";

/**
 * Works out what the home page's Facebook Live player should show.
 *
 * 1. If FACEBOOK_PAGE_ID + FACEBOOK_PAGE_ACCESS_TOKEN are set, ask the Graph API whether the
 *    page is broadcasting right now. If it is, that stream plays automatically — nobody has to
 *    paste a link.
 * 2. Otherwise (or when not live), the video link pasted in admin → Settings is used.
 * 3. Otherwise nothing: the section shows its picture and "Watch on Facebook" button.
 *
 * The token stays on the server; the browser only ever sees the public embed URL.
 */

export interface LiveState {
  /** True only when Facebook confirmed the page is broadcasting right now. */
  live: boolean;
  /** The video page on facebook.com (for the "Open on Facebook" button). */
  videoUrl: string | null;
  /** The embeddable player URL, or null to show the picture instead. */
  embedUrl: string | null;
  title: string | null;
}

const GRAPH_VERSION = process.env.FACEBOOK_GRAPH_VERSION || "v23.0";
const CACHE_MS = 30_000; // ask Facebook at most twice a minute, however many visitors there are

let cache: { at: number; value: { videoUrl: string; title: string | null } | null } | null = null;
let inflight: Promise<{ videoUrl: string; title: string | null } | null> | null = null;
let warned = false;

export const liveDetectionConfigured = () =>
  Boolean(process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_ACCESS_TOKEN);

/** The page's current live broadcast from the Graph API, or null. Cached for 30 s. */
async function fetchCurrentBroadcast(): Promise<{ videoUrl: string; title: string | null } | null> {
  if (!liveDetectionConfigured()) return null;
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  if (inflight) return inflight;

  inflight = (async () => {
    const params = new URLSearchParams({
      broadcast_status: '["LIVE"]',
      fields: "title,permalink_url,status",
      limit: "1",
      access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN!,
    });
    const pageId = encodeURIComponent(process.env.FACEBOOK_PAGE_ID!);
    try {
      const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pageId}/live_videos?${params}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      const body = (await response.json()) as {
        data?: { title?: string; permalink_url?: string; status?: string }[];
        error?: { message?: string; code?: number };
      };
      if (!response.ok || body.error) {
        // Never log the token or full URL; the code/message is enough to fix the setup.
        if (!warned) {
          console.error(`Facebook live check failed (${body.error?.code ?? response.status}): ${body.error?.message ?? "unknown error"}`);
          warned = true;
        }
        return null;
      }
      warned = false;
      const video = body.data?.find((v) => v.status === "LIVE" && v.permalink_url);
      if (!video?.permalink_url) return null;
      const videoUrl = new URL(video.permalink_url, "https://www.facebook.com").toString();
      return { videoUrl, title: video.title?.trim() || null };
    } catch {
      if (!warned) {
        console.error("Facebook live check failed: network error or timeout");
        warned = true;
      }
      return null;
    }
  })();

  try {
    const value = await inflight;
    cache = { at: Date.now(), value };
    return value;
  } finally {
    inflight = null;
  }
}

/** What the player should show right now. `manualVideoUrl` is the link pasted in admin Settings. */
export async function getLiveState(manualVideoUrl: string): Promise<LiveState> {
  const broadcast = await fetchCurrentBroadcast();
  if (broadcast) {
    const embedUrl = facebookEmbedUrl(broadcast.videoUrl, { autoplay: true });
    if (embedUrl) return { live: true, videoUrl: broadcast.videoUrl, embedUrl, title: broadcast.title };
  }
  const embedUrl = facebookEmbedUrl(manualVideoUrl);
  return embedUrl
    ? { live: false, videoUrl: manualVideoUrl, embedUrl, title: null }
    : { live: false, videoUrl: null, embedUrl: null, title: null };
}

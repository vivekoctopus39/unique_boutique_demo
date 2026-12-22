import { connection } from "next/server";
import db from "@/lib/db";
import { getLiveState, type LiveState } from "@/lib/facebook-live";

export type LivePlatform = "facebook" | "instagram";

export type LiveReplay = { title: string; url: string; image: string };

export type LiveChannel = {
  platform: LivePlatform;
  /** The admin ticked "We're live right now". */
  liveNow: boolean;
  title: string;
  scheduleLabel: string;
  description: string;
  cover: string;
  watchUrl: string;
  /** Facebook only: the video link pasted in admin, used when no broadcast is detected. */
  videoUrl: string;
  replays: LiveReplay[];
};

type Row = {
  platform: LivePlatform;
  is_enabled: boolean;
  is_live_now: boolean;
  title: string;
  schedule_label: string;
  description: string;
  cover_image_url: string;
  watch_url: string;
  video_url: string;
  replays: LiveReplay[] | null;
};

const toChannel = (r: Row): LiveChannel => ({
  platform: r.platform,
  liveNow: r.is_live_now,
  title: r.title,
  scheduleLabel: r.schedule_label,
  description: r.description,
  cover: r.cover_image_url,
  watchUrl: r.watch_url,
  videoUrl: r.video_url,
  replays: Array.isArray(r.replays) ? r.replays : [],
});

/** The enabled live cards (admin → Live Shopping), Facebook first. */
export async function getLiveChannels(): Promise<LiveChannel[]> {
  await connection();
  try {
    const result = await db.query<Row>(
      `SELECT platform, is_enabled, is_live_now, title, schedule_label, description,
              cover_image_url, watch_url, video_url, replays
       FROM live_channels
       WHERE is_enabled
       ORDER BY CASE platform WHEN 'facebook' THEN 0 ELSE 1 END`,
    );
    return result.rows.map(toChannel);
  } catch {
    // Also lands here before `npm run db:migrate` has created the table.
    console.error("Loading the live shopping cards failed");
    return [];
  }
}

/** The Facebook card's video link, for the player's once-a-minute live check. */
export async function getFacebookLiveState(): Promise<LiveState> {
  try {
    const result = await db.query<{ video_url: string }>(
      "SELECT video_url FROM live_channels WHERE platform = 'facebook' AND is_enabled",
    );
    return getLiveState(result.rows[0]?.video_url ?? "");
  } catch {
    return getLiveState("");
  }
}

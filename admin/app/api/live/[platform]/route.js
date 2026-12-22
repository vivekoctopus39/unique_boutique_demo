import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { notFound } from "../../../../lib/http.js";
import { facebookVideoUrl, resolveFacebookShareLink } from "../../../../lib/facebook-video.js";
import { PLATFORMS, parseChannel, toDto } from "../_live.js";

/** Saves one live card. Facebook also takes the video link that plays in its card. */
export const PUT = withAdmin(async (request, context) => {
  const { platform } = await context.params;
  if (!PLATFORMS.includes(platform)) throw notFound("Unknown platform.");
  const body = await request.json().catch(() => ({}));
  const c = parseChannel(platform, body);
  // Instagram live streams can't be embedded, so only Facebook keeps a video link.
  const videoUrl = platform === "facebook" ? await resolveFacebookShareLink(facebookVideoUrl(body.videoUrl)) : "";

  const result = await db.query(
    `INSERT INTO live_channels (platform, is_enabled, is_live_now, title, schedule_label, description,
                                cover_image_url, watch_url, video_url, replays, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, NOW())
     ON CONFLICT (platform) DO UPDATE SET
       is_enabled = EXCLUDED.is_enabled, is_live_now = EXCLUDED.is_live_now, title = EXCLUDED.title,
       schedule_label = EXCLUDED.schedule_label, description = EXCLUDED.description,
       cover_image_url = EXCLUDED.cover_image_url, watch_url = EXCLUDED.watch_url,
       video_url = EXCLUDED.video_url, replays = EXCLUDED.replays, updated_at = NOW()
     RETURNING *`,
    [platform, c.isEnabled, c.isLiveNow, c.title, c.scheduleLabel, c.description,
      c.coverImageUrl, c.watchUrl, videoUrl, JSON.stringify(c.replays)],
  );
  return NextResponse.json({ channel: toDto(result.rows[0]) });
});

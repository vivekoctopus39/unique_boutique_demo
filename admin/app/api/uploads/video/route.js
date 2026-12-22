import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest } from "../../../../lib/http.js";

// The most any admin video upload may be. Product hover clips cap themselves lower (20 MB) in the
// upload component; Showcase Videos use the full amount.
const MAX_VIDEO_MB = 50;
const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024;

function sniffVideo(buffer) {
  if (buffer.length > 12 && buffer.slice(4, 8).toString("ascii") === "ftyp") return "video/mp4";
  if (buffer.length > 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return "video/webm";
  return null;
}

export const POST = withAdmin(async (request) => {
  const formData = await request.formData().catch(() => null);
  if (!formData) throw badRequest("Choose a video to upload.");
  const file = formData.get("video");
  if (!file || typeof file === "string") throw badRequest("Choose a video to upload.");
  if (file.size > MAX_VIDEO_BYTES) throw badRequest(`Video must be ${MAX_VIDEO_MB} MB or smaller.`);
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = sniffVideo(buffer);
  if (!mime) throw badRequest("Only MP4 or WebM videos are allowed.");
  const result = await db.query(
    "INSERT INTO product_videos (mime, data, byte_size) VALUES ($1, $2, $3) RETURNING id",
    [mime, buffer, buffer.length],
  );
  return NextResponse.json({ url: `/api/videos/${result.rows[0].id}` }, { status: 201 });
});

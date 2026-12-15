import db from "../../../../lib/db.js";

const STREAM_CHUNK = 1024 * 1024;

export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) return new Response(null, { status: 404 });
  const meta = await db.query("SELECT mime, byte_size FROM product_videos WHERE id = $1", [id]);
  const video = meta.rows[0];
  if (!video) return new Response(null, { status: 404 });
  const size = video.byte_size;

  let start = 0;
  let end = size - 1;
  const rangeHeader = request.headers.get("range") ?? "";
  const range = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
  if (rangeHeader) {
    if (!range || (range[1] === "" && range[2] === "")) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    if (range[1] === "") {
      start = Math.max(0, size - Number(range[2]));
    } else {
      start = Number(range[1]);
      end = range[2] === "" ? Math.min(size - 1, start + STREAM_CHUNK - 1) : Math.min(Number(range[2]), size - 1);
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
  }

  const chunk = await db.query(
    "SELECT substring(data FROM $2 FOR $3) AS part FROM product_videos WHERE id = $1",
    [id, start + 1, end - start + 1],
  );

  return new Response(chunk.rows[0].part, {
    status: rangeHeader ? 206 : 200,
    headers: {
      "Content-Type": video.mime,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(rangeHeader ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
    },
  });
}

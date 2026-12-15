import db from "@/lib/db";

export const dynamic = "force-dynamic";

const CACHE = "public, max-age=31536000, immutable"; // a replaced clip gets a new id
/** Open-ended ranges ("bytes=N-") get at most this much; the browser asks for more as it plays. */
const STREAM_CHUNK = 1024 * 1024;

/**
 * Serves product hover videos uploaded through the admin app. Supports Range
 * requests, which browsers use to stream and seek (Safari requires them).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) return new Response("Not found", { status: 404 });

  try {
    const meta = await db.query<{ mime: string; byte_size: number }>(
      "SELECT mime, byte_size FROM product_videos WHERE id = $1",
      [id],
    );
    const video = meta.rows[0];
    if (!video) return new Response("Not found", { status: 404 });
    const size = video.byte_size;

    const header = request.headers.get("range");
    let start = 0;
    let end = size - 1;
    if (header) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(header);
      const unsatisfiable = () =>
        new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      if (!match || (match[1] === "" && match[2] === "")) return unsatisfiable();
      if (match[1] === "") {
        start = Math.max(0, size - Number(match[2])); // suffix range: the last N bytes
      } else {
        start = Number(match[1]);
        end = match[2] === "" ? Math.min(size - 1, start + STREAM_CHUNK - 1) : Math.min(Number(match[2]), size - 1);
      }
      if (start > end || start >= size) return unsatisfiable();
    }

    const chunk = await db.query<{ part: Buffer }>(
      "SELECT substring(data FROM $2 FOR $3) AS part FROM product_videos WHERE id = $1",
      [id, start + 1, end - start + 1],
    );

    return new Response(new Uint8Array(chunk.rows[0].part), {
      status: header ? 206 : 200,
      headers: {
        "Content-Type": video.mime,
        "Content-Length": String(end - start + 1),
        "Accept-Ranges": "bytes",
        "Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
        ...(header ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
      },
    });
  } catch {
    console.error("Video lookup failed");
    return new Response("Error", { status: 500 });
  }
}

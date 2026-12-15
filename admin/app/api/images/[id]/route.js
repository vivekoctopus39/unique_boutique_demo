import db from "../../../../lib/db.js";

export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) return new Response(null, { status: 404 });
  const result = await db.query("SELECT mime, data FROM product_images WHERE id = $1", [id]);
  const image = result.rows[0];
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

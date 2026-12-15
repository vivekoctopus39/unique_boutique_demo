import db from "@/lib/db";

export const dynamic = "force-dynamic";

/** Serves product photos uploaded through the admin app. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) return new Response("Not found", { status: 404 });

  try {
    const result = await db.query<{ mime: string; data: Buffer }>(
      "SELECT mime, data FROM product_images WHERE id = $1",
      [id],
    );
    const image = result.rows[0];
    if (!image) return new Response("Not found", { status: 404 });

    return new Response(new Uint8Array(image.data), {
      headers: {
        "Content-Type": image.mime,
        // Images are immutable: a replaced photo gets a new id.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("Image lookup failed");
    return new Response("Error", { status: 500 });
  }
}

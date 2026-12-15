import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { badRequest } from "../../../lib/http.js";

const MAX_BYTES = 5 * 1024 * 1024;

function sniff(buffer) {
  // JPEG
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  )) {
    return "image/png";
  }

  // WebP
  if (buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }

  // AVIF — preserve the original Express API's file-signature validation.
  if (buffer.length >= 16 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const boxSize = buffer.readUInt32BE(0);
    if (boxSize >= 16 && boxSize <= buffer.length) {
      const brands = [buffer.toString("ascii", 8, 12)];
      for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
        brands.push(buffer.toString("ascii", offset, offset + 4));
      }
      if (brands.includes("avif") || brands.includes("avis")) {
        return "image/avif";
      }
    }
  }

  return null;
}

export const POST = withAdmin(async (request) => {
  const formData = await request.formData().catch(() => null);
  if (!formData) throw badRequest("Choose an image to upload.");
  const file = formData.get("image");
  if (!file || typeof file === "string") throw badRequest("Choose an image to upload.");
  if (file.size > MAX_BYTES) throw badRequest("Image must be 5 MB or smaller.");
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buffer);
  if (!mime) throw badRequest("Only JPEG, PNG, WebP or AVIF images are allowed.");
  const result = await db.query(
    "INSERT INTO product_images (mime, data) VALUES ($1, $2) RETURNING id",
    [mime, buffer],
  );
  return NextResponse.json({ url: `/api/images/${result.rows[0].id}` }, { status: 201 });
});

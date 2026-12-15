import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { parseSaleId } from "../_sale.js";

/** Stops a live or upcoming sale; its discount ends immediately. */
export const PATCH = withAdmin(async (request, context) => {
  const id = parseSaleId((await context.params).id);
  const body = await request.json().catch(() => ({}));
  if (body?.action !== "stop") throw badRequest("Unknown action.");

  const result = await db.query(
    `UPDATE festival_sales SET stopped_at = NOW()
     WHERE id = $1 AND stopped_at IS NULL AND ends_at > NOW()`,
    [id],
  );
  if (!result.rowCount) {
    const exists = await db.query("SELECT 1 FROM festival_sales WHERE id = $1", [id]);
    if (!exists.rowCount) throw notFound("Festival sale not found.");
    throw badRequest("This sale has already finished.");
  }
  return NextResponse.json({ ok: true });
});

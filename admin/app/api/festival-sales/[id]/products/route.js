import { NextResponse } from "next/server";
import { withAdmin } from "../../../../../lib/auth.js";
import { transaction } from "../../../../../lib/db.js";
import { badRequest, notFound } from "../../../../../lib/http.js";
import { assertProductsAvailable, lockOpenSale, parseSaleId } from "../../_sale.js";

async function readProductId(request) {
  const body = await request.json().catch(() => ({}));
  const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
  if (!productId) throw badRequest("Choose a product.");
  return productId;
}

export const POST = withAdmin(async (request, context) => {
  const saleId = parseSaleId((await context.params).id);
  const productId = await readProductId(request);
  await transaction(async (client) => {
    await lockOpenSale(client, saleId);
    await assertProductsAvailable(client, [productId], saleId);
    await client.query(
      `INSERT INTO festival_sale_products (sale_id, product_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [saleId, productId],
    );
  });
  return NextResponse.json({ ok: true }, { status: 201 });
});

export const DELETE = withAdmin(async (request, context) => {
  const saleId = parseSaleId((await context.params).id);
  const productId = await readProductId(request);
  await transaction(async (client) => {
    await lockOpenSale(client, saleId);
    const removed = await client.query(
      "DELETE FROM festival_sale_products WHERE sale_id = $1 AND product_id = $2",
      [saleId, productId],
    );
    if (!removed.rowCount) throw notFound("That product isn't in this sale.");
  });
  return NextResponse.json({ ok: true });
});

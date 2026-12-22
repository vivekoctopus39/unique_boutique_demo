import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { SELECT, toDto } from "../../../../lib/tailor-fit.js";

/**
 * PATCH { action, price?, note? }
 *  - approve:          sets the final price (customer can then check out)
 *  - request_changes:  sends it back to the customer with a note
 *  - reject:           declines it, with a note
 * Only requests still under review (or sent back / approved but not yet ordered) can change.
 */
export const PATCH = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d{1,18}$/.test(id)) throw notFound("Request not found.");
  const body = await request.json().catch(() => ({}));
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 600) : "";

  let sql;
  let params;
  switch (body?.action) {
    case "approve": {
      const price = Math.round(Number(body.price) * 100) / 100;
      if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) throw badRequest("Enter the final price in ₹.");
      sql = `UPDATE tailor_fit_requests SET status = 'approved', approved_price = $2, admin_note = $3,
               reviewed_at = NOW(), updated_at = NOW()
             WHERE id = $1 AND status IN ('pending', 'changes_requested', 'approved')`;
      params = [id, price, note];
      break;
    }
    case "request_changes":
      if (note.length < 5) throw badRequest("Tell the customer what to change.");
      sql = `UPDATE tailor_fit_requests SET status = 'changes_requested', admin_note = $2,
               reviewed_at = NOW(), updated_at = NOW()
             WHERE id = $1 AND status IN ('pending', 'approved')`;
      params = [id, note];
      break;
    case "reject":
      if (note.length < 5) throw badRequest("Give the customer a short reason.");
      sql = `UPDATE tailor_fit_requests SET status = 'rejected', admin_note = $2,
               reviewed_at = NOW(), updated_at = NOW()
             WHERE id = $1 AND status IN ('pending', 'changes_requested', 'approved')`;
      params = [id, note];
      break;
    default:
      throw badRequest("Unknown action.");
  }

  const result = await db.query(sql, params);
  if (!result.rowCount) {
    const exists = await db.query("SELECT status FROM tailor_fit_requests WHERE id = $1", [id]);
    if (!exists.rowCount) throw notFound("Request not found.");
    throw badRequest(`This request is already ${exists.rows[0].status.replace("_", " ")} and can't be changed.`);
  }
  const row = await db.query(`${SELECT} WHERE t.id = $1`, [id]);
  return NextResponse.json({ request: toDto(row.rows[0]) });
});

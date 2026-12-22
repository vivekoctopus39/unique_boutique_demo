import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest } from "../../../../lib/http.js";

const TZ = "Asia/Kolkata";
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 731;

function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

function validDate(value) {
  const text = String(value);
  const d = new Date(`${text}T00:00:00Z`);
  if (!ISO.test(text) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== text) {
    throw badRequest("Enter valid dates.");
  }
  return text;
}

function parseRange(sp) {
  const to = sp.get("to") ? validDate(sp.get("to")) : todayIST();
  const from = sp.get("from") ? validDate(sp.get("from")) : addDays(to, -29);
  const days = daysBetween(from, to) + 1;
  if (days < 1) throw badRequest("The start date must be on or before the end date.");
  if (days > MAX_DAYS) throw badRequest("Pick a range of two years or less.");
  return { from, to };
}

const IN_RANGE = `o.placed_at >= ($1::date)::timestamp AT TIME ZONE '${TZ}'
              AND o.placed_at <  ($2::date + 1)::timestamp AT TIME ZONE '${TZ}'`;

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { from, to } = parseRange(sp);
  const { rows } = await db.query(
    `SELECT o.reference, to_char(o.placed_at AT TIME ZONE '${TZ}', 'YYYY-MM-DD HH24:MI') AS placed_at,
            o.status, o.contact_name, o.contact_email, o.contact_phone, o.ship_city, o.ship_state, o.ship_postal_code,
            (SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i WHERE i.order_id = o.id)::int AS items,
            o.subtotal, o.shipping_fee, o.total, o.payment_status,
            CASE WHEN o.payment_status = 'advance_paid' THEN o.balance_amount ELSE 0 END AS balance_due, o.courier, o.awb
     FROM orders o
     WHERE ${IN_RANGE} AND o.status <> 'pending_payment'
     ORDER BY o.placed_at`,
    [from, to],
  );
  const header = ["order_id", "placed_at_ist", "status", "customer", "email", "phone", "city", "state", "pin_code",
    "items", "subtotal", "shipping", "total", "payment_status", "prebooking_balance_due", "courier", "awb"];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push([r.reference, r.placed_at, r.status, r.contact_name, r.contact_email, r.contact_phone, r.ship_city,
      r.ship_state, r.ship_postal_code, r.items, r.subtotal, r.shipping_fee, r.total, r.payment_status, r.balance_due, r.courier, r.awb].map(csvCell).join(","));
  }
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${from}-to-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});

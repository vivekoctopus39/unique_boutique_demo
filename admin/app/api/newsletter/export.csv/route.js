import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { likePattern } from "../../../../lib/http.js";

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function filters(status) {
  const where = [];
  const params = [];
  if (status === "active") where.push("is_active");
  if (status === "unsubscribed") where.push("NOT is_active");
  return { whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { whereSql, params } = filters(sp.get("status") ?? "active");
  const result = await db.query(
    `SELECT email, is_active, source, subscribed_at, unsubscribed_at
     FROM newsletter_subscribers ${whereSql} ORDER BY subscribed_at`,
    params,
  );
  const lines = [
    ["email", "status", "source", "subscribed_at", "unsubscribed_at"].map(csvCell).join(","),
    ...result.rows.map((r) =>
      [
        r.email,
        r.is_active ? "subscribed" : "unsubscribed",
        r.source,
        r.subscribed_at?.toISOString(),
        r.unsubscribed_at?.toISOString() ?? "",
      ].map(csvCell).join(","),
    ),
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-subscribers-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});

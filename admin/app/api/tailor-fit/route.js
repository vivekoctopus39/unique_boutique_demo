import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { likePattern } from "../../../lib/http.js";
import { SELECT, STATUSES, toDto } from "../../../lib/tailor-fit.js";

/** GET ?status=&q= — Custom Tailor-Fit requests to review, with a count per status. */
export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const where = [];
  const params = [];
  const status = sp.get("status");
  if (STATUSES.includes(status)) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    const n = params.length;
    where.push(`(t.reference ILIKE $${n} OR t.contact_name ILIKE $${n} OR t.contact_phone ILIKE $${n} OR t.product_title ILIKE $${n})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, counts] = await Promise.all([
    // Oldest waiting first, so nothing sits in the queue forever.
    db.query(
      `${SELECT} ${whereSql}
       ORDER BY (t.status = 'pending') DESC, CASE WHEN t.status = 'pending' THEN t.updated_at END ASC, t.updated_at DESC
       LIMIT 200`,
      params,
    ),
    db.query("SELECT status, COUNT(*)::int AS n FROM tailor_fit_requests GROUP BY status"),
  ]);
  const byStatus = Object.fromEntries(counts.rows.map((r) => [r.status, r.n]));
  return NextResponse.json({
    counts: { all: counts.rows.reduce((s, r) => s + r.n, 0), ...byStatus },
    requests: rows.rows.map(toDto),
  });
});

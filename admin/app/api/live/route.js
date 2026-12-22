import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { toDto } from "./_live.js";

/** Both live cards (Facebook, Instagram) for the admin Live Shopping page. */
export const GET = withAdmin(async () => {
  const result = await db.query("SELECT * FROM live_channels ORDER BY platform");
  return NextResponse.json({ channels: result.rows.map(toDto) });
});

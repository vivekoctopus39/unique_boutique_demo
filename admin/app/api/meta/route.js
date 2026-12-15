import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import { CATEGORIES, SUIT_SUBTYPES, PREMIUM_LINES, BADGES, ORDER_STATUSES } from "../../../lib/catalog.js";

export const GET = withAdmin(async () => {
  return NextResponse.json({ categories: CATEGORIES, suitSubtypes: SUIT_SUBTYPES, premiumLines: PREMIUM_LINES, badges: BADGES, orderStatuses: ORDER_STATUSES });
});

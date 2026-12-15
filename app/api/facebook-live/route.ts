import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/settings";
import { getLiveState } from "@/lib/facebook-live";

/** GET /api/facebook-live — what the home page's live player should show right now. */
export async function GET() {
  const settings = await getStoreSettings();
  const state = await getLiveState(settings.facebookLiveVideo);
  return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
}

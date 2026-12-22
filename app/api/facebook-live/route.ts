import { NextResponse } from "next/server";
import { getFacebookLiveState } from "@/lib/live";

/** GET /api/facebook-live — what the home page's Facebook Live player should show right now. */
export async function GET() {
  const state = await getFacebookLiveState();
  return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
}

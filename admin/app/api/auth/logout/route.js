import { NextResponse } from "next/server";
import { clearCookieHeader } from "../../../../lib/auth.js";

export async function POST() {
  return NextResponse.json({ ok: true }, { headers: { "Set-Cookie": clearCookieHeader() } });
}

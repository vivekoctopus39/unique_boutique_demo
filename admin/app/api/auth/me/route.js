import { NextResponse } from "next/server";
import { getAdmin, clearCookieHeader } from "../../../../lib/auth.js";

export async function GET(request) {
  const admin = await getAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Please log in." }, { status: 401, headers: { "Set-Cookie": clearCookieHeader() } });
  }
  return NextResponse.json({
    admin: { id: String(admin.id), name: admin.full_name, email: admin.email },
    storeUrl: process.env.STOREFRONT_URL || "http://localhost:3000",
  });
}

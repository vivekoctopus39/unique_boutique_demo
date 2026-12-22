import { NextResponse } from "next/server";
import { getAdmin, clearCookieHeader } from "../../../../lib/auth.js";

let warned = false;

/** STOREFRONT_URL from admin/.env, without a trailing slash. "" (with one warning) if it isn't set. */
function storefrontUrl() {
  const url = (process.env.STOREFRONT_URL ?? "").trim().replace(/\/+$/, "");
  if (!url && !warned) {
    console.warn("STOREFRONT_URL is not set in admin/.env — the admin's 'View on store' links won't work.");
    warned = true;
  }
  return url;
}

export async function GET(request) {
  const admin = await getAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Please log in." }, { status: 401, headers: { "Set-Cookie": clearCookieHeader() } });
  }
  return NextResponse.json({
    admin: { id: String(admin.id), name: admin.full_name, email: admin.email },
    // The storefront address comes only from STOREFRONT_URL in admin/.env (restart the admin after changing it).
    storeUrl: storefrontUrl(),
  });
}

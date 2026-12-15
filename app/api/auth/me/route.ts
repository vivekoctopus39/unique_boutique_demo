import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Returns the logged-in customer, or `{ customer: null }` for guests. */
export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    return NextResponse.json({ customer });
  } catch {
    console.error("Session lookup failed");
    return NextResponse.json({ customer: null });
  }
}

import { NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

/** Tells the checkout whether online payment (Razorpay) is available. */
export async function GET() {
  return NextResponse.json({ online: isRazorpayConfigured() });
}

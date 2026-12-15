import { NextResponse } from "next/server";
import db from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * POST /api/newsletter { email } — footer signup.
 * Re-subscribing an unsubscribed address reactivates it. The response is the
 * same whether or not the email was already on the list, so the form can't be
 * used to check who is subscribed.
 */
export async function POST(request: Request) {
  let email = "";
  try {
    const body = await request.json();
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    await db.query(
      `INSERT INTO newsletter_subscribers (email, source) VALUES ($1, 'footer')
       ON CONFLICT (email) DO UPDATE
         SET is_active = TRUE,
             unsubscribed_at = NULL,
             subscribed_at = CASE WHEN newsletter_subscribers.is_active
                                  THEN newsletter_subscribers.subscribed_at ELSE NOW() END`,
      [email],
    );
    return NextResponse.json({ subscribed: true });
  } catch {
    console.error("Newsletter signup failed");
    return NextResponse.json({ error: "Couldn't subscribe right now. Please try again." }, { status: 500 });
  }
}

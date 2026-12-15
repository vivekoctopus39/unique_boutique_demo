import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import db from "@/lib/db";
import { AUTH_COOKIE_NAME, authCookieOptions, createSessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ error: "Password is required." }, { status: 400 });
    }

    const result = await db.query(
      `SELECT id, full_name, email, phone, gender, preferred_size, password_hash, is_active
       FROM customers
       WHERE email = $1
       LIMIT 1`,
      [email],
    );
    const customer = result.rows[0];
    if (!customer || typeof customer.password_hash !== "string") {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const passwordMatches = await bcrypt.compare(password, customer.password_hash);
    if (!passwordMatches) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (customer.is_active === false) {
      return NextResponse.json(
        { error: "This account has been deactivated. Please contact support." },
        { status: 403 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE_NAME, createSessionToken(customer.id), authCookieOptions());

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        gender: customer.gender,
        preferredSize: customer.preferred_size,
      },
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    console.error("Login failed");
    return NextResponse.json({ error: "Unable to log in." }, { status: 500 });
  }
}

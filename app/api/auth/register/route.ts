import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import db from "@/lib/db";
import { AUTH_COOKIE_NAME, authCookieOptions, createSessionToken } from "@/lib/auth";
import { isGender, isPreferredSize } from "@/lib/profile";

export const dynamic = "force-dynamic";

function normalizePhone(value: string) {
  return value.trim().replace(/[()\-\s]/g, "");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
    const password = typeof body.password === "string" ? body.password : "";
    const gender = isGender(body.gender) ? body.gender : null;
    const preferredSize = isPreferredSize(body.preferredSize) ? body.preferredSize : null;

    if (name.length < 2 || name.length > 100) {
      return NextResponse.json({ error: "Enter a valid full name." }, { status: 400 });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    // Indian mobile: exactly 10 digits, first digit 6–9.
    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid mobile number" },
        { status: 400 },
      );
    }
    if (!gender) {
      return NextResponse.json({ error: "Choose your gender." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: "Password must be 8 to 128 characters." }, { status: 400 });
    }

    const existing = await db.query(
      "SELECT id FROM customers WHERE email = $1 LIMIT 1",
      [email],
    );
    if (existing.rows.length) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const inserted = await db.query(
      `INSERT INTO customers (full_name, email, phone, password_hash, gender, preferred_size)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, full_name, email, phone, gender, preferred_size, created_at`,
      [name, email, phone, passwordHash, gender, preferredSize],
    );
    const customer = inserted.rows[0];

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
        createdAt: customer.created_at,
      },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json({ error: "An account with this email or phone already exists." }, { status: 409 });
    }
    console.error("Registration failed");
    return NextResponse.json({ error: "Unable to register account." }, { status: 500 });
  }
}

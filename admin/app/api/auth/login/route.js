import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "../../../../lib/db.js";
import { HttpError } from "../../../../lib/http.js";
import { createToken, cookieOptions, COOKIE, MAX_AGE_SECONDS } from "../../../../lib/auth.js";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password) throw new HttpError(400, "Email and password are required.");

    const result = await db.query(
      `SELECT id, full_name, email, password_hash, role, is_active
       FROM customers WHERE email = $1 LIMIT 1`,
      [email],
    );
    const user = result.rows[0];
    const ok = user?.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
    if (!ok) throw new HttpError(401, "Invalid email or password.");
    if (user.role !== "admin" || !user.is_active) {
      throw new HttpError(403, "This account does not have admin access.");
    }

    return NextResponse.json(
      { admin: { id: String(user.id), name: user.full_name, email: user.email } },
      { headers: { "Set-Cookie": cookieOptions(createToken(user.id), MAX_AGE_SECONDS * 1000) } },
    );
  } catch (err) {
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

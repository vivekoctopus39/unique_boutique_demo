import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "./db.js";
import { HttpError, parseCookies } from "./http.js";

export const COOKIE = "ub_admin";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret() {
  const value = process.env.AUTH_SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SESSION_SECRET must contain at least 32 characters");
  }
  return value;
}

const sign = (value) => createHmac("sha256", secret()).update(`admin:${value}`).digest("base64url");

export function createToken(adminId) {
  const payload = Buffer.from(
    JSON.stringify({ adminId: String(adminId), expiresAt: Date.now() + MAX_AGE_SECONDS * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token) {
  const [payload, signature, extra] = String(token).split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const a = Buffer.from(signature);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.adminId !== "string" || !/^\d+$/.test(data.adminId)) return null;
    if (typeof data.expiresAt !== "number" || data.expiresAt <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function cookieOptions(token, maxAgeMs) {
  const expires = new Date(Date.now() + maxAgeMs);
  return [
    `${COOKIE}=${token}`,
    `Path=/`,
    `HttpOnly`,
    `SameSite=Strict`,
    `Expires=${expires.toUTCString()}`,
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearCookieHeader() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
}

async function loadAdmin(id) {
  const result = await db.query(
    `SELECT id, full_name, email FROM customers
     WHERE id = $1 AND role = 'admin' AND is_active LIMIT 1`,
    [id],
  );
  return result.rows[0] ?? null;
}

/** Reads and verifies the admin session from the request cookie. Returns admin row or null. */
export async function getAdmin(request) {
  const token = parseCookies(request.headers.get("cookie") ?? "")[COOKIE];
  const session = token ? verifyToken(token) : null;
  return session ? loadAdmin(session.adminId) : null;
}

/** Wraps a route handler with auth check and error handling.
 *  handler signature: (request, context, admin) => Response
 */
export function withAdmin(handler) {
  return async (request, context) => {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401, headers: { "Set-Cookie": clearCookieHeader() } },
      );
    }

    // Block plain cross-site form posts on mutating requests
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && request.method !== "DELETE") {
      const type = request.headers.get("content-type") ?? "";
      if (!type.startsWith("application/json") && !type.startsWith("multipart/form-data")) {
        return NextResponse.json({ error: "Unsupported content type." }, { status: 415 });
      }
    }

    try {
      return await handler(request, context, admin);
    } catch (err) {
      if (err instanceof HttpError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      // pg unique violation
      if (err.code === "23505") {
        return NextResponse.json({ error: "A record with that value already exists." }, { status: 409 });
      }
      console.error(err);
      return NextResponse.json({ error: "Internal server error." }, { status: 500 });
    }
  };
}

export { bcrypt, db, MAX_AGE_SECONDS };

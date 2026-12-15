import { cookies } from "next/headers";
import db from "@/lib/db";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import type { Gender, PreferredSize } from "@/types";

export type SessionCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gender: Gender | null;
  preferredSize: PreferredSize | null;
};

/** Resolves the logged-in customer from the signed session cookie, or null. */
export async function getCurrentCustomer(): Promise<SessionCustomer | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload || !/^\d+$/.test(payload.customerId)) return null;

  const result = await db.query(
    `SELECT id, full_name, email, phone, gender, preferred_size FROM customers WHERE id = $1 AND is_active LIMIT 1`,
    [payload.customerId],
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    gender: row.gender,
    preferredSize: row.preferred_size,
  };
}

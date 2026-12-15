import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, str } from "../../../../lib/http.js";

export const PATCH = withAdmin(async (request, context, admin) => {
  const body = await request.json().catch(() => ({}));
  const name = str(body?.name, 100);
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (name.length < 2) throw badRequest("Enter your name.");
  if (!currentPassword) throw badRequest("Enter your current password to confirm.");

  const user = await db.query("SELECT password_hash FROM customers WHERE id = $1", [admin.id]);
  const ok = user.rows[0]?.password_hash && (await bcrypt.compare(currentPassword, user.rows[0].password_hash));
  if (!ok) throw badRequest("Your current password is incorrect.");

  if (newPassword) {
    if (newPassword.length < 8 || newPassword.length > 128) throw badRequest("The new password must be 8 to 128 characters.");
    if (newPassword === currentPassword) throw badRequest("The new password must be different.");
    const hash = await bcrypt.hash(newPassword, 12);
    await db.query("UPDATE customers SET full_name = $2, password_hash = $3 WHERE id = $1", [admin.id, name, hash]);
  } else {
    await db.query("UPDATE customers SET full_name = $2 WHERE id = $1", [admin.id, name]);
  }
  return NextResponse.json({ ok: true, passwordChanged: Boolean(newPassword) });
});

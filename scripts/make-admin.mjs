// Grants admin access to an existing storefront account.
// Usage: npm run make-admin -- you@example.com   (add --revoke to remove it)
import pg from "pg";

const email = process.argv.find((arg) => arg.includes("@"))?.trim().toLowerCase();
const revoke = process.argv.includes("--revoke");
if (!email) {
  console.error("Usage: npm run make-admin -- you@example.com [--revoke]");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});
await client.connect();
try {
  const result = await client.query(
    `UPDATE customers SET role = $2 WHERE email = $1 RETURNING full_name`,
    [email, revoke ? "customer" : "admin"],
  );
  if (result.rowCount === 0) {
    console.error(`No account found for ${email}. Register on the storefront first.`);
    process.exitCode = 1;
  } else {
    console.log(`${result.rows[0].full_name} <${email}> is now ${revoke ? "a customer" : "an admin"}.`);
  }
} finally {
  await client.end();
}

import pg from "pg";

// Cloudflare Workers can't share a connection pool between requests, so each
// query opens its own short-lived connection. Works on plain Node too.
function createClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  return new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
  });
}

const db = {
  async query(text, values) {
    const client = createClient();
    await client.connect();
    try {
      return await client.query(text, values);
    } finally {
      await client.end().catch(() => {});
    }
  },
  async connect() {
    const client = createClient();
    await client.connect();
    client.release = () => client.end().catch(() => {});
    return client;
  },
};

export default db;

/** Runs `work(client)` inside BEGIN/COMMIT, rolling back on any error. */
export async function transaction(work) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.release();
  }
}

import { Client, type QueryResult, type QueryResultRow } from "pg";

// Cloudflare Workers can't share a connection pool between requests, so each
// query opens its own short-lived connection (and closes it afterwards).
// The same code also works on a normal Node server.

function createClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }
  return new Client({
    connectionString: databaseUrl,
    ssl: process.env.DATABASE_SSL === "true"
      ? { rejectUnauthorized: false }
      : false,
  });
}

export type Queryable = { query: <R extends QueryResultRow = any>(text: string, values?: any[]) => Promise<QueryResult<R>> };
export type DbClient = Client & { release: () => Promise<void> };

const db = {
  async query<R extends QueryResultRow = any>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<R>> {
    const client = createClient();
    await client.connect();
    try {
      return await client.query<R>(text, values as any[]);
    } finally {
      await client.end().catch(() => {});
    }
  },

  // For transactions: use like a pool client and call client.release() when done.
  async connect(): Promise<DbClient> {
    const client = createClient() as DbClient;
    await client.connect();
    client.release = () => client.end().catch(() => {});
    return client;
  },
};

export default db;

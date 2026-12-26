import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

/**
 * One driver: node-postgres. Until v0.144 this was a union with Neon's HTTP
 * driver, chosen by DATABASE_DRIVER, for a serverless deployment. The HTTP driver
 * could not run the scheduler (no advisory locks) or any of the seventeen
 * `db.transaction` call sites (no interactive transactions), CI never
 * exercised it, and the deployment guide itself already called
 * DATABASE_DRIVER=pg mandatory. DATABASE_DRIVER is no longer read; docker-compose.yml still
 * sets it so that an OLDER image started from the same file keeps working.
 */
export type Database = NodePgDatabase<typeof schema>;

let _db: Database | null = null;

function getDb(): Database {
  if (!_db) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    _db = drizzle(pool, { schema });
  }
  return _db;
}

export const db = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
  has(_target, prop) {
    return Reflect.has(getDb(), prop);
  },
});

export { schema };

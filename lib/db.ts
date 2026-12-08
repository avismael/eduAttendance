import { Pool } from "pg";

/**
 * Un solo pool por proceso. En desarrollo Next recarga los módulos,
 * así que se guarda en globalThis para no abrir conexiones de más.
 */
const globalForDb = globalThis as unknown as { pool?: Pool };

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

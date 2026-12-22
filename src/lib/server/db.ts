import 'server-only'
import { Pool } from 'pg'

const globalForDb = globalThis as unknown as { pool?: Pool }

/** Created on first use, so the site builds and runs without a database. */
export function db(): Pool {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
  globalForDb.pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  })
  return globalForDb.pool
}

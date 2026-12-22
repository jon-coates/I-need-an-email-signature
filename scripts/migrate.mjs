/** Runs migrations/*.sql in order, once each, one transaction per file. */
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import pg from 'pg'

if (!process.env.DATABASE_URL) {
  console.log('DATABASE_URL is not set, so there is nothing to migrate.')
  process.exit(0)
}
const dir = path.join(import.meta.dirname, '..', 'migrations')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query('select pg_advisory_lock(7302211)')
  await client.query('create table if not exists migration (name text primary key, ran_at timestamptz not null default now())')
  const done = new Set((await client.query('select name from migration')).rows.map((r) => r.name))
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue
    await client.query('begin')
    try {
      await client.query(await readFile(path.join(dir, name), 'utf8'))
      await client.query('insert into migration (name) values ($1)', [name])
      await client.query('commit')
      console.log(`Ran ${name}`)
    } catch (error) {
      await client.query('rollback')
      throw error
    }
  }
} finally {
  await client.end()
}

import 'server-only'
import { parseDesign, type Design } from '@/lib/sig/model'
import { db } from './db'

export const MAX_SIGNATURES = 50

export interface SavedSignature {
  id: string
  name: string
  design: Design
  updatedAt: string
}

interface Record_ {
  id: string
  name: string
  design: unknown
  updated_at: Date
}
/** A design saved by an older version that no longer parses is skipped. */
const read = (r: Record_): SavedSignature[] => {
  const design = parseDesign(r.design)
  return design
    ? [
        {
          id: r.id,
          name: r.name,
          design,
          updatedAt: r.updated_at.toISOString(),
        },
      ]
    : []
}

/** Every query is limited to the owner, so an id alone never opens anything. */
export async function listSignatures(owner: string) {
  const { rows } = await db().query<Record_>(
    'select id, name, design, updated_at from signature where user_id = $1 order by updated_at desc',
    [owner],
  )
  return rows.flatMap(read)
}

export async function getSignature(owner: string, id: string) {
  const { rows } = await db().query<Record_>('select id, name, design, updated_at from signature where user_id = $1 and id = $2', [
    owner,
    id,
  ])
  return rows.flatMap(read)[0] ?? null
}

/** Null when the person already has the maximum. */
export async function createSignature(owner: string, name: string, design: Design) {
  const client = await db().connect()
  try {
    await client.query('begin')
    // Locks the owner so two saves at once can't both slip under the limit.
    await client.query('select 1 from "user" where id = $1 for update', [owner])
    const { rows } = await client.query<Record_>(
      `insert into signature (user_id, name, design)
       select $1, $2, $3 where (select count(*) from signature where user_id = $1) < $4
       returning id, name, design, updated_at`,
      [owner, name, JSON.stringify(design), MAX_SIGNATURES],
    )
    await client.query('commit')
    return rows.flatMap(read)[0] ?? null
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

export async function updateSignature(owner: string, id: string, patch: { name?: string; design?: Design }) {
  const { rows } = await db().query<Record_>(
    `update signature set name = coalesce($3, name), design = coalesce($4, design), updated_at = now()
     where user_id = $1 and id = $2 returning id, name, design, updated_at`,
    [owner, id, patch.name ?? null, patch.design ? JSON.stringify(patch.design) : null],
  )
  return rows.flatMap(read)[0] ?? null
}

export async function deleteSignature(owner: string, id: string) {
  const { rowCount } = await db().query('delete from signature where user_id = $1 and id = $2', [owner, id])
  return rowCount === 1
}

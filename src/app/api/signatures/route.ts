import { createBody, forPerson, problem, readBody } from '@/lib/server/api'
import { createSignature, listSignatures, MAX_SIGNATURES } from '@/lib/server/signatures'

export const GET = forPerson(async (person) => Response.json({ signatures: await listSignatures(person.id) }))

export const POST = forPerson(async (person, request) => {
  const body = await readBody(request, createBody)
  if ('error' in body) return body.error
  const saved = await createSignature(person.id, body.data.name, body.data.design)
  return saved
    ? Response.json({ signature: saved }, { status: 201 })
    : problem(409, `You can keep ${MAX_SIGNATURES} signatures. Delete one to make room.`)
})

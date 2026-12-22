import { forPerson, problem, readBody, updateBody } from '@/lib/server/api'
import { deleteSignature, getSignature, updateSignature } from '@/lib/server/signatures'

const missing = () => problem(404, 'That signature doesn’t exist.')

export const GET = forPerson(async (person, _request, id) => {
  const signature = await getSignature(person.id, id)
  return signature ? Response.json({ signature }) : missing()
})

export const PUT = forPerson(async (person, request, id) => {
  const body = await readBody(request, updateBody)
  if ('error' in body) return body.error
  const signature = await updateSignature(person.id, id, body.data)
  return signature ? Response.json({ signature }) : missing()
})

export const DELETE = forPerson(async (person, _request, id) =>
  (await deleteSignature(person.id, id)) ? new Response(null, { status: 204 }) : missing(),
)

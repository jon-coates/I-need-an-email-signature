import 'server-only'
import { z } from 'zod'
import { SITE } from '@/lib/site'
import { designSchema } from '@/lib/sig/model'
import { accountsEnabled, currentPerson, type Person } from './auth'

const MAX_BODY = 100_000
export const problem = (status: number, message: string) => Response.json({ error: message }, { status })

export const idSchema = z.uuid()
const name = z.string().trim().min(1, 'Give it a name.').max(80, 'Use a shorter name.')
export const createBody = z.object({ name, design: designSchema })
export const updateBody = z.object({
  name: name.optional(),
  design: designSchema.optional(),
})

type Handler = (person: Person, request: Request, id: string) => Promise<Response>

/** Sign-in, same-site and error handling for the signature routes. */
export function forPerson(handler: Handler) {
  return async (request: Request, context?: { params: Promise<{ id?: string }> }) => {
    if (!accountsEnabled) return problem(404, 'Accounts aren’t set up on this site.')
    // The session cookie is SameSite=Lax. This also refuses older browsers' cross-site writes.
    const origin = request.headers.get('origin')
    if (request.method !== 'GET' && origin !== new URL(SITE.url).origin) return problem(403, 'That request came from another site.')
    try {
      const person = await currentPerson()
      if (!person) return problem(401, 'Sign in to save signatures.')
      const id = (await context?.params)?.id ?? ''
      if (context && id && !idSchema.safeParse(id).success) return problem(404, 'That signature doesn’t exist.')
      return await handler(person, request, id)
    } catch (error) {
      console.error('Signature request failed', error instanceof Error ? error.message : 'unknown')
      return problem(500, 'Something went wrong on our side. Try again in a minute.')
    }
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<{ data: T } | { error: Response }> {
  const text = await request.text()
  if (text.length > MAX_BODY) return { error: problem(413, 'That signature is too big to save.') }
  try {
    const result = schema.safeParse(JSON.parse(text))
    return result.success ? { data: result.data } : { error: problem(400, result.error.issues[0].message) }
  } catch {
    return { error: problem(400, 'That request wasn’t valid.') }
  }
}

import { accountsEnabled, auth } from '@/lib/server/auth'

const handler = (request: Request) =>
  accountsEnabled ? auth().handler(request) : Response.json({ error: 'Accounts aren’t set up on this site.' }, { status: 404 })

export { handler as GET, handler as POST }

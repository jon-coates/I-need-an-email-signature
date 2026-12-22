import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AccountView } from '@/components/site/account-view'
import { accountsEnabled, currentPerson } from '@/lib/server/auth'
import { listSignatures } from '@/lib/server/signatures'

export const metadata: Metadata = {
  title: 'My signatures',
  robots: { index: false },
}
export const dynamic = 'force-dynamic'

export default async function Page() {
  if (!accountsEnabled) redirect('/build')
  const person = await currentPerson()
  if (!person) redirect('/sign-in')
  return <AccountView email={person.email} initial={await listSignatures(person.id)} />
}

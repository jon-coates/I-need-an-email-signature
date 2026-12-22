import type { Metadata } from 'next'
import { Builder } from '@/components/builder/builder'
import { accountsEnabled, currentPerson, signInWays } from '@/lib/server/auth'

export const metadata: Metadata = {
  title: 'Build your signature',
  description: 'Fill in your details, pick a template and see it in Gmail, Outlook and Apple Mail, with images off and in dark mode.',
}
// Whether accounts are on, and who is signed in, is only known per request.
export const dynamic = 'force-dynamic'

export default async function Page() {
  return <Builder accounts={accountsEnabled} ways={signInWays} signedIn={(await currentPerson()) !== null} />
}

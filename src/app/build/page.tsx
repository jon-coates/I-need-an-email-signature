import type { Metadata } from 'next'
import { Builder } from '@/components/builder/builder'
import { accountsEnabled, currentPerson, signInWays } from '@/lib/server/auth'

export const metadata: Metadata = {
  title: 'Email signature builder',
  // Shared links carry a person’s details, so they all count as this one page.
  alternates: { canonical: '/build' },
  description:
    'Pick a template, fill in your details and see your signature in Gmail, Outlook and Apple Mail, with images off and in dark mode.',
}
// Whether accounts are on, and who is signed in, is only known per request.
export const dynamic = 'force-dynamic'

/** The builder has to keep working when the accounts database doesn’t. */
const noOne = (error: unknown) => {
  console.error('Could not check who is signed in', error instanceof Error ? error.message : 'unknown')
  return null
}

export default async function Page() {
  return <Builder accounts={accountsEnabled} ways={signInWays} signedIn={(await currentPerson().catch(noOne)) !== null} />
}

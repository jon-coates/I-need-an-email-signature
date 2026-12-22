import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/components/site/sign-in-form'
import { accountsEnabled, currentPerson, signInWays } from '@/lib/server/auth'

export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false },
}
export const dynamic = 'force-dynamic'

export default async function Page() {
  if (!accountsEnabled) redirect('/build')
  if (await currentPerson()) redirect('/account')
  return (
    <div className="mx-auto grid w-full max-w-sm gap-7 px-5 pt-20">
      <div className="grid gap-2.5 text-center">
        <h1 className="text-3xl font-semibold">Sign in</h1>
        <p className="text-muted-foreground leading-relaxed">
          An account lets you save signatures and open them on any computer. You don’t need one to build or copy.
        </p>
      </div>
      <SignInForm ways={signInWays} next="/account" />
      <p className="text-muted-foreground text-center text-xs">
        We store as little as we can. See{' '}
        <Link href="/privacy" className="underline underline-offset-2">
          privacy
        </Link>
        .
      </p>
    </div>
  )
}

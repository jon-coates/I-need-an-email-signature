'use client'

import { faGithub, faGoogle } from '@fortawesome/free-brands-svg-icons'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient } from '@/lib/auth-client'
import type { SignInWays } from '@/lib/server/auth'

function BrandIcon({ icon }: { icon: typeof faGithub }) {
  const [w, h, , , d] = icon.icon
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden fill="currentColor">
      <path d={String(d)} />
    </svg>
  )
}

export function SignInForm({ ways, next }: { ways: SignInWays; next: string }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [problem, setProblem] = useState('')

  const social = async (provider: 'google' | 'github') => {
    setState('busy')
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: next,
    })
    if (error) {
      setProblem('That didn’t work. Try again, or use another way to sign in.')
      setState('idle')
    }
  }

  if (state === 'sent')
    return (
      <div role="status" className="grid justify-items-center gap-3 rounded-xl border p-8 text-center">
        <MailCheck className="size-7" />
        <p className="text-lg font-semibold">Check your email</p>
        <p className="text-muted-foreground text-sm">
          We sent a sign-in link to {email}. It works once, for 15 minutes. Open it in this browser.
        </p>
        <Button variant="link" onClick={() => setState('idle')}>
          Use a different address
        </Button>
      </div>
    )

  return (
    <div className="grid gap-3">
      {ways.google && (
        <Button variant="outline" size="lg" disabled={state === 'busy'} onClick={() => social('google')}>
          <BrandIcon icon={faGoogle} /> Continue with Google
        </Button>
      )}
      {ways.github && (
        <Button variant="outline" size="lg" disabled={state === 'busy'} onClick={() => social('github')}>
          <BrandIcon icon={faGithub} /> Continue with GitHub
        </Button>
      )}
      {ways.email && (
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            setProblem('')
            setState('busy')
            const { error } = await authClient.signIn.magicLink({
              email,
              callbackURL: next,
            })
            if (error) {
              setProblem(
                error.status === 429
                  ? 'Too many tries. Wait a minute, then try again.'
                  : 'We couldn’t send the link. Check the address and try again.',
              )
              setState('idle')
            } else setState('sent')
          }}
        >
          {(ways.google || ways.github) && (
            <div className="text-muted-foreground flex items-center gap-3 py-1 text-xs before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
              or
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" size="lg" disabled={state === 'busy'}>
            {state === 'busy' ? 'Sending…' : 'Email me a sign-in link'}
          </Button>
        </form>
      )}
      {problem && (
        <p role="alert" className="text-fix text-sm">
          {problem}
        </p>
      )}
    </div>
  )
}

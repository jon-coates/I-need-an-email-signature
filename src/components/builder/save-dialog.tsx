'use client'

import { Bookmark } from 'lucide-react'
import { useState } from 'react'
import { SignInForm } from '@/components/site/sign-in-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import type { SignInWays } from '@/lib/server/auth'
import { emptyDetails, type Design } from '@/lib/sig/model'
import { Field } from './field'

export interface Saved {
  id: string
  name: string
}

export async function api<T>(url: string, init?: { method: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  }).catch(() => {
    throw new Error('We couldn’t reach the server. Check your connection and try again.')
  })
  const json = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new Error(json?.error ?? 'Something went wrong. Try again.')
  return json as T
}

interface Props {
  open: boolean
  onClose: () => void
  design: Design
  signedIn: boolean
  ways: SignInWays
  onSaved: (saved: Saved, detailsKept: boolean) => void
}

export function SaveDialog({ open, onClose, design, signedIn, ways, onSaved }: Props) {
  const [name, setName] = useState('')
  const [keep, setKeep] = useState(true)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const suggested = design.details.company || design.details.name || 'My signature'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{signedIn ? 'Save this signature' : 'Sign in to save'}</DialogTitle>
          <DialogDescription>
            {signedIn
              ? 'Come back to it on any computer.'
              : 'Keep up to 50 signatures and open them anywhere. You don’t need an account to build or copy one, and your draft will still be here.'}
          </DialogDescription>
        </DialogHeader>
        {!signedIn ? (
          <SignInForm ways={ways} next="/build?save=1" />
        ) : (
          <form
            className="grid gap-5"
            onSubmit={async (e) => {
              e.preventDefault()
              setBusy(true)
              setProblem('')
              try {
                const body = {
                  name: name.trim() || suggested,
                  design: keep ? design : { ...design, details: emptyDetails() },
                }
                const { signature } = await api<{ signature: Saved }>('/api/signatures', { method: 'POST', body })
                onSaved(signature, keep)
                onClose()
              } catch (error) {
                setProblem(error instanceof Error ? error.message : 'Something went wrong.')
              }
              setBusy(false)
            }}
          >
            <Field label="Name" value={name} onChange={setName} placeholder={suggested} maxLength={80} />
            <label className="flex cursor-pointer items-start justify-between gap-4 text-sm">
              <span>
                <span className="font-medium">Include my details</span>
                <span className="text-muted-foreground block">
                  {keep ? 'Saves everything, ready to use again.' : 'Saves only the layout and design, with no names or numbers.'}
                </span>
              </span>
              <Switch checked={keep} onCheckedChange={setKeep} />
            </label>
            {problem && (
              <p role="alert" className="text-fix text-sm">
                {problem}
              </p>
            )}
            <Button type="submit" disabled={busy}>
              <Bookmark /> {busy ? 'Saving…' : 'Save'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

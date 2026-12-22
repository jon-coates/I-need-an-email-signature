'use client'

import { Copy, Ellipsis, LogOut, PencilLine, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '@/components/builder/save-dialog'
import { MailPreview } from '@/components/preview/mail-preview'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { authClient } from '@/lib/auth-client'
import type { SavedSignature } from '@/lib/server/signatures'
import { getClient } from '@/lib/sig/clients'
import { renderHtml } from '@/lib/sig/render'
import { SAMPLE } from '@/lib/sig/templates'

const day = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const PLAIN = { images: true, dark: false }

export function AccountView({ email, initial }: { email: string; initial: SavedSignature[] }) {
  const router = useRouter()
  const [list, setList] = useState(initial)
  const [renaming, setRenaming] = useState<SavedSignature | null>(null)
  const [name, setName] = useState('')
  const [deleting, setDeleting] = useState<SavedSignature | null>(null)
  const [closing, setClosing] = useState(false)
  const [busy, setBusy] = useState(false)

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    try {
      await work()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong. Try again.')
    }
    setBusy(false)
  }

  return (
    <div className="wrap pt-12 md:pt-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="grid gap-2">
          <h1 className="text-4xl font-semibold">My signatures</h1>
          <p className="text-muted-foreground">{email}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() =>
              run(async () => {
                await authClient.signOut()
                router.push('/')
                router.refresh()
              })
            }
          >
            <LogOut /> Sign out
          </Button>
          <Button asChild>
            <Link href="/build">
              <Plus /> New signature
            </Link>
          </Button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed px-6 py-20 text-center">
          <h2 className="text-xl font-semibold">Nothing saved yet</h2>
          <p className="text-muted-foreground max-w-[40ch]">
            Build a signature, then choose Save at the top. Your draft is still in the builder if you’ve started one.
          </p>
          <Button asChild>
            <Link href="/build">Open the builder</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <li key={s.id} className="relative flex flex-col overflow-hidden rounded-2xl border">
              <div className="h-52 overflow-hidden p-5" aria-hidden>
                <MailPreview
                  html={renderHtml(s.design, { ghosts: SAMPLE })}
                  client={getClient('apple-mail')}
                  scenario={PLAIN}
                  bare
                  className="pointer-events-none"
                />
              </div>
              <div className="bg-muted/60 mt-auto flex items-center gap-2 border-t py-3 pr-3 pl-5">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-sans text-base font-semibold tracking-normal">
                    <Link href={`/build?saved=${s.id}`} className="after:absolute after:inset-0">
                      {s.name}
                    </Link>
                  </h2>
                  <p className="text-muted-foreground text-xs">Changed {day.format(new Date(s.updatedAt))}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative z-10" aria-label={`More for ${s.name}`}>
                      <Ellipsis />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setRenaming(s)
                        setName(s.name)
                      }}
                    >
                      <PencilLine /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() =>
                        run(async () => {
                          const { signature } = await api<{
                            signature: SavedSignature
                          }>('/api/signatures', {
                            method: 'POST',
                            body: {
                              name: `${s.name.slice(0, 74)} copy`,
                              design: s.design,
                            },
                          })
                          setList((l) => [signature, ...l])
                        })
                      }
                    >
                      <Copy /> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(s)}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">Delete your account</h2>
          <p className="text-muted-foreground text-sm">
            Removes your account and everything saved in it. Signatures already in your mail app keep working.
          </p>
        </div>
        <Button variant="outline" onClick={() => setClosing(true)}>
          Delete account
        </Button>
      </section>

      <Dialog open={renaming !== null} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              const target = renaming
              if (!target) return
              run(async () => {
                const { signature } = await api<{ signature: SavedSignature }>(`/api/signatures/${target.id}`, {
                  method: 'PUT',
                  body: { name },
                })
                setList((l) => l.map((s) => (s.id === signature.id ? signature : s)))
                setRenaming(null)
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename</DialogTitle>
            </DialogHeader>
            <Input aria-label="Name" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
            <DialogFooter>
              <Button type="submit" disabled={busy}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null || closing} onOpenChange={(o) => !o && (setDeleting(null), setClosing(false))}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{closing ? 'Delete your account?' : `Delete ${deleting?.name}?`}</DialogTitle>
            <DialogDescription>
              {closing
                ? `This removes your account and ${list.length === 1 ? 'one saved signature' : `${list.length} saved signatures`}. It can’t be undone.`
                : 'This can’t be undone. If it’s in your mail app, it stays there.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => (setDeleting(null), setClosing(false))}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (closing) {
                    const { error } = await authClient.deleteUser()
                    if (error) throw new Error('For your safety, sign out and in again, then delete your account.')
                    router.push('/')
                    router.refresh()
                  } else if (deleting) {
                    await api(`/api/signatures/${deleting.id}`, {
                      method: 'DELETE',
                    })
                    setList((l) => l.filter((s) => s.id !== deleting.id))
                    setDeleting(null)
                  }
                })
              }
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

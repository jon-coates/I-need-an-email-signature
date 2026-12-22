'use client'

import { ArrowUpRight, Check, CircleAlert, Copy, Download, Monitor, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { GUIDES } from '@/content/guides'

export type Copied = 'designed' | 'text' | null

/** Copies the designed and text versions together, as a mail app would. */
export async function copySignature(html: string, text: string): Promise<boolean> {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      }),
    ])
    return true
  } catch {
    // Older browsers: hand over the clipboard contents from a copy event.
    let ok = false
    const listener = (e: ClipboardEvent) => {
      e.preventDefault()
      e.clipboardData?.setData('text/html', html)
      e.clipboardData?.setData('text/plain', text)
      ok = true
    }
    document.addEventListener('copy', listener)
    try {
      document.execCommand('copy')
    } finally {
      document.removeEventListener('copy', listener)
    }
    return ok
  }
}

interface Props {
  open: boolean
  onClose: () => void
  copied: Copied
  toFix: number
  onCopy: (kind: 'designed' | 'text') => void
  onDownload: () => void
}

export function InstallDialog({ open, onClose, copied, toFix, onCopy, onDownload }: Props) {
  const [slug, setSlug] = useState<string | null>(null)
  const guide = GUIDES.find((g) => g.slug === slug)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-xl">
            {copied && (
              <span className="bg-good-soft text-good grid size-7 place-items-center rounded-full">
                <Check className="size-4" />
              </span>
            )}
            {copied === 'text' ? 'Text version copied' : copied ? 'Signature copied' : 'Use your signature'}
          </DialogTitle>
          <DialogDescription>
            {copied ? 'Now paste it into your mail app’s settings. Which app do you use?' : 'Which mail app do you use?'}
          </DialogDescription>
        </DialogHeader>

        {toFix > 0 && (
          <p className="bg-consider-soft text-consider flex items-start gap-2 rounded-lg p-3 text-sm">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {toFix === 1 ? 'One check still needs fixing.' : `${toFix} checks still need fixing.`} You can use it as it is, but have a look
            first.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {GUIDES.map((g) => (
            <button
              key={g.slug}
              type="button"
              aria-pressed={slug === g.slug}
              onClick={() => setSlug(g.slug)}
              className="focus-visible:ring-ring/50 hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-muted grid gap-0.5 rounded-lg border p-3 text-left outline-none focus-visible:ring-[3px]"
            >
              <span className="flex items-center gap-1.5 text-sm font-medium">
                {/Android/.test(g.where) || g.slug === 'iphone' ? <Smartphone className="size-3.5" /> : <Monitor className="size-3.5" />}{' '}
                {g.app}
              </span>
              <span className="text-muted-foreground text-xs leading-snug">{g.where}</span>
            </button>
          ))}
        </div>

        {guide && (
          <div className="grid gap-4 border-t pt-4">
            {guide.use === 'text' && guide.slug !== 'gmail-app' && copied !== 'text' && (
              <div className="bg-canary-soft flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 text-sm">
                This app needs the text version.
                <Button size="sm" onClick={() => onCopy('text')}>
                  <Copy /> Copy as text
                </Button>
              </div>
            )}
            <ol className="grid gap-3">
              {guide.steps.map((s, i) => (
                <li key={s.title} className="flex gap-3 text-sm">
                  <span className="bg-muted grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold">{i + 1}</span>
                  <p className="pt-0.5 leading-relaxed">
                    <strong>{s.title}.</strong> {s.body}
                  </p>
                </li>
              ))}
            </ol>
            <Link
              href={`/guides/${guide.slug}`}
              target="_blank"
              className="flex items-center gap-1 text-sm font-medium underline underline-offset-3"
            >
              Full guide, with help if it goes wrong <ArrowUpRight className="size-4" />
            </Link>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button variant="outline" size="sm" onClick={() => onCopy('designed')}>
            <Copy /> Copy again
          </Button>
          <Button variant="outline" size="sm" onClick={() => onCopy('text')}>
            <Copy /> Copy as text
          </Button>
          <Button variant="outline" size="sm" onClick={onDownload}>
            <Download /> Download .htm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

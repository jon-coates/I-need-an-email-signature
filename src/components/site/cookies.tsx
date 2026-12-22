'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { consent, GTM_ID, notePage, stop, trackPage } from '@/lib/analytics'

const REOPEN = 'kr:cookie-settings'
let reopened = false
const reopen = (open: boolean) => {
  reopened = open
  window.dispatchEvent(new Event(REOPEN))
}
const watchReopened = (listener: () => void) => {
  window.addEventListener(REOPEN, listener)
  return () => window.removeEventListener(REOPEN, listener)
}

/** Asks before anything is loaded, then counts pages for people who accept. */
export function Cookies() {
  const pathname = usePathname()
  const choice = useSyncExternalStore(consent.subscribe, consent.read, () => 'unknown' as const)
  const settings = useSyncExternalStore(
    watchReopened,
    () => reopened,
    () => false,
  )
  const box = useRef<HTMLElement>(null)

  useEffect(notePage, [pathname])

  useEffect(() => {
    if (choice === 'no') stop()
    if (choice !== 'yes') return
    // The title changes slightly after the address does.
    const timer = setTimeout(trackPage, 300)
    return () => clearTimeout(timer)
  }, [choice, pathname])

  useEffect(() => {
    if (settings) box.current?.focus()
  }, [settings])

  // The builder’s own buttons are along the bottom, so it never asks there.
  if (pathname === '/build' || !(choice === 'ask' || settings)) return null
  const answer = (value: 'yes' | 'no') => {
    reopen(false)
    consent.set(value)
  }
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-labelledby="cookies-title"
      className="bg-background fixed inset-x-3 bottom-3 z-50 grid gap-4 rounded-2xl border p-5 shadow-xl outline-none md:right-auto md:bottom-5 md:left-5 md:w-[46rem] md:grid-cols-[1fr_auto] md:items-center md:gap-8"
    >
      <div className="grid gap-1.5">
        <h2 id="cookies-title" className="text-lg font-semibold">
          Can we use analytics cookies?
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          They show us which pages people use and where they get stuck. We don’t send the details in your signature.{' '}
          <Link href="/privacy#cookies" className="text-foreground underline underline-offset-2">
            How we use cookies
          </Link>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => answer('no')}>
          Decline
        </Button>
        <Button variant="outline" onClick={() => answer('yes')}>
          Accept
        </Button>
      </div>
    </section>
  )
}

export function CookieSettings({ className }: { className?: string }) {
  if (!GTM_ID) return null
  return (
    <button type="button" onClick={() => reopen(true)} className={className}>
      Cookie settings
    </button>
  )
}

import { SITE } from '@/lib/site'

/**
 * Optional visitor counts, through Google Tag Manager. Nothing loads until
 * someone accepts, and nothing loads at all without NEXT_PUBLIC_GTM_ID.
 *
 * Addresses on this site can hold a person’s details, after a # or a ?. Tags
 * must use the cleaned address sent here, never the one in the browser.
 */
const id = process.env.NEXT_PUBLIC_GTM_ID ?? ''
export const GTM_ID = /^GTM-[A-Z0-9]+$/.test(id) ? id : ''

declare global {
  interface Window {
    dataLayer?: unknown[]
    clarity?: { (...args: unknown[]): void; q?: unknown[] }
  }
}

const KNOWN = /^\/(?:|build|templates|teams|privacy|sign-in|account|(?:guides|learn)(?:\/[a-z-]+)?)$/
const RECORDED = /^\/(?:|templates|privacy|(?:guides|learn)(?:\/[a-z-]+)?)$/
const CAMPAIGN = ['utm_source', 'utm_medium', 'utm_campaign']

/** The page and any campaign tags. Everything else in the address is dropped. */
export function cleanUrl(href: string): string {
  const url = new URL(href)
  const kept = new URLSearchParams()
  for (const key of CAMPAIGN) {
    const value = url.searchParams.get(key)
    if (value && /^[\w.-]{1,60}$/.test(value)) kept.set(key, value)
  }
  const query = kept.toString()
  return `${SITE.url}${KNOWN.test(url.pathname) ? url.pathname : '/not-found'}${query ? `?${query}` : ''}`
}

/**
 * Whether Clarity may run here. It reads the browser’s own address, so an
 * address with anything unexpected in it is left out, as well as every page
 * where people type or see their own details.
 */
export function canRecord(href: string): boolean {
  const url = new URL(href)
  return RECORDED.test(url.pathname) && /^(#[a-z-]*)?$/.test(url.hash) && [...url.searchParams.keys()].every((k) => CAMPAIGN.includes(k))
}

let loaded = false
let recording = false
let wasPrivate = false
const push = (data: Record<string, unknown>) => window.dataLayer?.push(data)

// Google’s tags only recognise commands sent as an arguments object.
const gtag: (...args: unknown[]) => void = function () {
  // oxlint-disable-next-line prefer-rest-params
  window.dataLayer?.push(arguments)
}

/**
 * Google’s script can send events of its own, which don’t use the addresses
 * set in Tag Manager. These are the values it falls back on.
 */
function setPage() {
  let from = ''
  try {
    from = new URL(document.referrer).origin
  } catch {
    // There isn’t one.
  }
  gtag('set', { page_location: cleanUrl(location.href), page_referrer: from })
}

function load() {
  if (loaded) return
  loaded = true
  window.dataLayer = window.dataLayer ?? []
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  // Google’s script counts the first page itself, whatever Tag Manager says, unless this is set.
  gtag('set', { send_page_view: false, allow_google_signals: false })
  setPage()
  push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  push({ event: 'site_ready', clean_url: cleanUrl(location.href) })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.append(script)
}

/**
 * Call this on every page, whatever the visitor’s answer. Clarity sends the
 * browser’s address when a page closes, so it must never start in a document
 * whose history holds a private one: the back button would bring it back.
 */
export function notePage() {
  if (!canRecord(location.href)) wasPrivate = true
}

/**
 * Clarity can’t be switched off once it’s running. Going from a recorded page
 * to a private one therefore has to load a new document, without it.
 */
function record() {
  if (recording || wasPrivate || !canRecord(location.href)) return
  recording = true
  window.addEventListener(
    'click',
    (e) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null
      if (!link || link.target || link.origin !== location.origin || canRecord(link.href)) return
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      location.assign(link.href)
    },
    true,
  )
  window.clarity ??= (...args: unknown[]) => {
    const queue = window.clarity!
    queue.q = [...(queue.q ?? []), args]
  }
  window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
  push({ event: 'clarity_ok' })
}

export function trackPage() {
  if (loaded) setPage()
  load()
  push({ event: 'site_page', clean_url: cleanUrl(location.href), clean_title: document.title })
  record()
}

/** Only pass the id of one of our own templates. A link can put any text in that field. */
export function trackCopied(template: string) {
  if (!loaded) return
  push({ event: 'signature_copied', template, clean_url: cleanUrl(location.href) })
}

export type Choice = 'yes' | 'no' | 'ask' | 'unknown'
const KEY = 'kr:analytics'
const listeners = new Set<() => void>()
let current: Choice | null = null

export const consent = {
  read(): Choice {
    if (current) return current
    try {
      const value = localStorage.getItem(KEY)
      current = value === 'yes' || value === 'no' ? value : 'ask'
    } catch {
      current = 'ask'
    }
    return current
  },
  set(choice: 'yes' | 'no') {
    current = choice
    try {
      localStorage.setItem(KEY, choice)
    } catch {
      // Storage is blocked, so the choice lasts until the page is closed.
    }
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    const fromAnotherTab = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      current = null
      listener()
    }
    listeners.add(listener)
    window.addEventListener('storage', fromAnotherTab)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', fromAnotherTab)
    }
  },
}

/** Removes the cookies, and the scripts too if they’re already running. */
export function stop() {
  const domains = ['', `;domain=${location.hostname}`]
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]
    if (/^(_ga|_clck|_clsk)/.test(name)) for (const domain of domains) document.cookie = `${name}=;path=/;max-age=0${domain}`
  }
  if (loaded) location.reload()
}

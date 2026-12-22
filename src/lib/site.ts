export const SITE = {
  name: 'I need an email signature',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  repo: process.env.NEXT_PUBLIC_REPO_URL ?? '',
  /** When the guides and lessons were last checked. Change it when you update them. */
  written: '2026-12-22',
  description:
    'A free email signature generator. Pick a template, fill in your details and see how it holds up in Gmail, Outlook and Apple Mail before you use it.',
}

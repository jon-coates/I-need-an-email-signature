import 'server-only'
import { escapeHtml } from '@/lib/sig/render'
import { SITE } from '@/lib/site'

export async function sendSignInLink(to: string, url: string): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY is not set')
    console.log(`\nSign-in link (development only):\n${url}\n`)
    return
  }
  const href = escapeHtml(url)
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject: `Sign in to ${SITE.name}`,
      text: `Use this link to sign in to ${SITE.name}. It works once, for 15 minutes.\n\n${url}\n\nIf you didn’t ask for it, you can ignore this email.`,
      html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:#15171c;padding:0 0 16px">Use this link to sign in to ${SITE.name}. It works once, for 15 minutes.</td></tr><tr><td style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;padding:0 0 16px"><a href="${href}" style="color:#1f3fbf">Sign in to ${SITE.name}</a></td></tr><tr><td style="font-family:Arial,sans-serif;font-size:13px;line-height:20px;color:#5c626e">If you didn’t ask for it, you can ignore this email.</td></tr></table>`,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Sign-in email failed with status ${res.status}`)
}

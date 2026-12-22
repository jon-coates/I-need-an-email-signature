import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead } from '@/components/site/page-head'
import { GUIDES } from '@/content/guides'

export const metadata: Metadata = {
  title: 'How to add an email signature in any mail app',
  description: 'Short setup guides for Gmail, Outlook, classic Outlook, Apple Mail, iPhone and Thunderbird, with help when it goes wrong.',
  alternates: { canonical: '/guides' },
}

export default function Page() {
  return (
    <>
      <PageHead
        title="Add your signature to your mail app"
        lead="Copy your signature in the builder, then follow the guide for your app. If you use one on your computer and another on your phone, set up both."
      />
      <ul className="wrap grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/guides/${g.slug}`}
              className="group hover:border-input grid h-full content-between gap-8 rounded-2xl border p-6 transition-colors"
            >
              <span className="grid gap-1">
                <span className="font-display text-xl font-semibold">{g.app}</span>
                <span className="text-muted-foreground">{g.where}</span>
              </span>
              <span className="text-muted-foreground flex items-center justify-between text-sm">
                {g.minutes} min{g.use === 'text' && ', text version'}{' '}
                <ArrowRight className="text-foreground size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

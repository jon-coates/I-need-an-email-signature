import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead } from '@/components/site/page-head'
import { LESSONS } from '@/content/lessons'

export const metadata: Metadata = {
  title: 'How email signatures work',
  description: 'Short, plain-English reads on image hosting, fonts, dark mode, accessibility, what to include and the code underneath.',
  alternates: { canonical: '/learn' },
}

export default function Page() {
  return (
    <>
      <PageHead
        title="How email signatures work"
        lead="Short reads in plain English. Each one starts with the answer, so you can stop there. The technical parts are at the end for anyone who wants them."
      />
      <ul className="wrap divide-y">
        {LESSONS.map((l) => (
          <li key={l.slug}>
            <Link href={`/learn/${l.slug}`} className="group grid gap-2 py-7 md:grid-cols-[1fr_1.1fr_auto] md:items-baseline md:gap-10">
              <h2 className="text-xl leading-snug font-semibold md:text-2xl">{l.title}</h2>
              <p className="text-muted-foreground leading-relaxed">{l.summary}</p>
              <span className="text-muted-foreground flex items-center gap-3 text-sm whitespace-nowrap">
                {l.minutes} min <ArrowRight className="text-foreground size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

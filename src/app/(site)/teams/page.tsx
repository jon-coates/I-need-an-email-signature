import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead } from '@/components/site/page-head'
import { TeamLinks } from '@/components/site/team-links'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Email signatures for teams',
  description: 'Design one email signature, paste in a spreadsheet and get a ready-made link for each person. Free, with no accounts.',
  alternates: { canonical: '/teams' },
}

const STEPS = [
  ['Design it once', 'Set the logo, colours, layout and company details in the builder.'],
  ['Paste your people', 'Bring names, titles and numbers straight from a spreadsheet.'],
  ['Send the links', 'Each person opens theirs, checks it and copies it into their own mail app.'],
]

export default function Page() {
  return (
    <>
      <PageHead
        title="Signatures for the whole team"
        lead="Everyone gets the same design with their own details already filled in. They don’t need an account, and neither do you."
      >
        <Button asChild size="lg" className="mt-2 justify-self-start">
          <Link href="/build">Design it first</Link>
        </Button>
      </PageHead>
      <ol className="wrap mb-14 grid gap-8 md:grid-cols-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="grid content-start gap-2 border-t pt-5">
            <span className="bg-canary font-display mb-1 grid size-8 place-items-center rounded-full text-sm font-semibold">{i + 1}</span>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-muted-foreground leading-relaxed">{body}</p>
          </li>
        ))}
      </ol>
      <section className="wrap" aria-labelledby="make">
        <h2 id="make" className="mb-6 text-3xl font-semibold">
          Make the links
        </h2>
        <TeamLinks />
      </section>
      <section className="wrap mt-20 grid gap-10 md:grid-cols-2">
        <div className="grid content-start gap-3">
          <h2 className="text-2xl font-semibold">What this doesn’t do</h2>
          <p className="text-muted-foreground leading-relaxed">
            It doesn’t install or enforce anything. People can change their signature, and you’ll need to send new links if the design
            changes.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            If you need the same footer on every message, Google Workspace and Microsoft 365 admins can add one to outgoing mail from their
            admin settings. Copy the HTML from the builder as a starting point.
          </p>
        </div>
        <div className="grid content-start gap-3">
          <h2 className="text-2xl font-semibold">Keep in mind</h2>
          <p className="text-muted-foreground leading-relaxed">
            A link holds the details you put in it, so share it the way you’d share a business card.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            You can also make links in your own spreadsheet or onboarding form. See{' '}
            <Link href="/learn/links" className="text-foreground underline underline-offset-3">
              how signature links work
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  )
}

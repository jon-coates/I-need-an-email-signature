import {
  ArrowRight,
  Check,
  CircleAlert,
  CircleHelp,
  Code,
  Image as ImageIcon,
  LayoutPanelTop,
  Link2,
  Monitor,
  SlidersHorizontal,
  Smartphone,
  Users,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteGraph, StructuredData } from '@/components/site/structured-data'
import { CompareDemo, HeroDemo, TemplatePreview } from '@/components/site/demos'
import { Button } from '@/components/ui/button'
import { GUIDES } from '@/content/guides'
import { SITE } from '@/lib/site'
import { TEMPLATES } from '@/lib/sig/templates'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const Section = ({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) => (
  <section className="wrap mt-24 md:mt-32">
    <div className="mb-10 grid max-w-[44rem] gap-4">
      <h2 className="text-3xl leading-[1.1] font-semibold md:text-[2.75rem]">{title}</h2>
      <p className="text-muted-foreground text-lg leading-relaxed">{lead}</p>
    </div>
    {children}
  </section>
)

const Card = ({
  icon: Icon,
  title,
  children,
  visual,
  className = '',
}: {
  icon: typeof Check
  title: string
  children: React.ReactNode
  visual: React.ReactNode
  className?: string
}) => (
  <div className={`grid content-between gap-8 rounded-2xl border p-6 md:p-8 ${className}`}>
    <div className="grid gap-2.5">
      <Icon className="size-5" />
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="text-muted-foreground max-w-[48ch] leading-relaxed">{children}</p>
    </div>
    {visual}
  </div>
)

/** From Google’s “People also ask” for “what should my email signature include”. */
const QUESTIONS: { q: string; a: string; link: [string, string] }[] = [
  {
    q: 'What should a good email signature include?',
    a: 'Your name, your job title, your company and one or two ways to reach you. Write phone numbers with the country code, like +61. If you run a company, you may want your ABN or ACN on one short line. A photo or logo is optional.',
    link: ['/learn/what-to-include', 'What to include, in more detail'],
  },
  {
    q: 'What are the best practices for email signatures in 2026?',
    a: 'Type your contact details as text, so they can be tapped, copied and read aloud. Keep images on a public web address and give each one a description. Make sure it fits a phone, and check it in dark mode and with images off. In Gmail, stay under 10,000 characters, including the code.',
    link: ['/learn/dark-mode', 'How dark mode changes a signature'],
  },
  {
    q: 'What are some good examples of email signatures?',
    a: 'For most people, a name in bold, a job title and a phone number on three lines is enough. Add a photo if clients meet you in person, a logo if you’re writing for a company, or a button if you want people to book a time. Our templates cover each of these, and you can see them all filled in.',
    link: ['/templates', 'See the examples'],
  },
  {
    q: 'What should you not do in an email signature?',
    a: 'Don’t make the whole signature one image. If images are blocked, your phone number goes with them. Avoid linking to pictures in Google Drive or Dropbox, which may not load for other people. Leave out quotes, long disclaimers and more than three social links.',
    link: ['/learn/contact-details-in-images', 'Why your number shouldn’t be in a picture'],
  },
]

export default function Home() {
  return (
    <>
      <StructuredData graph={siteGraph()} />
      <section className="wrap grid items-center gap-10 pt-12 md:pt-16 lg:grid-cols-[1fr_1.12fr] lg:gap-14">
        <div className="grid gap-6">
          <h1 className="text-[2.75rem] leading-[1.02] font-semibold sm:text-[3.5rem]">
            Make an email signature that still looks good after you hit send
          </h1>
          <p className="text-muted-foreground max-w-[46ch] text-lg leading-relaxed md:text-xl">
            Pick a template, fill in your details, then see your signature the way other people will, in Gmail, Outlook and Apple Mail. Try
            it with images off, in dark mode and on a phone before you copy it.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href="/build">
                Build your signature <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <Link href="/templates">See the templates</Link>
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">Free and open source. You don’t need an account.</p>
        </div>
        <HeroDemo />
      </section>

      <Section
        title="Why so many signatures fall apart"
        lead="A signature designed as one picture looks perfect on your own screen. The person you’re writing to can end up with something else."
      >
        <CompareDemo />
      </Section>

      <Section
        title="Pick a template, add your details, copy"
        lead="You’re only asked for what your template uses. Before you copy, it tells you if anything needs fixing."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Card
            icon={SlidersHorizontal}
            title="More control when you want it"
            visual={
              <ul className="grid gap-2 text-sm">
                {[
                  ['Use a template', 'Three steps: template, details, copy'],
                  ['Use the advanced editor', 'The layout, fonts, colours, HTML and every check'],
                ].map(([a, b], i) => (
                  <li key={a} className={`flex items-center gap-3 rounded-lg border p-3 ${i === 0 ? 'border-foreground' : ''}`}>
                    <span
                      className={`grid size-4 shrink-0 place-items-center rounded-full border ${i === 0 ? 'border-foreground' : 'border-input'}`}
                    >
                      {i === 0 && <span className="bg-foreground size-2 rounded-full" />}
                    </span>
                    <span>
                      <span className="block font-medium">{a}</span>
                      <span className="text-muted-foreground">{b}</span>
                    </span>
                  </li>
                ))}
              </ul>
            }
          >
            Most people only need a template. If you’d like to change more later, switch to the advanced editor. Your signature comes with
            you.
          </Card>
          <Card
            icon={Check}
            title="Checks that come with a fix"
            visual={
              <ul className="grid gap-2 text-sm">
                {(
                  [
                    [
                      CircleAlert,
                      'bg-fix-soft text-fix',
                      'This image is on Google Drive',
                      'It works for you, and may not for anyone else.',
                    ],
                    [CircleHelp, 'bg-consider-soft text-consider', 'Add your country code', 'Write it as +61 491 570 156.'],
                    [Check, 'bg-good-soft text-good', 'Your colours hold up in dark mode', 'Checked against how each app recolours text.'],
                  ] as const
                ).map(([Icon, tone, a, b]) => (
                  <li key={a} className="flex gap-3 rounded-lg border p-3">
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full ${tone}`}>
                      <Icon className="size-3.5" />
                    </span>
                    <span>
                      <span className="block font-medium">{a}</span>
                      <span className="text-muted-foreground">{b}</span>
                    </span>
                  </li>
                ))}
              </ul>
            }
          >
            Image links, contrast, phone width, Gmail’s size limit, missing descriptions. Many are one click to put right.
          </Card>
          <Card
            icon={ImageIcon}
            title="Help with the image part"
            visual={
              <div className="bg-canary-soft flex items-center gap-5 rounded-xl p-5">
                <img src="/samples/photo.png" alt="" width={84} height={84} />
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Shown at</dt>
                  <dd>84 pixels</dd>
                  <dt className="text-muted-foreground">File</dt>
                  <dd>168 pixels, PNG</dd>
                  <dt className="text-muted-foreground">Corners</dt>
                  <dd>Cut in, so Outlook shows them</dd>
                </dl>
              </div>
            }
          >
            Crop and resize your photo or logo in the browser, then get plain directions for putting it online. Your files are never
            uploaded to us.
          </Card>
          <Card
            icon={LayoutPanelTop}
            title="Take a template apart"
            visual={
              <div className="bg-muted grid grid-cols-[84px_1fr] gap-2 rounded-xl p-4 text-sm">
                <div className="bg-background grid place-items-center rounded-md border">Photo</div>
                <div className="grid gap-2">
                  {['Name', 'Job title, Company', 'Contact details', 'Button'].map((b, i) => (
                    <div key={b} className={`bg-background rounded-md border px-3 py-2 ${i === 2 ? 'border-ring ring-ring ring-1' : ''}`}>
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            }
          >
            In the advanced editor, every template is made of rows, columns and blocks. Drag them around, or click part of the preview to
            edit it.
          </Card>
        </div>
      </Section>

      <Section
        title={`Start with one of ${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][TEMPLATES.length]} templates`}
        lead="Each one fits a phone and stays well inside Gmail’s limit. Two of them have no images at all."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {['side-by-side', 'letterhead', 'plain'].map((id) => {
            const t = TEMPLATES.find((x) => x.id === id)!
            return (
              <Link
                key={id}
                href={`/build#template=${id}`}
                className="group hover:border-input grid content-between gap-8 rounded-2xl border p-6 transition-colors"
              >
                <TemplatePreview id={id} />
                <span className="flex items-center justify-between font-medium">
                  {t.name} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            )
          })}
        </div>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/templates">All the templates</Link>
        </Button>
      </Section>

      <Section
        title="Then put it to work"
        lead="Copying is the easy bit. Every app hides its signature settings somewhere different, so there’s a short guide for each."
      >
        <ul className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g) => (
            <li key={g.slug} className="bg-background">
              <Link href={`/guides/${g.slug}`} className="hover:bg-muted flex h-full items-center gap-4 p-5 transition-colors">
                {g.slug.endsWith('app') || g.slug === 'iphone' ? (
                  <Smartphone className="size-5 shrink-0" />
                ) : (
                  <Monitor className="size-5 shrink-0" />
                )}
                <span>
                  <span className="block font-medium">{g.app}</span>
                  <span className="text-muted-foreground text-sm">{g.where}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <section className="wrap mt-24 grid gap-10 md:mt-32 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
        <h2 className="text-3xl leading-[1.1] font-semibold md:text-[2.75rem]">Common questions</h2>
        <div className="divide-y border-y">
          {QUESTIONS.map(({ q, a, link: [href, label] }) => (
            <div key={q} className="grid gap-2.5 py-7">
              <h3 className="text-xl font-semibold">{q}</h3>
              <p className="text-muted-foreground leading-relaxed">{a}</p>
              <Link href={href} className="justify-self-start text-[0.9375rem] font-medium underline underline-offset-4">
                {label}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap mt-24 grid gap-4 md:mt-32 md:grid-cols-2">
        <div className="bg-foreground text-background grid content-between gap-10 rounded-2xl p-8 md:p-10">
          <div className="grid gap-3">
            <Users className="text-canary size-6" />
            <h2 className="text-3xl leading-tight font-semibold">One design for the whole team</h2>
            <p className="max-w-[42ch] leading-relaxed text-white/75">
              Set up the logo, colours and layout once. Paste in a spreadsheet and get a ready-made link for each person.
            </p>
          </div>
          <Button asChild variant="secondary" size="lg" className="bg-canary text-foreground hover:bg-canary/90 justify-self-start">
            <Link href="/teams">
              <Link2 /> Make team links
            </Link>
          </Button>
        </div>
        <div className="bg-muted grid content-between gap-10 rounded-2xl p-8 md:p-10">
          <div className="grid gap-3">
            <Code className="size-6" />
            <h2 className="text-3xl leading-tight font-semibold">Open source, so you can check</h2>
            <p className="text-muted-foreground max-w-[42ch] leading-relaxed">
              Signatures don’t carry our branding or any tracking. The code is under the MIT licence, and you can run your own copy with or
              without accounts.
            </p>
          </div>
          <Button asChild variant="outline" size="lg" className="justify-self-start">
            {SITE.repo ? <a href={SITE.repo}>See the code</a> : <Link href="/learn/why-tables">See how it works</Link>}
          </Button>
        </div>
      </section>
    </>
  )
}

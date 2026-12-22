import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What Kind Regards stores, where, and how to delete it.',
  alternates: { canonical: '/privacy' },
}

export default function Page() {
  return (
    <article className="mx-auto w-full max-w-[46rem] px-5 pt-12 md:pt-16">
      <h1 className="mb-10 text-4xl leading-[1.05] font-semibold md:text-5xl">Privacy</h1>
      <div className="prose-kr text-[1.0625rem]">
        <p>You can build and copy a signature without giving us anything. This page covers what happens in each case.</p>
        <h2>Without an account</h2>
        <ul>
          <li>Your draft is kept in your own browser. Clearing your site data removes it.</li>
          <li>
            Links made by the builder keep your details after a #, which browsers don’t send to the server. If you use a link with a ?
            instead, the details are part of the address and can appear in the server’s logs.
          </li>
          <li>Images you prepare are processed on your computer and never uploaded.</li>
          <li>When you add an image link, your browser loads the image from wherever it’s hosted to check that it works.</li>
          <li>There are no ads, no analytics and no tracking.</li>
        </ul>
        <h2>With an account</h2>
        <ul>
          <li>
            We store your email address, your name and picture if Google or GitHub shares them, and the signatures you choose to save.
          </li>
          <li>You can save a layout without your details in it.</li>
          <li>We keep a sign-in cookie, and record the IP address and browser of each sign-in to protect your account.</li>
          <li>Sign-in emails are sent for us by a mail provider, which sees your address.</li>
        </ul>
        <h2>In the emails you send</h2>
        <p>
          Signatures carry no tracking. If you use our social icons, a reader’s mail app loads them from this site, and our host may briefly
          log that request like any other. To avoid it, use text links or host the icons yourself.
        </p>
        <h2>Deleting things</h2>
        <p>
          Delete one signature, or your whole account, from <Link href="/account">your account page</Link>. It’s removed straight away and
          can’t be undone. Copies in backups go when the backups expire.
        </p>
        <h2>Questions</h2>
        <p>
          {SITE.repo ? (
            <>
              Open an issue in <a href={SITE.repo}>the repository</a>, without including personal details.
            </>
          ) : (
            'Contact whoever runs this site.'
          )}
        </p>
      </div>
    </article>
  )
}

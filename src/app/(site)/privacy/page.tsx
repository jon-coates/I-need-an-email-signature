import type { Metadata } from 'next'
import Link from 'next/link'
import { CookieSettings } from '@/components/site/cookies'
import { GTM_ID } from '@/lib/analytics'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What this site stores, where, and how to delete it.',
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
          <li>
            If you listen to your signature, a voice on your device reads it. The builder doesn’t use voices that send the words to a
            server.
          </li>
          <li>Images you prepare are processed on your computer and never uploaded.</li>
          <li>When you add an image link, your browser loads the image from wherever it’s hosted to check that it works.</li>
          <li>
            {GTM_ID ? 'There are no ads. Analytics are off unless you accept them.' : 'There are no ads, no analytics and no tracking.'}
          </li>
        </ul>
        {GTM_ID && (
          <>
            <h2 id="cookies">Cookies and analytics</h2>
            <p>
              If you accept, we load Google Analytics and Microsoft Clarity, using Google Tag Manager. If you decline, or don’t answer, none
              of them load.
            </p>
            <ul>
              <li>Google Analytics counts visits to each page, and how many signatures are copied from each template.</li>
              <li>
                Clarity records how people scroll and click, with the words on the page hidden. It doesn’t run in the builder, or on the
                teams, sign-in and account pages.
              </li>
              <li>We remove signature details from page addresses before we send them to Google.</li>
              <li>
                Google and Microsoft also receive your IP address and details about your browser, and may handle them outside your country.
                Read the <a href="https://policies.google.com/privacy">Google privacy policy</a> and the{' '}
                <a href="https://www.microsoft.com/privacy/privacystatement">Microsoft privacy statement</a>.
              </li>
              <li>
                Google’s cookies start with _ga and last up to two years. Clarity’s are called _clck and _clsk, and Microsoft can also set
                its own, such as CLID and MUID. Your answer is kept in your browser, so we don’t have to ask again.
              </li>
            </ul>
            <p>
              You can change your answer at any time in <CookieSettings className="cursor-pointer underline underline-offset-3" />.
              Declining removes the cookies from this site. Microsoft’s own have to be cleared in your browser’s settings.
            </p>
          </>
        )}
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
          Signatures carry no tracking, and nothing in them loads from this site. If you add a photo, logo or banner, a reader’s mail app
          loads it from wherever you host it. Signatures copied before 23 December 2026 may include social icons, which still load from
          here.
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

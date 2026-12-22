import Link from 'next/link'
import type { ReactNode } from 'react'
import { CompareDemo, DarkDemo } from '@/components/site/demos'
import { cn } from 'cn'
import { FONTS, type FontKey } from '@/lib/sig/model'

export interface Lesson {
  slug: string
  title: string
  /** For the footer and other tight spots. */
  short: string
  summary: string
  minutes: number
  /** The whole thing in a few lines, for people in a hurry. */
  gist: string[]
  body: () => ReactNode
}

const Table = ({ head, rows, narrow }: { head: string[]; rows: ReactNode[][]; narrow?: boolean }) => (
  <div className="overflow-x-auto rounded-xl border">
    <table className={cn('w-full text-left text-[0.9375rem]', !narrow && 'min-w-[34rem]')}>
      <thead className="bg-muted">
        <tr>
          {head.map((h) => (
            <th key={h} scope="col" className="px-4 py-2.5 font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, n) =>
              n === 0 ? (
                <th key={n} scope="row" className="px-4 py-3 align-top font-medium">
                  {c}
                </th>
              ) : (
                <td key={n} className="text-muted-foreground px-4 py-3 align-top leading-snug">
                  {c}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

const Sample = ({ font }: { font: FontKey }) => (
  <span className="text-foreground text-base whitespace-nowrap" style={{ fontFamily: FONTS[font].stack }}>
    {FONTS[font].label}
  </span>
)

export const LESSONS: Lesson[] = [
  {
    slug: 'hosting-images',
    title: 'Where to keep the images in your signature',
    short: 'Where to keep images',
    summary: 'Why a logo that looks fine to you can be missing for everyone else, and where to put it instead.',
    minutes: 3,
    gist: [
      'An image in a signature is a link. The file has to be on the web for other people to see it.',
      'Your own website is the best home for it. File sharing links are the worst.',
      'Save it at twice the size you’ll show it, as a PNG or JPG, and keep it under about 50 KB.',
    ],
    body: () => (
      <>
        <p>
          When you add a logo to a signature, the email doesn’t carry the picture. It carries an address, and the reader’s mail app goes and
          fetches the picture from there each time the email is opened.
        </p>
        <p>So the file has to be somewhere anyone can reach, without signing in, for as long as you want your old emails to look right.</p>
        <h2>Good places</h2>
        <ul>
          <li>
            <strong>Your company’s website.</strong> Upload it to the media library or files section, then copy its direct link. If someone
            else runs the site, the image helper in the builder has a message you can send them.
          </li>
          <li>
            <strong>Public cloud storage,</strong> such as Cloudflare R2 or Amazon S3, on a domain you own. You can move the files later
            without changing the address.
          </li>
          <li>
            <strong>Gmail’s own upload button,</strong> if you only use Gmail. Google hosts the copy for you.
          </li>
        </ul>
        <h2>Places that let you down</h2>
        <Table
          head={['Where', 'What goes wrong']}
          rows={[
            [
              'Google Drive',
              'The share link opens a viewer page. Google changed how Drive files can be embedded in 2024, and direct links have been unreliable since.',
            ],
            ['Dropbox, OneDrive, SharePoint', 'The link opens a page or asks for a sign-in. There’s no picture for a mail app to show.'],
            ['LinkedIn, Facebook, Instagram', 'Picture links are signed and expire. Yours works today and breaks later.'],
            ['Slack, Teams, Discord', 'Files are private to the workspace, or on links that expire.'],
            [
              'Inside the code (base64)',
              <>
                Gmail strips it, and one photo can fill Gmail’s 10,000 character limit. See{' '}
                <Out href="https://www.caniemail.com/features/image-base64/">Can I email’s data</Out>.
              </>,
            ],
          ]}
        />
        <h2>Test it in ten seconds</h2>
        <p>
          Copy the image link and open it in a private or incognito window. If you see the picture and nothing else, it’s good. If you see a
          sign-in, a page with buttons or a download, it isn’t.
        </p>
        <h2>Size and file type</h2>
        <p>
          Most screens now pack two or more pixels into the space of one. An 84 pixel photo needs to be 168 pixels wide in the file to look
          sharp. Going bigger than that adds weight to every email and nobody can see the difference.
        </p>
        <p>
          Use PNG for logos and anything with see-through areas, and JPG for photos. Classic Outlook doesn’t show WebP, and support for SVG
          varies between apps.
        </p>
        <h2>When you change the picture</h2>
        <p>
          Give the new file a new name. Mail apps and Google’s image servers keep copies, so replacing a file at the same address can leave
          people seeing the old one. Leave the old file where it is, because emails you’ve already sent still load it.
        </p>
      </>
    ),
  },
  {
    slug: 'contact-details-in-images',
    title: 'Why your phone number shouldn’t be in a picture',
    short: 'Contact details in images',
    summary: 'What happens to a signature made as one image when it’s blocked, darkened, shrunk or read aloud.',
    minutes: 2,
    gist: [
      'Plenty of people see your email with images off, at least at first.',
      'Nobody can tap, copy or search for a number in a picture.',
      'Use images for decoration, and text for anything people need.',
    ],
    body: () => (
      <>
        <p>
          It’s tempting to design a signature in Canva or Illustrator and paste in the result. It looks exactly right on your screen. Switch
          between three ordinary situations to see what happens next.
        </p>
        <div className="not-prose bg-muted rounded-2xl p-4 sm:p-6">
          <CompareDemo />
        </div>
        <h2>What you lose</h2>
        <ul>
          <li>
            <strong>Tapping.</strong> A phone number in text can be tapped to call. A picture of one has to be memorised and typed.
          </li>
          <li>
            <strong>Searching.</strong> Someone who looks for your number in their inbox next year won’t find it.
          </li>
          <li>
            <strong>Copying.</strong> CRMs and contact apps read signatures to fill in details. They read text.
          </li>
          <li>
            <strong>Hearing.</strong> A screen reader says “image” and moves on.
          </li>
        </ul>
        <h2>What images are good for</h2>
        <p>
          Your face, your logo and a banner for something you’re promoting. Each of those should make sense if it disappears. For a banner,
          that means the description repeats every word on it.
        </p>
      </>
    ),
  },
  {
    slug: 'dark-mode',
    title: 'Dark mode in Gmail, Outlook and Apple Mail',
    short: 'Dark mode',
    summary: 'Each app recolours your signature in its own way. What they change, what they leave, and how to be ready for it.',
    minutes: 4,
    gist: [
      'Gmail behaves in three different ways: its website, its iPhone app and its Android app.',
      'You can’t turn recolouring off from inside a signature.',
      'Use text wherever you can, and make sure your logo has its own background or a mid-tone colour.',
    ],
    body: () => (
      <>
        <p>
          When someone uses dark mode, their mail app has to decide what to do with a message that was designed on white. There’s no
          standard for it, so every app does something different.
        </p>
        <DarkDemo />
        <h2>Gmail</h2>
        <Table
          head={['Where', 'What it does', 'What to watch']}
          rows={[
            [
              'Gmail on the web',
              'Turns the window around the message dark and leaves the message on white.',
              'Nothing changes. This is why a signature can look fine on your computer and wrong on a phone.',
            ],
            [
              'Gmail on iPhone',
              'Flips everything. Dark text goes light, and dark backgrounds go light too.',
              'White text on a dark button becomes dark text on a pale button. Pick an accent colour you’re happy to see lightened.',
            ],
            [
              'Gmail on Android',
              'Changes only what clashes with a dark page: dark text and light backgrounds.',
              'Colours that already suit a dark screen stay as they are.',
            ],
          ]}
        />
        <p>None of the three will recolour an image. A dark logo with a see-through background ends up as dark marks on a dark page.</p>
        <h2>Outlook and Apple Mail</h2>
        <Table
          head={['Where', 'What it does']}
          rows={[
            ['New Outlook, web and phone', 'Lightens dark text and darkens light backgrounds.'],
            ['Classic Outlook', 'Recolours text and backgrounds more heavily. People can switch it off for the message with one button.'],
            [
              'Apple Mail, Mac and iPhone',
              'Decides message by message. Ordinary emails usually go dark, and heavily designed ones often stay light.',
            ],
          ]}
        />
        <h2>What to do about it</h2>
        <ul>
          <li>
            <strong>Give your logo a background.</strong> The image helper can put it on white. A version in a mid-tone colour works on
            both.
          </li>
          <li>
            <strong>Avoid pure white boxes around text.</strong> Some apps darken the box and some don’t.
          </li>
          <li>
            <strong>Use icons with their own shape.</strong> The social icons here are white marks on a solid disc, so they show up either
            way.
          </li>
          <li>
            <strong>Check your accent colour.</strong> The builder tests the recoloured version for contrast and tells you if it gets hard
            to read.
          </li>
        </ul>
        <h2>For developers</h2>
        <p>
          Newsletters can opt in with <code>prefers-color-scheme</code> or a <code>color-scheme</code> meta tag. Both need a{' '}
          <code>{'<style>'}</code> block or a <code>{'<head>'}</code>, and a signature has neither once it’s been pasted. Gmail also{' '}
          <Out href="https://www.caniemail.com/features/css-at-media-prefers-color-scheme/">doesn’t support the media query</Out>. Reports
          from 2026 say the Gmail apps have begun to respect the meta tag, which helps newsletters and doesn’t help signatures.
        </p>
        <p>
          Google doesn’t publish how its apps choose colours, so our Gmail preview is a close guess. Send a test to a real phone if dark
          mode matters to you.
        </p>
      </>
    ),
  },
  {
    slug: 'fonts',
    title: 'What’s the best font for an email signature?',
    short: 'Fonts',
    summary: 'Which fonts are safe to use, what size to use, and what happens to your brand font.',
    minutes: 5,
    gist: [
      'Use Arial if you’re not sure. Verdana and Georgia are good choices too.',
      'Set contact details at 13 or 14 pixels, which is about 10 points in Outlook.',
      'Your brand font will only show for people who have it installed, so keep it for your logo.',
    ],
    body: () => (
      <>
        <p>
          An email doesn’t carry its fonts with it. It carries a list of font names, and the reader’s device uses the first one it has. A
          good signature font is one that’s already on most computers and phones.
        </p>
        <h2>Fonts you can rely on</h2>
        <p>
          The builder has seven, and they all come with Windows and Macs. Each name below is set in its own font, if your device has it.
        </p>
        <Table
          narrow
          head={['Font', 'What it’s like']}
          rows={[
            [<Sample key="f" font="arial" />, 'Plain and compact. The safe choice.'],
            [<Sample key="f" font="verdana" />, 'Wide and very clear at small sizes. Long lines take more room.'],
            [<Sample key="f" font="tahoma" />, 'Like Verdana, but narrower.'],
            [<Sample key="f" font="trebuchet" />, 'Rounder and a bit less formal.'],
            [<Sample key="f" font="georgia" />, 'A serif that’s easy to read on screens.'],
            [<Sample key="f" font="times" />, 'Traditional, and small for its size. Go up a pixel.'],
            [<Sample key="f" font="courier" />, 'Looks like a typewriter. Very wide.'],
          ]}
        />
        <p>iPhones have all of them except Tahoma, which gets swapped for a similar font.</p>
        <p>
          Android has its own fonts and uses them in place of most of these. Arial, Verdana and Tahoma all come out as its standard sans
          serif, and Georgia and Times New Roman as its serif. Line lengths change slightly, so leave some room in your layout.
        </p>
        <h2>Size</h2>
        <p>
          Use 13 or 14 pixels for contact details, and one or two pixels more for your name. Gmail and web pages usually work in pixels,
          while Outlook uses points: 10 points is about 13 pixels, and 10.5 points is 14.
        </p>
        <p>
          Accessibility guidelines don’t set a minimum size. Anything under 12 pixels is hard to read on a phone, so keep it for small
          print.
        </p>
        <h2>Should the font be 11 or 12?</h2>
        <p>
          In Outlook, either is fine for the email itself, because Outlook measures in points. Make the signature slightly smaller, at 10 or
          10.5 points. If your app measures in pixels, 11 and 12 are both too small for contact details, so use 13 or 14.
        </p>
        <h2>Can I use my brand font or a Google font?</h2>
        <p>
          You can put its name in the code, but only people who have it installed will see it. Web pages get around this by downloading the
          font. That needs a style block, which is dropped when you paste a signature, and{' '}
          <Out href="https://www.caniemail.com/features/css-at-font-face/">Gmail doesn’t support it</Out> anyway.
        </p>
        <p>
          Your logo is the place for your brand font, because it’s an image. For the text, choose the font in the table that’s closest to
          it. Leave your phone number and email as text, since <Link href="/learn/contact-details-in-images">details in an image</Link>{' '}
          can’t be tapped, copied or read aloud.
        </p>
        <h2>What about Aptos and Calibri?</h2>
        <p>
          They look fine to you in Outlook, but not everyone has them. Aptos is one of Microsoft’s{' '}
          <Out href="https://support.microsoft.com/en-us/office/cloud-fonts-in-office-f7b009fe-037f-45ed-a556-b5fe6ede6adb">
            cloud fonts
          </Out>
          , which Microsoft lists as unavailable in Outlook on the web and on phones. Calibri comes with Windows, but Apple doesn’t include
          it on Macs or iPhones. People without them see a different font.
        </p>
        <h2>What’s the best font for a fancy signature?</h2>
        <p>
          Choose a script font that’s still easy to read when it’s small. Great Vibes and Dancing Script are two free ones on Google Fonts.
          Other people won’t have it installed, so make your name into a small image. Add your name as the image’s description, and type it
          underneath as well.
        </p>
        <h2>How do I make my name stand out?</h2>
        <p>Set it in bold, a little larger than the rest, and use your brand colour if it’s dark enough to read on white.</p>
        <h2>Keeping it tidy</h2>
        <ul>
          <li>Use one font.</li>
          <li>Leave underlines for links.</li>
          <li>Avoid long lines in capitals, which are slower to read.</li>
          <li>Choose a dark colour, and check how it looks in dark mode.</li>
        </ul>
        <h2>If the font changes after you paste it</h2>
        <p>
          In Apple Mail, untick Always match my default message font in the signature settings. In other apps, paste normally and avoid any
          option called “Paste as plain text” or “Match formatting”. The <Link href="/guides">setup guides</Link> have the steps for each
          app.
        </p>
        <h2>The technical part</h2>
        <p>
          The builder writes a list with each font, such as <code>{FONTS.trebuchet.stack}</code>. The last entry is a general type, so a
          device with none of the named fonts still picks something similar. The list is written out again on each piece of text, so none of
          it depends on a style set further up.
        </p>
        <p>
          The device details come from{' '}
          <Out href="https://learn.microsoft.com/en-us/typography/fonts/windows_11_font_list">Microsoft’s Windows 11 list</Out>,{' '}
          <Out href="https://support.apple.com/en-us/120414">Apple’s Mac list</Out>,{' '}
          <Out href="https://developer.apple.com/fonts/system-fonts/">Apple’s iPhone list</Out> and{' '}
          <Out href="https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/data/fonts/fonts.xml">
            Android’s source code
          </Out>
          . Phone makers can change the fonts on their own Android models.
        </p>
      </>
    ),
  },
  {
    slug: 'accessibility',
    title: 'A signature everyone can read',
    short: 'Accessibility',
    summary: 'Descriptions, contrast, text size and reading order, and how to check each one.',
    minutes: 3,
    gist: [
      'Describe every image in a few words.',
      'Keep text at 13 pixels or more, in a dark colour.',
      'Listen to it once. The Screen reader tab shows what’s read out, in order.',
    ],
    body: () => (
      <>
        <p>
          Your signature is under every email you send, so a small problem in it gets repeated every time you write. These four things cover
          most of it.
        </p>
        <h2>Descriptions</h2>
        <p>
          The description (developers call it alt text) is read aloud by screen readers, and shown when images are off. Write what the
          picture stands for.
        </p>
        <Table
          head={['Image', 'Good', 'Not so good']}
          rows={[
            ['Photo', 'Mina Okafor', 'Headshot of a smiling woman on yellow'],
            ['Logo', 'Banksia Studio', 'logo_final_v2.png'],
            ['Banner', 'Open studio, 14 March. Reserve a spot.', 'Banner'],
          ]}
        />
        <h2>Contrast</h2>
        <p>
          Pale grey text looks refined on a good monitor and disappears on a phone in the sun. The builder measures each colour against
          white and asks for a ratio of 4.5 to 1, which is the level AA mark in the Web Content Accessibility Guidelines.
        </p>
        <h2>Size</h2>
        <p>Thirteen or 14 pixels is comfortable for contact details. Small print can go lower, and nothing people need should be in it.</p>
        <h2>Order</h2>
        <p>
          A screen reader goes through a signature from the first cell to the last. When there are columns, it reads all of the left one,
          then all of the right. The tables here are marked as layout, so they aren’t announced as data.
        </p>
        <p>
          Repeated links are tiring to listen to. If your logo links to your website and your website is also written out, consider removing
          the link from the logo.
        </p>
      </>
    ),
  },
  {
    slug: 'what-to-include',
    title: 'What should an email signature include?',
    short: 'What to include',
    summary: 'The details people look for, what to leave out, Australian company numbers and whether you need a disclaimer.',
    minutes: 3,
    gist: [
      'Name, what you do, where you do it, and one or two ways to reach you.',
      'Write phone numbers with the country code.',
      'Add your ABN or ACN if you’re a company, and skip the long disclaimer unless your lawyer asked for it.',
    ],
    body: () => (
      <>
        <p>People go to a signature to find out who you are or how to call you. Everything else is competing with those two.</p>
        <h2>Worth having</h2>
        <ul>
          <li>
            <strong>Your name,</strong> the way you’d like to be addressed.
          </li>
          <li>
            <strong>Your job title and company.</strong> Use words an outsider would understand.
          </li>
          <li>
            <strong>One phone number,</strong> or two if you answer both. Start with the country code, like +61, so it works from overseas.
          </li>
          <li>
            <strong>Your email address.</strong> It seems redundant until your message is forwarded or printed.
          </li>
          <li>
            <strong>Your website,</strong> written out.
          </li>
        </ul>
        <h2>Worth a second thought</h2>
        <ul>
          <li>
            <strong>More than three social links.</strong> Pick the ones you’d want a client to follow.
          </li>
          <li>
            <strong>Quotes.</strong> They’re repeated under every reply, including the serious ones.
          </li>
          <li>
            <strong>Animated GIFs.</strong> Classic Outlook may show only the first frame.
          </li>
        </ul>
        <h2>Company numbers in Australia</h2>
        <p>
          Companies have to show their name and ACN on certain documents, and{' '}
          <Out href="https://asic.gov.au/for-business-and-companies/companies/register-a-company/australian-company-number-acn">
            ASIC says
          </Out>{' '}
          you can use your ABN instead if its last nine digits are your ACN. Whether an email counts depends on what’s in it. Many companies
          put the number in every signature so they don’t have to think about it. One short line does the job:
        </p>
        <p>
          <code>Banksia Studio Pty Ltd, ABN 00 000 000 000</code>
        </p>
        <h2>Disclaimers</h2>
        <p>
          A paragraph about confidentiality is rarely required, and it’s often longer than the email above it. If your industry or your
          lawyer calls for one, keep it to a sentence and link to the rest. This is general information, so ask a professional about your
          own situation.
        </p>
      </>
    ),
  },
  {
    slug: 'why-tables',
    title: 'What’s inside an email signature',
    short: 'How the code works',
    summary: 'For the technically curious: why signatures are still built with tables, and why we don’t use MJML.',
    minutes: 4,
    gist: [
      'A signature is a fragment pasted into someone else’s email, with no head and no style block.',
      'Classic Outlook lays out mail with Microsoft Word.',
      'That leaves tables, inline styles and explicit image sizes.',
    ],
    body: () => (
      <>
        <p>
          In the advanced editor, set the tips to Show me the workings and you’ll get an HTML tab and an outline of every table. It looks
          like a web page from 1999, for good reasons.
        </p>
        <h2>The limits</h2>
        <Table
          head={['What you’d like to use', 'Why you can’t']}
          rows={[
            [
              <code key="a">{'<style>'}</code>,
              'Compose boxes drop it when you paste. That rules out classes, media queries and web fonts.',
            ],
            ['Flexbox or grid', 'Classic Outlook ignores both.'],
            ['Padding on links and images', 'Classic Outlook only honours it on table cells.'],
            ['Rounded corners', 'Classic Outlook draws them square.'],
            ['CSS width on images', 'Classic Outlook reads the width and height attributes instead.'],
            ['As much code as you like', 'Gmail stops at 10,000 characters, code included.'],
          ]}
        />
        <p>
          The support data comes from <Out href="https://www.caniemail.com">Can I email</Out>, which tests these one by one.
        </p>
        <h2>What’s left</h2>
        <p>
          Each row and column is a table with inline styles. Images carry width and height attributes as well as CSS, so the space is held
          open when they’re blocked. Buttons are coloured table cells with a link inside, so they survive with images off.
        </p>
        <p>
          There’s no way to rearrange a signature for a small screen, so the same layout has to fit everywhere. The builder warns you at
          about 340 pixels.
        </p>
        <h2>Why not MJML?</h2>
        <p>
          <Out href="https://mjml.io">MJML</Out> is a great way to write newsletters. It produces a complete email document, and its
          responsive columns depend on media queries in the head. Paste that into a signature box and the head is gone, leaving a lot of
          wrapper code that counts towards Gmail’s limit. A small renderer that only knows how to make signatures produces about 3,000
          characters.
        </p>
        <h2>Is classic Outlook still worth the trouble?</h2>
        <p>
          Yes, for a while. New Outlook uses a modern browser engine, but in December 2026 Microsoft{' '}
          <Out href="https://office365itpros.com/2026/12/17/outlook-classic-support-2035/">extended support for the classic version</Out> to
          at least 2035.
        </p>
      </>
    ),
  },
  {
    slug: 'links',
    title: 'Fill in a signature with a link',
    short: 'Signature links',
    summary: 'Every detail can be set from the address, so a spreadsheet or an onboarding form can make signatures for you.',
    minutes: 3,
    gist: [
      'Add details to the address after a #, like #name=Mina.',
      'Anything after the # stays in the browser and isn’t sent to our server.',
      'Teams can paste a spreadsheet and get a link for each person.',
    ],
    body: () => (
      <>
        <p>
          As you build, the address bar keeps up. Copy it and you have a link to exactly what’s on your screen. You can also write one
          yourself:
        </p>
        <p>
          <code>/build#template=plain&name=Mina+Okafor&role=Project+lead&mobile=%2B61491570156</code>
        </p>
        <h2>What you can set</h2>
        <Table
          head={['Name', 'What it does']}
          rows={[
            [<code key="1">template</code>, 'side-by-side, plain, letterhead, one-line, studio, book-me or campaign'],
            [<code key="2">name, role, company, pronouns</code>, 'About the person'],
            [<code key="3">email, phone, mobile, website, address, booking</code>, 'How to reach them'],
            [<code key="4">legal</code>, 'Small print'],
            [
              <code key="5">photo, logo, banner</code>,
              'Image links. Add Alt or Link to the end for the description and where it goes, as in logoAlt and logoLink',
            ],
            [<code key="6">linkedin, instagram, x, github…</code>, 'Profile links, one for each network'],
            [<code key="7">accent, ink, muted</code>, 'Colours as six digits, such as 1f3fbf'],
            [
              <code key="8">font, size, icons, iconSize</code>,
              'arial, verdana, tahoma, trebuchet, georgia, times or courier. Icons can be dark, grey, brand or text',
            ],
            [<code key="9">layout</code>, 'A packed custom layout. Copy it from a link the builder made'],
          ]}
        />
        <h2>From a spreadsheet</h2>
        <p>
          With names in column A and job titles in column B, this makes a link for each row in Google Sheets or Excel. Swap in the address
          of this site.
        </p>
        <p>
          <code>{'="https://…/build#template=plain&name="&ENCODEURL(A2)&"&role="&ENCODEURL(B2)'}</code>
        </p>
        <p>
          If you’d rather not write formulas, the <Link href="/teams">teams page</Link> does the same from a paste.
        </p>
        <h2>Why the #?</h2>
        <p>
          Browsers don’t send the part after a # to the website, so names and phone numbers don’t end up in our logs. A ? works as well, for
          tools that can’t write a #, but then the details do reach the server as part of the address. Either way, whoever has the link can
          read what’s in it.
        </p>
      </>
    ),
  },
]

export const getLesson = (slug: string) => LESSONS.find((l) => l.slug === slug)

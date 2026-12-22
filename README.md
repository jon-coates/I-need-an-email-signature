# I need an email signature

A free email signature builder. Pick a template, fill in your details, and see how it looks in Gmail, Outlook and Apple Mail, with images off, in dark mode and on a phone. Then copy it and follow the guide for your mail app.

![A yellow card reading “I need an email signature”, beside a signature previewed in Gmail](src/app/opengraph-image.png)

## What it does

- **Three steps.** Pick one of seven templates, add your details, copy. It only asks for what the template uses. Every template can also show social links, a booking button, a banner and small print, once they’re filled in.
- **An advanced editor** for people who want it. Templates are made of rows, columns and blocks that you can drag around, or move with buttons.
- **Previews.** Gmail on the web, iPhone and Android, new and classic Outlook, Apple Mail and iPhone Mail, one at a time or side by side.
- **Checks.** Image links that won’t load for other people, contact details inside images, contrast in light and dark mode, phone width, Gmail’s 10,000 character limit and more. Many have a button that fixes them.
- **Image helper.** Crops and resizes a photo or logo in the browser and explains where to put it online. Files are never uploaded.
- **Links.** Every detail can be set from the address, so a spreadsheet can make a signature for each person in a team.
- **Three levels of explanation** in the advanced editor, from none to the HTML and table outlines.
- **Optional accounts**, for saving signatures or just their layouts.

## Run it

You need Node 22 or later.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The builder, links, guides and team tool all work without any settings.

### Turn on accounts

Accounts need a Postgres database and at least one way to sign in. Copy `.env.example` to `.env.local`, fill in `DATABASE_URL` and `BETTER_AUTH_SECRET`, then:

```sh
npm run db:migrate
```

In development, email sign-in works without a mail provider. The link is printed in the terminal. In production, set up Google, GitHub or [Resend](https://resend.com).

## Signature links

```
/build#template=plain&name=Mina+Okafor&role=Project+lead&mobile=%2B61+491+570+156
```

Browsers don’t send anything after the `#`, so details stay out of server logs. A `?` also works, but then the server sees them. `/learn/links` lists every name you can use.

## Put it online

It’s a standard Next.js app, so it runs on Vercel or anywhere that runs Node.

1. Set `NEXT_PUBLIC_SITE_URL` to your final address before you build. It’s used for sign-in, share links and search engines.
2. If you want accounts, add the other variables and run `npm run db:migrate` against the production database.
3. Read `src/app/(site)/privacy/page.tsx` and change it to match how you run the site.

Nothing in a signature loads from the site. If your copy has been running since signatures had social icons, keep `public/icons` where it is, because emails already sent may load them.

### Analytics

There are none unless you set `NEXT_PUBLIC_GTM_ID`. That turns on a cookie banner and a section on the privacy page, and loads Google Tag Manager for people who accept.

The builder keeps people’s details in the page address, so tags must never read the address themselves. Don’t use All Pages, Initialization or History Change triggers, and turn off enhanced measurement in GA4. Use these events, and set `page_location` to `clean_url` on every GA4 tag:

| Event              | When                                           | Data                       |
| ------------------ | ---------------------------------------------- | -------------------------- |
| `site_ready`       | Once, for the Google tag                       | `clean_url`                |
| `site_page`        | Each page                                      | `clean_url`, `clean_title` |
| `signature_copied` | A signature is copied                          | `template`, `clean_url`    |
| `clarity_ok`       | Once, on pages where Microsoft Clarity may run |                            |

## How it’s made

| Where                    | What                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `src/lib/sig/model.ts`   | What a signature is, and the validation every link, draft and saved copy goes through |
| `src/lib/sig/render.ts`  | Turns a signature into email HTML and plain text                                      |
| `src/lib/sig/clients.ts` | What each mail app does to it, including dark mode                                    |
| `src/lib/sig/checks.ts`  | The checks and their explanations                                                     |
| `src/lib/sig/link.ts`    | Links and team links                                                                  |
| `src/content`            | Setup guides and lessons                                                              |
| `src/components/builder` | The builder                                                                           |

It uses Next.js, Tailwind, [shadcn/ui](https://ui.shadcn.com), [Lucide](https://lucide.dev) and [Better Auth](https://better-auth.com). It doesn’t use MJML, which relies on a document head that’s lost when a signature is pasted. `/learn/why-tables` explains this in more detail.

### About the previews

The previews are simulations. They follow the support data published by [Can I email](https://www.caniemail.com) and reports of how each app handles dark mode, and Google and Microsoft don’t document all of it. Send yourself a test before you rely on one. If you see something different in a real app, please open an issue with a screenshot.

## Tests

```sh
npm test          # the renderer, links, checks and dark mode
npm run test:e2e  # the whole site in a browser, including accessibility
```

The account tests need a database and are skipped without one.

## Licence

[MIT](LICENSE). The sign-in icons, and the older icons in `public/icons`, are from [Font Awesome Free](https://fontawesome.com/license/free) under CC BY 4.0, and the logos belong to their owners. The sample photo is by [Christina @ wocintechchat.com](https://unsplash.com/photos/kXmKqYOGA4Y) under the [Unsplash licence](https://unsplash.com/license), so the MIT licence doesn’t cover it. Support data is from Can I email. This project isn’t affiliated with any of the mail apps or social networks it mentions.

# Contributing

Thanks for helping. Reports from real mail apps are the most useful thing you can send, because the previews are only as good as what we know about each app.

## Reporting a difference

Open an issue with the app and its version, light or dark mode, a screenshot, and a link to the signature. Use made-up details in the link, because whoever has it can read them.

## Changing the code

Run these before you open a pull request:

```sh
npm run typecheck && npm run lint && npm run format:write && npm test && npm run test:e2e
```

- **Email HTML** goes through `src/lib/sig/render.ts`. Use tables and inline styles, and add a test for anything new.
- **Mail app behaviour** lives in `src/lib/sig/clients.ts`. Say in the pull request where the information came from.
- **Links people have already shared must keep working.** Add new names to `src/lib/sig/link.ts` and leave the old ones alone.
- **Icons in `public/icons` must keep their addresses.** New signatures don’t use them, but emails that have already been sent might.
- **Words** are in plain UK English and sentence case. Say what to do first, then why.

## Security

If you find a security problem, please use GitHub’s private vulnerability reporting instead of an issue.

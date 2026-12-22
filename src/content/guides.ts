export interface Guide {
  slug: string
  app: string
  /** Shown under the name in lists. */
  where: string
  minutes: number
  intro: string
  /** What to copy: the designed version, or plain text for apps that need it. */
  use: 'designed' | 'text'
  steps: { title: string; body: string }[]
  /** What tends to go wrong, and what to do. */
  trouble: { problem: string; answer: string }[]
  note?: string
  source?: { label: string; url: string }
}

const DEFAULTS = 'If you skip this, the signature is saved but never added to anything.'

export const GUIDES: Guide[] = [
  {
    slug: 'gmail',
    app: 'Gmail',
    where: 'On a computer',
    minutes: 2,
    use: 'designed',
    intro: 'You’ll paste your signature into Gmail’s settings, then tell Gmail when to use it.',
    steps: [
      {
        title: 'Open all settings',
        body: 'Click the gear at the top right, then See all settings.',
      },
      {
        title: 'Find Signature',
        body: 'Stay on the General tab and scroll down to Signature. Click Create new and give it a name.',
      },
      {
        title: 'Paste',
        body: 'Click in the box on the right and paste. Your signature should look the way it does here.',
      },
      {
        title: 'Choose when to use it',
        body: `Under Signature defaults, pick it for new emails, and for replies and forwards if you want it there too. ${DEFAULTS}`,
      },
      {
        title: 'Save',
        body: 'Scroll to the very bottom and click Save Changes. It’s easy to miss.',
      },
    ],
    trouble: [
      {
        problem: '“The signature is too long”',
        answer:
          'Gmail allows 10,000 characters, and that counts the code. Shorten your small print or remove a block. The checks in the builder show you when you’re over.',
      },
      {
        problem: 'It lost its formatting',
        answer: 'You may have pasted as plain text. Use Ctrl+V, or ⌘V on a Mac, without Shift.',
      },
      {
        problem: 'There are two dashes above it',
        answer: 'Under the signature box, tick the option to insert the signature before quoted text and remove the “--” line.',
      },
    ],
    note: 'The Gmail app uses this signature too, unless you’ve set up a separate mobile one.',
    source: {
      label: 'Create a Gmail signature, Google',
      url: 'https://support.google.com/mail/answer/8395',
    },
  },
  {
    slug: 'gmail-app',
    app: 'Gmail app',
    where: 'iPhone and Android',
    minutes: 1,
    use: 'text',
    intro:
      'The best move is to do nothing. With no mobile signature set, the app uses the one from Gmail on your computer, design included.',
    steps: [
      {
        title: 'Set up Gmail on a computer first',
        body: 'Follow the Gmail guide. Your phone picks the signature up from there.',
      },
      {
        title: 'Open the app’s settings',
        body: 'Tap Menu at the top left, then Settings, then your account.',
      },
      {
        title: 'Check there’s no mobile signature',
        body: 'On iPhone, open Signature settings and turn Mobile Signature off. On Android, open Mobile signature and clear the box.',
      },
      {
        title: 'Send yourself an email',
        body: 'You won’t see the signature while you write. It’s added when you send.',
      },
    ],
    trouble: [
      {
        problem: 'It’s plain text on my phone',
        answer: 'A mobile signature is switched on and is replacing the designed one. Mobile signatures are text only.',
      },
      {
        problem: 'I have more than one account',
        answer: 'The setting is separate for each account, so check them all.',
      },
    ],
    source: {
      label: 'Create a Gmail signature on iPhone, Google',
      url: 'https://support.google.com/mail/answer/8395?co=GENIE.Platform%3DiOS',
    },
  },
  {
    slug: 'outlook',
    app: 'Outlook',
    where: 'New Outlook for Windows, and the web',
    minutes: 2,
    use: 'designed',
    intro: 'New Outlook and Outlook on the web share the same settings screen, so these steps cover both.',
    steps: [
      {
        title: 'Open signatures',
        body: 'Open Settings, then Accounts, then Signatures.',
      },
      { title: 'Add one', body: 'Choose Add signature and give it a name.' },
      {
        title: 'Paste',
        body: 'Click in the editing box and paste. If Outlook asks, keep the source formatting.',
      },
      {
        title: 'Choose when to use it',
        body: `Tick the boxes to add it to new messages, and to replies and forwards. ${DEFAULTS}`,
      },
      {
        title: 'Save',
        body: 'Click Save, then start a new message to check it.',
      },
    ],
    trouble: [
      {
        problem: 'I can’t find these settings',
        answer: 'You may be using classic Outlook. If you see File, then Options, follow the classic Outlook guide.',
      },
      {
        problem: 'It’s missing on my other computer',
        answer:
          'Outlook can keep some signatures on one device only. Repeat the steps there, or choose to store it with your account if Outlook offers that.',
      },
    ],
    source: {
      label: 'Add an email signature in Outlook, Microsoft',
      url: 'https://support.microsoft.com/en-au/office/how-to-add-and-change-an-email-signature-in-outlook-8ee5d4f4-68fd-464a-a1c1-0e1c80bb27f2',
    },
  },
  {
    slug: 'outlook-classic',
    app: 'Classic Outlook',
    where: 'For Windows',
    minutes: 3,
    use: 'designed',
    intro:
      'Classic Outlook is the desktop version with File and Options at the top. It rewrites what you paste, so adding the file directly is the more faithful way.',
    steps: [
      {
        title: 'Open signatures',
        body: 'Go to File, then Options, then Mail, and click Signatures.',
      },
      { title: 'Add one', body: 'Click New and give it a name.' },
      {
        title: 'Paste',
        body: 'Right-click in the Edit signature box and choose Keep Source Formatting.',
      },
      {
        title: 'Choose when to use it',
        body: `At the right, set it for New messages and for Replies/forwards. ${DEFAULTS}`,
      },
      { title: 'Click OK', body: 'Start a new message to check it.' },
    ],
    trouble: [
      {
        problem: 'The spacing or sizes changed',
        answer:
          'Download the .htm file from the builder. Press Windows+R, enter %APPDATA%\\Microsoft\\Signatures and put the file in that folder. Restart Outlook and it appears in the list, untouched.',
      },
      {
        problem: 'My photo is square',
        answer:
          'Classic Outlook lays out mail with Microsoft Word, which ignores rounded corners. Use the image helper to cut the circle into the file.',
      },
      {
        problem: 'Images look bigger than they should',
        answer:
          'This happens when the screen is scaled above 100%. Signatures from this builder carry fixed sizes, which keeps it to a minimum.',
      },
    ],
    note: 'Classic Outlook isn’t going away soon. In December 2026 Microsoft extended support to at least 2035.',
    source: {
      label: 'Add an email signature in Outlook, Microsoft',
      url: 'https://support.microsoft.com/en-au/office/how-to-add-and-change-an-email-signature-in-outlook-8ee5d4f4-68fd-464a-a1c1-0e1c80bb27f2',
    },
  },
  {
    slug: 'outlook-mac',
    app: 'Outlook for Mac',
    where: 'On a Mac',
    minutes: 2,
    use: 'designed',
    intro: 'You’ll add the signature in Outlook’s settings, then set it as the default for your account.',
    steps: [
      {
        title: 'Open signatures',
        body: 'In the menu bar choose Outlook, then Settings, then Signatures.',
      },
      { title: 'Add one', body: 'Click the plus and type a name.' },
      {
        title: 'Paste',
        body: 'Click in the editor, clear anything that’s there and paste. Close the window to save.',
      },
      {
        title: 'Choose when to use it',
        body: `Back in Signatures, use Set default signature to pick your account, new messages, and replies or forwards. ${DEFAULTS}`,
      },
    ],
    trouble: [
      {
        problem: 'It pasted as plain text',
        answer: 'Use ⌘V, not Paste and Match Style.',
      },
      {
        problem: 'It isn’t on my iPhone',
        answer: 'Outlook’s phone app has its own signature setting. There’s a separate guide for it.',
      },
    ],
    source: {
      label: 'Create a signature in Outlook for Mac, Microsoft',
      url: 'https://support.microsoft.com/en-us/office/create-and-insert-a-signature-in-outlook-for-mac-f4d21492-0956-4429-95ad-2769745b539c',
    },
  },
  {
    slug: 'outlook-app',
    app: 'Outlook app',
    where: 'iPhone and Android',
    minutes: 1,
    use: 'text',
    intro: 'Outlook’s phone app has a simpler signature editor that doesn’t keep images, so use the plain text version.',
    steps: [
      {
        title: 'Get the text version onto your phone',
        body: 'In the builder, choose Copy as text and send it to yourself.',
      },
      {
        title: 'Open the setting',
        body: 'In Outlook, tap your picture, then Settings, then Mail, then Signature.',
      },
      {
        title: 'Paste',
        body: 'Replace “Get Outlook for iOS” or “Get Outlook for Android” with your text.',
      },
      {
        title: 'More than one account?',
        body: 'Turn on Per Account Signature to give each its own.',
      },
    ],
    trouble: [
      {
        problem: 'I pasted the designed one and the images vanished',
        answer: 'That’s expected here. People report that images disappear when the signature is saved.',
      },
    ],
    source: {
      label: 'Can I change my email signature?, Microsoft',
      url: 'https://support.microsoft.com/en-us/outlook/can-i-change-my-email-signature',
    },
  },
  {
    slug: 'apple-mail',
    app: 'Apple Mail',
    where: 'On a Mac',
    minutes: 2,
    use: 'designed',
    intro: 'Mail keeps your design well, as long as you switch off one setting before you paste.',
    steps: [
      {
        title: 'Open signatures',
        body: 'In the menu bar choose Mail, then Settings, then Signatures.',
      },
      {
        title: 'Add one',
        body: 'Choose your account on the left, click the plus and type a name.',
      },
      {
        title: 'Switch off font matching',
        body: 'Untick Always match my default message font. If it’s on, Mail replaces your fonts and sizes.',
      },
      {
        title: 'Paste',
        body: 'Delete the text Mail put there and paste yours. Images may look missing in this box. They’ll show in a message.',
      },
      {
        title: 'Choose when to use it',
        body: `Next to Choose Signature, pick it by name. ${DEFAULTS}`,
      },
    ],
    trouble: [
      {
        problem: 'Images don’t show in my own messages',
        answer: 'Check Mail, Settings, Privacy. If remote content is blocked, you won’t see your own images, though other people will.',
      },
      {
        problem: 'It’s under the quoted message in replies',
        answer: 'Tick Place signature above quoted text at the bottom of the same window.',
      },
    ],
    source: {
      label: 'Edit text and email signatures in Mail on Mac, Apple',
      url: 'https://support.apple.com/en-au/guide/mail/mail11943/mac',
    },
  },
  {
    slug: 'iphone',
    app: 'iPhone Mail',
    where: 'iPhone and iPad',
    minutes: 1,
    use: 'text',
    intro: 'Mail on iPhone is made for text signatures, and has no way to add an image. A short text version is the reliable choice.',
    steps: [
      {
        title: 'Get the text version onto your phone',
        body: 'In the builder, choose Copy as text and send it to yourself. With an Apple device nearby, you can copy on one and paste on the other.',
      },
      {
        title: 'Open the setting',
        body: 'Open Settings, tap Apps, then Mail, then Signature. On iOS 17 and earlier, Mail is in the main Settings list.',
      },
      { title: 'Paste', body: 'Replace “Sent from my iPhone” with your text.' },
      {
        title: 'More than one account?',
        body: 'Tap Per Account to give each its own.',
      },
    ],
    trouble: [
      {
        problem: 'The phone number isn’t a link',
        answer: 'It will be when it arrives. Most phones and mail apps turn numbers into links by themselves.',
      },
    ],
  },
  {
    slug: 'thunderbird',
    app: 'Thunderbird',
    where: 'Windows, Mac and Linux',
    minutes: 2,
    use: 'designed',
    intro: 'Thunderbird can read your signature straight from a file, which keeps it exactly as designed.',
    steps: [
      {
        title: 'Download the file',
        body: 'In the builder, choose Download .htm and keep the file somewhere it won’t be moved.',
      },
      {
        title: 'Open account settings',
        body: 'Open the menu, choose Account Settings and click the name of your account.',
      },
      {
        title: 'Attach the file',
        body: 'Tick Attach the signature from a file instead, click Choose and pick your file.',
      },
      {
        title: 'Check it',
        body: 'Start a new message. If you see code instead of a design, switch on composing in HTML under Composition & Addressing.',
      },
    ],
    trouble: [
      {
        problem: 'It disappeared',
        answer: 'Thunderbird reads the file each time, so moving or renaming it breaks the link. Choose it again.',
      },
    ],
    source: {
      label: 'Signatures, Mozilla',
      url: 'https://support.mozilla.org/en-US/kb/signatures',
    },
  },
]

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug)

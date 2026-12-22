import { describe, expect, it } from 'vitest'
import { runChecks } from './checks'
import { CLIENTS, darken, getClient, simulate } from './clients'
import { applyDrop, findBlock, moveBlock, needs, removeColumn, removeSlot, row } from './edit'
import { assessImageUrl, isDarkOnClear } from './image-url'
import { forTeam, fromParams, packLayout, readLocation, teamLinks, toLink, toParams, unpackLayout } from './link'
import { emptyDetails, parseDesign, safeUrl, type Design } from './model'
import { readColour, readingOrder, renderHtml, renderText, resolveText, telHref } from './render'
import { designFrom, isCustom, SAMPLE, switchTemplate, TEMPLATES } from './templates'

const strip = (d: Design) => JSON.parse(JSON.stringify(d, (k, v) => (k === 'id' ? undefined : v)))
const via = (d: Design) => {
  const url = new URL(toLink(d, 'https://x.test'))
  return readLocation(url)!
}

describe('simple editing', () => {
  it('knows a layout is unchanged after validation reorders its keys', () => {
    for (const t of TEMPLATES) {
      const d = parseDesign(JSON.parse(JSON.stringify(designFrom(t.id, SAMPLE))))!
      expect(isCustom(d)).toBe(false)
      expect(toParams(d).has('layout')).toBe(false)
    }
  })
  it('takes an image out with its column, and the line beside it', () => {
    const layout = removeSlot(designFrom('side-by-side').layout, 'photo')
    expect(layout[0].cols).toHaveLength(1)
    expect(layout[0].cols[0].rule).toBe(false)
    expect(isCustom({ ...designFrom('side-by-side'), layout })).toBe(true)
  })
  it('asks only for what the template shows', () => {
    const { keys, socials } = needs(designFrom('one-line'))
    expect([...keys].sort()).toEqual(['company', 'legal', 'mobile', 'name', 'role', 'website'])
    expect(socials).toBe(false)
    expect(needs(designFrom('book-me')).keys.has('booking')).toBe(true)
  })
  it('gives every template the same extras, shown only when they’re filled in', () => {
    for (const { id } of TEMPLATES) {
      const bare = { ...emptyDetails(), name: 'Ada Lim' }
      const empty = renderHtml(designFrom(id, bare))
      expect(empty, id).not.toMatch(/<img|linkedin|Book a time/i)
      const full = renderHtml(
        designFrom(id, { ...bare, socials: SAMPLE.socials, booking: SAMPLE.booking, legal: 'ABN 00', images: SAMPLE.images }),
      )
      for (const part of ['linkedin.com', 'Book a time with me', 'banner.png', 'ABN 00'])
        expect(full.split(part).length - 1, `${id}: ${part}`).toBe(1)
      expect(full.length, id).toBeLessThan(10_000)
    }
    const preview = renderHtml(designFrom('one-line'), { ghosts: SAMPLE })
    expect(preview).toContain('Mina Okafor')
    expect(preview).not.toMatch(/linkedin|banner|Book a time/i)
  })
  it('keeps a chosen colour when the template changes, and not a default one', () => {
    const plain = designFrom('plain', SAMPLE)
    expect(switchTemplate(plain, 'studio').look.accent).toBe(designFrom('studio').look.accent)
    const pink = { ...plain, look: { ...plain.look, accent: '#a3195b' } }
    expect(switchTemplate(pink, 'studio').look.accent).toBe('#a3195b')
    expect(switchTemplate(pink, 'studio').details).toBe(pink.details)
  })
})

describe('render', () => {
  it.each(TEMPLATES.map((t) => t.id))('%s fits Gmail and uses only inline styles', (id) => {
    const html = renderHtml(designFrom(id, SAMPLE), {
      origin: 'https://example.com',
    })
    expect(html.length).toBeLessThan(10_000)
    expect(html).not.toMatch(/<style|class=|display:flex|undefined|NaN/)
    for (const img of html.match(/<img[^>]*>/g) ?? []) {
      expect(img).toMatch(/ width="\d+"/)
      expect(img).toMatch(/ height="\d+"/)
      expect(img).toMatch(/ alt="[^"]+"/)
      expect(img).toMatch(/src="https:\/\//)
    }
  })

  it('escapes everything a link could carry', () => {
    const d = designFrom('letterhead', {
      ...SAMPLE,
      name: '<img src=x onerror=alert(1)>',
      website: 'javascript:alert(1)',
      booking: 'javascript:alert(1)',
      images: {
        ...SAMPLE.images,
        logo: {
          src: 'https://a.test/"onload="x',
          alt: '"><script>',
          link: 'javascript:x',
          w: 1,
          h: 1,
        },
      },
      socials: [{ platform: 'x', url: 'javascript:alert(1)' }],
    })
    const doc = new DOMParser().parseFromString(renderHtml(d), 'text/html')
    expect(doc.querySelectorAll('script,[onerror],[onload]')).toHaveLength(0)
    expect([...doc.querySelectorAll('a')].map((a) => a.getAttribute('href')).join()).not.toContain('javascript')
  })

  it('drops empty parts and their separators', () => {
    const has =
      (...keys: string[]) =>
      (k: string) =>
        keys.includes(k)
    expect(resolveText('{role}[, {company}]', has('role', 'company'))).toBe('{role}, {company}')
    expect(resolveText('{role}[, {company}]', has('role'))).toBe('{role}')
    expect(resolveText('{role}[, {company}]', has('company'))).toBe('{company}')
    expect(resolveText('{name}[ ({pronouns})]', has('name'))).toBe('{name}')
    expect(resolveText('{role}', has())).toBe('')
    expect(resolveText('- Typed as is -', has())).toBe('- Typed as is -')
  })

  it('makes phone links that dial', () => {
    expect(telHref('+61 (0)7 5550 0142')).toBe('tel:+61755500142')
    expect(telHref('(07) 5550 0142')).toBe('tel:0755500142')
  })

  it('never exports placeholders unless asked', () => {
    expect(renderHtml(designFrom('side-by-side'))).toBe('')
    expect(renderHtml(designFrom('side-by-side'), { ghosts: SAMPLE })).toContain('Mina Okafor')
  })

  it('has a text version and a reading order', () => {
    const d = designFrom('side-by-side', SAMPLE)
    expect(renderText(d)).toContain('+61 491 570 156')
    expect(readingOrder(d)[0]).toEqual({ kind: 'image', text: 'Mina Okafor' })
  })
})

describe('links', () => {
  it.each(TEMPLATES.map((t) => t.id))('%s survives a round trip', (id) => {
    const d = designFrom(id, SAMPLE)
    d.details.images = structuredClone(d.details.images)
    for (const i of Object.values(d.details.images)) Object.assign(i, { w: 0, h: 0 })
    d.look.accent = '#aa0055'
    d.layout[0].gap = 31
    expect(strip(via(d))).toEqual(strip(d))
  })
  it('keeps personal details out of the part sent to a server', () => {
    const url = new URL(toLink(designFrom('plain', SAMPLE), 'https://x.test'))
    expect(url.search).toBe('')
    expect(url.pathname).toBe('/build')
  })
  it('reads hand-written links with a ?', () => {
    const d = readLocation({
      search: '?name=Sam&accent=ff0000&template=plain&font=nope',
      hash: '',
    })!
    expect([d.details.name, d.look.accent, d.look.font, d.template]).toEqual(['Sam', '#ff0000', 'arial', 'plain'])
  })
  it('ignores unrelated and hostile parameters', () => {
    expect(fromParams(new URLSearchParams('utm_source=x'))).toBeNull()
    expect(unpackLayout('nonsense')).toBeNull()
    const bomb = packLayout([
      row([
        {
          id: 'a',
          type: 'text',
          text: 'x'.repeat(500_000),
          step: 0,
          bold: false,
          tone: 'ink',
        },
      ]),
    ])
    expect(unpackLayout(bomb)).toBeNull()
  })
  it('clears one person’s details for a team', () => {
    const p = toParams(forTeam(designFrom('side-by-side', SAMPLE)))
    expect([p.get('company'), p.get('name'), p.get('email'), p.get('mobile'), p.get('photo')]).toEqual([
      'Banksia Studio',
      null,
      null,
      null,
      null,
    ])
  })
  it('makes a link per spreadsheet row', () => {
    const r = teamLinks('Full name\tJob title\tShoe size\nAda Lim\tEngineer\t9\n\t\t', designFrom('plain', SAMPLE), 'https://x.test')
    expect(r.people).toHaveLength(1)
    expect(r.ignored).toEqual(['Shoe size'])
    expect(readLocation(new URL(r.people[0].link))!.details).toMatchObject({
      name: 'Ada Lim',
      role: 'Engineer',
      company: 'Banksia Studio',
    })
    expect(teamLinks('name,role\n"Lim, Ada","Said ""hi"""', designFrom('plain'), '').people[0].name).toBe('Lim, Ada')
    expect(teamLinks('role\nx', designFrom('plain'), '').problem).toMatch(/name/)
  })
})

describe('client simulation', () => {
  const html = renderHtml(designFrom('side-by-side', SAMPLE), {
    origin: 'https://example.com',
  })
  const run = (id: Parameters<typeof getClient>[0], images = true, dark = false) => simulate(html, getClient(id), { images, dark })
  it('squares corners in classic Outlook only', () => {
    expect(run('gmail')).toContain('border-radius')
    expect(run('outlook-classic')).not.toContain('border-radius')
  })
  it('swaps images for their descriptions', () => {
    for (const c of CLIENTS) expect(run(c.id, false)).not.toContain('<img')
    expect(run('gmail', false)).toContain('Mina Okafor')
  })
  it('treats the three Gmails differently in dark mode', () => {
    const d = designFrom('book-me', SAMPLE)
    d.look.accent = '#3b1a5c'
    const h = renderHtml(d)
    const bg = (id: Parameters<typeof getClient>[0]) =>
      /background-color:\s*(#\w+)/.exec(simulate(h, getClient(id), { images: true, dark: true }))![1]
    expect(bg('gmail')).toBe('#3b1a5c')
    expect(bg('gmail-android')).toBe('#3b1a5c')
    expect(bg('gmail-iphone')).not.toBe('#3b1a5c')
  })
  it('spots artwork that vanishes on a dark page', () => {
    const px = (...list: number[][]) => new Uint8ClampedArray(list.flat())
    expect(isDarkOnClear(px([0, 0, 0, 0], [10, 10, 10, 255]))).toBe(true)
    expect(isDarkOnClear(px([0, 0, 0, 0], [250, 200, 80, 255]))).toBe(false)
    expect(isDarkOnClear(px([255, 255, 255, 255], [10, 10, 10, 255]))).toBe(false)
    const d = designFrom('letterhead', SAMPLE)
    expect(
      runChecks(d, '', {
        logo: { state: 'loaded', w: 480, h: 144, bytes: null, dark: true },
      })[0].id,
    ).toBe('dark-image')
  })
  it('keeps every template readable after recolouring', () => {
    for (const t of TEMPLATES) expect(runChecks(designFrom(t.id, SAMPLE), '').map((c) => c.id)).toContain('dark-good')
  })
  it('recolours only where the app does', () => {
    expect(run('gmail', true, true)).toBe(run('gmail'))
    expect(run('outlook', true, true)).not.toBe(run('outlook'))
    expect(darken('#111111', 'text', 'partial')).not.toBe('#111111')
    expect(darken('#eeeeee', 'text', 'partial')).toBe('#eeeeee')
  })
})

describe('checks', () => {
  const ids = (d: Design, probes = {}) => runChecks(d, renderHtml(d), probes).map((c) => `${c.level}:${c.id}`)
  it('starts by asking for a name', () => expect(ids(designFrom('plain'))[0]).toBe('fix:name'))
  it('has nothing to fix in any template with sample details', () => {
    for (const t of TEMPLATES) expect(ids(designFrom(t.id, SAMPLE)).filter((i) => i.startsWith('fix'))).toEqual([])
  })
  it('catches contact details that only exist in an image', () => {
    const d = designFrom('campaign', {
      ...emptyDetails(),
      name: 'Sam',
      images: {
        ...emptyDetails().images,
        banner: {
          src: 'https://a.test/b.png',
          alt: 'Call 07 5550 0142',
          link: '',
          w: 0,
          h: 0,
        },
      },
    })
    expect(ids(d)).toEqual(expect.arrayContaining(['fix:contact-in-image', 'fix:no-contact']))
  })
  it('fixes what it offers to fix', () => {
    const d = designFrom('side-by-side', {
      ...SAMPLE,
      mobile: '0491 570 156',
      images: {
        ...SAMPLE.images,
        photo: { ...SAMPLE.images.photo, src: 'http://a.test/p.png', alt: '' },
      },
    })
    let next = d
    for (const c of runChecks(d, '')) if (c.level === 'fix' && c.fix) next = c.fix.apply(next)
    next = runChecks(next, '')
      .find((c) => c.id === 'phone')!
      .fix!.apply(next)
    expect(next.details.mobile).toBe('+61 491 570 156')
    expect(next.details.images.photo).toMatchObject({
      src: 'https://a.test/p.png',
      alt: 'Mina Okafor',
    })
    expect(ids(next).filter((i) => i.startsWith('fix'))).toEqual([])
  })
  it('notices small and broken images', () => {
    const d = designFrom('side-by-side', SAMPLE)
    expect(ids(d, { photo: { state: 'loaded', w: 84, h: 84, bytes: null } })).toContain('consider:photo-small')
    expect(ids(d, { photo: { state: 'failed' } })).toContain('fix:photo-load')
  })
  it.each([
    'data:image/png;base64,AA',
    'https://drive.google.com/uc?export=view&id=1',
    'https://media.licdn.com/a.jpg?e=1',
    'http://a.test/a.png',
    'https://a.test/a.svg',
    'C:\\Users\\me\\logo.png',
    'https://a.test/a.webp',
  ])('rejects %s', (u) => expect(assessImageUrl(u).ok).toBe(false))
  it('accepts an ordinary link', () => expect(assessImageUrl('https://example.com/logo.png').ok).toBe(true))
})

describe('layout edits', () => {
  it('moves a block through every position and back', () => {
    const start = designFrom('side-by-side').layout
    const id = start[0].cols[0].blocks[0].id
    let l = start
    for (let i = 0; i < 20; i += 1) l = moveBlock(l, id, 1)
    expect(findBlock(l, id)?.ri).toBe(1)
    for (let i = 0; i < 20; i += 1) l = moveBlock(l, id, -1)
    expect(findBlock(l, id)).toMatchObject({ ri: 0, ci: 0, bi: 0 })
    const count = (x: typeof l) => x.flatMap((r) => r.cols.flatMap((c) => c.blocks)).length
    expect(count(l)).toBe(count(start))
  })
  it('keeps blocks when a column goes', () => {
    const l = designFrom('side-by-side').layout
    const [a, b] = l[0].cols
    expect(removeColumn(l, a.id)[0].cols[0].blocks).toHaveLength(a.blocks.length + b.blocks.length)
  })
  it('drops rows and blocks', () => {
    const l = designFrom('side-by-side').layout
    expect(applyDrop(l, { kind: 'row', id: l[1].id }, { kind: 'before-row', id: l[0].id })[0].id).toBe(l[1].id)
    const b = l[0].cols[0].blocks[0]
    expect(applyDrop(l, { kind: 'block', id: b.id }, { kind: 'after-row', id: l[1].id })).toHaveLength(3)
  })
})

describe('input safety', () => {
  it('allows only web links', () => {
    expect(safeUrl('example.com')).toBe('https://example.com/')
    expect(safeUrl('javascript:alert(1)')).toBe('')
    expect(safeUrl('data:text/html,x')).toBe('')
  })
  it('refuses malformed designs', () => {
    expect(parseDesign({})).toBeNull()
    expect(parseDesign({ ...designFrom('plain'), look: { accent: 'red;x:y' } })).toBeNull()
  })
})

describe('readColour', () => {
  it('takes the ways people paste colours', () => {
    for (const text of ['#1f3fbf', '1F3FBF', ' #1f3fbf ', '31, 63, 191', 'rgb(31 63 191)']) expect(readColour(text), text).toBe('#1f3fbf')
    expect(readColour('#13b')).toBe('#1133bb')
  })
  it('refuses anything else', () => {
    for (const text of ['', 'blue', '#12345', '300, 0, 0', 'red;}', '1f3fbf00']) expect(readColour(text), text).toBeNull()
  })
})

describe('social links', () => {
  it('are words, so nothing in a signature loads from this site', () => {
    for (const t of TEMPLATES) {
      const d = designFrom(t.id, { ...SAMPLE, images: emptyDetails().images })
      expect(renderHtml(d, { origin: 'https://site.test' }), t.id).not.toMatch(/site\.test|<img/)
    }
  })
  it('replace the icons that older links asked for', () => {
    const d = fromParams(
      new URLSearchParams('template=side-by-side&name=Ada&icons=brand&iconSize=24&linkedin=https://linkedin.com/in/ada'),
    )!
    expect(renderHtml(d)).toContain('>LinkedIn</a>')
    expect(renderHtml(d)).not.toContain('<img')
  })
})

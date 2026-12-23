'use client'

import { cn } from 'cn'
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Eye,
  FileDown,
  FolderOpen,
  GraduationCap,
  LayoutPanelTop,
  Link2,
  LogIn,
  Palette,
  PencilLine,
  Redo2,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  User,
  Users,
  Image as ImageIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Mark } from '@/components/site/logo'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { download, slug } from '@/lib/image-tools'
import type { SignInWays } from '@/lib/server/auth'
import { asFile, runChecks, type Target } from '@/lib/sig/checks'
import { assessImageUrl, probeImage, type Probe } from '@/lib/sig/image-url'
import { forTeam, readLocation, toLink, toParams } from '@/lib/sig/link'
import { DETAIL_KEYS, IMAGE_SLOTS, parseDesign, type Block, type Design, type Details, type ImageSlot } from '@/lib/sig/model'
import { readingOrder, renderHtml, renderText } from '@/lib/sig/render'
import { keysOf, usesSlot } from '@/lib/sig/edit'
import { designFrom, SAMPLE, TEMPLATES } from '@/lib/sig/templates'
import { trackCopied } from '@/lib/analytics'
import { SITE } from '@/lib/site'
import { ChecksPanel, summary } from './checks-panel'
import { DetailsPanel } from './details-panel'
import { ImageHelper } from './image-helper'
import { ImagesPanel, SLOTS } from './images-panel'
import { copySignature, InstallDialog, type Copied } from './install-dialog'
import { LayoutPanel } from './layout-panel'
import { LookPanel } from './look-panel'
import { api, SaveDialog, type Saved } from './save-dialog'
import { SimplePanel, type Step } from './simple-panel'
import { Start } from './start'
import { FIRST_VIEW, SIMPLE_VIEW, Stage, type View } from './stage'
import { TIP_LEVELS, TipsContext, type TipLevel } from './tips'
import { useDesign } from './use-design'

const DRAFT = 'kr:draft'
const TIPS = 'kr:tips'
const MODE = 'kr:mode'

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Private windows can refuse storage. The link in the address bar still has the draft.
    }
  },
}

const isEmpty = (d: Details) =>
  DETAIL_KEYS.every((k) => !d[k].trim()) && IMAGE_SLOTS.every((s) => !d.images[s].src) && d.socials.length === 0
/** The sample person, minus anything that would look like a real choice. */
const GHOSTS: Details = { ...SAMPLE, pronouns: '', address: '', legal: '' }

interface Props {
  accounts: boolean
  ways: SignInWays
  signedIn: boolean
}

export function Builder({ accounts, ways, signedIn }: Props) {
  const { design, edit, load, undo, redo, canUndo, canRedo } = useDesign(useMemo(() => designFrom('side-by-side'), []))
  const [ready, setReady] = useState(false)
  const [choosing, setChoosing] = useState(true)
  const [advanced, setAdvanced] = useState(false)
  const [step, setStep] = useState<Step>(0)
  const [tab, setTab] = useState<Target>('details')
  const [selected, setSelected] = useState<string | null>(null)
  const [view, setView] = useState<View>(SIMPLE_VIEW)
  const [tips, setTips] = useState<TipLevel>('helpful')
  const [probes, setProbes] = useState<Record<string, Probe>>({})
  const [helper, setHelper] = useState<ImageSlot | null>(null)
  const [install, setInstall] = useState(false)
  const [copied, setCopied] = useState<Copied>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saved, setSaved] = useState<(Saved & { snapshot: string }) | null>(null)
  const [saving, setSaving] = useState(false)
  const [mobile, setMobile] = useState<'edit' | 'preview'>('edit')
  const [origin, setOrigin] = useState(SITE.url)

  // Opening: a saved signature, then a link, then the draft in this browser.
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current) return
    opened.current = true
    setOrigin(location.origin)
    const level = store.get(TIPS)
    if (TIP_LEVELS.some((t) => t.id === level)) setTips(level as TipLevel)

    const params = new URLSearchParams(location.search)
    const mode = params.get('mode') ?? store.get(MODE)
    if (mode === 'advanced') {
      setAdvanced(true)
      setView(FIRST_VIEW)
      store.set(MODE, mode)
    }
    const savedId = params.get('saved')
    const linked = readLocation(location)
    let draft: Design | null = null
    try {
      draft = parseDesign(JSON.parse(store.get(DRAFT) ?? 'null'))
    } catch {
      draft = null
    }
    // Someone who has already picked a design carries on from their details.
    const started = Boolean(savedId || linked || (draft && !isEmpty(draft.details)))
    if (started) setStep(1)
    if (started || params.has('mode') || params.has('save') || mode === 'advanced') setChoosing(false)
    const start = async () => {
      if (savedId && accounts) {
        try {
          const { signature } = await api<{
            signature: Saved & { design: Design }
          }>(`/api/signatures/${encodeURIComponent(savedId)}`)
          load(signature.design)
          setSaved({
            id: signature.id,
            name: signature.name,
            snapshot: JSON.stringify(signature.design),
          })
          return
        } catch (error) {
          toast.error(error instanceof Error ? error.message : 'That signature didn’t open.')
        }
      }
      if (draft) load(draft)
      if (linked && draft && isEmpty(linked.details)) {
        // Only a design, such as a template from the gallery: keep their details.
        load(draft)
        load({ ...linked, details: draft.details }, true)
      } else if (linked) {
        const replaces = draft && !isEmpty(draft.details) && toParams(draft).toString() !== toParams(linked).toString()
        load(linked, Boolean(replaces))
        if (replaces) toast.info('Opened from a link. Undo brings back your last draft.')
      }
    }
    start().finally(() => {
      setReady(true)
      if (params.has('save')) setSaveOpen(true)
    })
  }, [accounts, load])

  // Keeping: this browser, and the address bar so the page can be bookmarked.
  useEffect(() => {
    // Until they choose, a refresh should bring the choice back.
    if (!ready || choosing) return
    const keep = () => store.set(DRAFT, JSON.stringify(design))
    // Leaving or closing the tab can beat the timer.
    window.addEventListener('pagehide', keep)
    const timer = setTimeout(() => {
      keep()
      const query = saved ? `?saved=${saved.id}` : ''
      history.replaceState(null, '', `/build${query}${saved ? '' : `#${toParams(design)}`}`)
    }, 350)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', keep)
    }
  }, [design, ready, choosing, saved])

  // Looking at images, once each, from this browser.
  const sources = IMAGE_SLOTS.map((s) => design.details.images[s].src.trim()).join('\n')
  const asked = useRef(new Set<string>())
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const src of sources.split('\n')) {
        if (!src || asked.current.has(src) || !assessImageUrl(src).ok) continue
        asked.current.add(src)
        const full = /^(https?:|\/)/i.test(src) ? src : `https://${src}`
        probeImage(full).then((probe) => {
          setProbes((p) => ({ ...p, [src]: probe }))
          // A later try should be able to succeed once the file is really there.
          if (probe.state === 'failed') asked.current.delete(src)
        })
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [sources])

  /** The design with real image proportions, so heights are right everywhere. */
  const sized = useMemo<Design>(() => {
    const images = { ...design.details.images }
    for (const slot of IMAGE_SLOTS) {
      const probe = probes[images[slot].src.trim()]
      if (probe?.state === 'loaded')
        images[slot] = {
          ...images[slot],
          w: Math.min(probe.w, 20000),
          h: Math.min(probe.h, 20000),
        }
    }
    return { ...design, details: { ...design.details, images } }
  }, [design, probes])

  const slotProbes = useMemo(() => {
    const out: Partial<Record<ImageSlot, Probe>> = {}
    for (const slot of IMAGE_SLOTS) {
      const src = design.details.images[slot].src.trim()
      if (src) out[slot] = probes[src] ?? { state: 'loading' }
    }
    return out
  }, [design.details.images, probes])

  const site = SITE.url.startsWith('http://localhost') ? origin : SITE.url
  const exportHtml = useMemo(() => renderHtml(sized, { origin: site }), [sized, site])
  // The last step shows exactly what will be copied.
  const placeholders = advanced || step < 2 || !exportHtml
  const example = isEmpty(design.details)
  const previewHtml = useMemo(
    () => renderHtml(sized, { ghosts: placeholders ? GHOSTS : undefined, editable: true, example }),
    [sized, placeholders, example],
  )
  const text = useMemo(() => renderText(sized), [sized])
  const checks = useMemo(() => runChecks(sized, exportHtml, slotProbes), [sized, exportHtml, slotProbes])
  const toFix = checks.filter((c) => c.level === 'fix').length
  const ghosts = useMemo(() => previewHtml !== renderHtml(sized, { editable: true }), [previewHtml, sized])

  const copy = useCallback(
    async (kind: 'designed' | 'text') => {
      if (!exportHtml) {
        toast.error('Add your details first. Placeholders aren’t copied.')
        setTab('details')
        setStep(1)
        setMobile('edit')
        return
      }
      const ok =
        kind === 'designed'
          ? await copySignature(exportHtml, text)
          : await navigator.clipboard.writeText(text).then(
              () => true,
              () => false,
            )
      setCopied(ok ? kind : null)
      if (ok) trackCopied(TEMPLATES.find((t) => t.id === design.template)?.id ?? 'other')
      setInstall(true)
      if (!ok) toast.error('Your browser blocked copying. Download the .htm file instead.')
    },
    [exportHtml, text, design.template],
  )

  const share = async (design_: Design, message: string) => {
    try {
      await navigator.clipboard.writeText(toLink(design_, location.origin))
      toast.success(message)
    } catch {
      toast.error('Your browser blocked copying. The link is in the address bar.')
    }
  }

  const unsaved = saved !== null && saved.snapshot !== JSON.stringify(design)
  const save = async () => {
    if (!saved) return setSaveOpen(true)
    setSaving(true)
    try {
      await api(`/api/signatures/${saved.id}`, {
        method: 'PUT',
        body: { design },
      })
      setSaved({ ...saved, snapshot: JSON.stringify(design) })
      toast.success('Saved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'That didn’t save. Try again.')
    }
    setSaving(false)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
      if ((e.target as Element).closest?.('[role=dialog]')) return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  const go = (target: Target) => {
    setTab(target)
    setStep(target === 'details' || target === 'images' ? 1 : 0)
    setMobile('edit')
  }
  const blocks = design.layout.flatMap((r) => r.cols.flatMap((c) => c.blocks))
  const pickSimple = (id: string) => {
    const block = blocks.find((b) => b.id === id)
    if (!block) return
    const name = block.type === 'image' ? block.slot : block.type === 'social' ? 'social' : keysOf(block)[0]
    setStep(1)
    setMobile('edit')
    // After the step has drawn.
    setTimeout(() => {
      const field = document.querySelector(`[data-field="${name}"]`)
      field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      field?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true })
    }, 60)
  }
  const switchMode = () => {
    setAdvanced(!advanced)
    store.set(MODE, advanced ? 'simple' : 'advanced')
    setView(advanced ? SIMPLE_VIEW : FIRST_VIEW)
    setMobile('edit')
    if (advanced) setStep(isEmpty(design.details) ? 0 : 1)
  }
  const choose = (mode: 'simple' | 'advanced') => {
    setAdvanced(mode === 'advanced')
    store.set(MODE, mode)
    setView(mode === 'advanced' ? FIRST_VIEW : SIMPLE_VIEW)
    setStep(0)
    setTab('details')
    setMobile('edit')
    setChoosing(false)
    // The button they pressed has gone, so say where they are now.
    setTimeout(() => document.getElementById('builder-title')?.focus({ preventScroll: true }), 0)
  }
  const pick = useCallback((id: string) => {
    setSelected(id)
    setTab('layout')
    setMobile('edit')
    setTimeout(() => document.getElementById(`block-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60)
  }, [])
  const showDark = () => {
    setView((v) => ({
      ...v,
      client: 'all',
      scenario: { ...v.scenario, dark: true },
    }))
    setMobile('preview')
    document.getElementById('stage')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const helperBlock = blocks.find((b): b is Extract<Block, { type: 'image' }> => b.type === 'image' && b.slot === helper)
  const level = TIP_LEVELS.find((t) => t.id === tips)!

  const checksPanel = <ChecksPanel checks={checks} edit={edit} onGo={go} onDark={showDark} />

  if (choosing) return <Start ready={ready} onPick={choose} />

  return (
    <TipsContext value={advanced ? tips : 'helpful'}>
      <div className="flex h-dvh flex-col" data-ready={ready}>
        <h1 id="builder-title" tabIndex={-1} className="sr-only">
          Email signature builder
        </h1>
        <header className="flex h-14 shrink-0 items-center gap-1.5 border-b px-3 md:gap-2 md:px-4">
          <Link href="/" aria-label={`${SITE.name}, home page`} className="mr-1 rounded-md">
            <Mark />
          </Link>
          {saved ? (
            <span className="flex min-w-0 items-center gap-2 text-sm font-medium max-sm:hidden">
              <span className="truncate">{saved.name}</span>
              <span className="text-muted-foreground shrink-0 font-normal">{unsaved ? 'Not saved yet' : 'Saved'}</span>
            </span>
          ) : (
            <span className="text-muted-foreground text-sm max-md:hidden">Draft, kept in this browser</span>
          )}
          <span className="ml-auto" />
          <Button variant="ghost" size="icon" aria-label="Undo" disabled={!canUndo} onClick={undo}>
            <Undo2 />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Redo" disabled={!canRedo} onClick={redo} className="max-sm:hidden">
            <Redo2 />
          </Button>
          {advanced && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label={`Tips: ${level.label}`}>
                  <GraduationCap /> <span className="max-lg:hidden">{level.label}</span> <ChevronDown className="max-lg:hidden" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>How much should we explain?</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={tips}
                  onValueChange={(v) => {
                    setTips(v as TipLevel)
                    store.set(TIPS, v)
                  }}
                >
                  {TIP_LEVELS.map((t) => (
                    <DropdownMenuRadioItem key={t.id} value={t.id} className="items-start">
                      <span>
                        <span className="block font-medium">{t.label}</span>
                        <span className="text-muted-foreground block text-xs leading-snug">{t.blurb}</span>
                      </span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button variant="outline" size="sm" onClick={switchMode} className="max-sm:hidden">
            {advanced ? <Sparkles /> : <SlidersHorizontal />} {advanced ? 'Simple editor' : 'Advanced editor'}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Share and more">
                <Share2 /> <span className="max-lg:hidden">Share</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuItem onSelect={() => share(design, 'Link copied. It includes your details.')}>
                <Link2 />
                <span>
                  <span className="block">Copy link to this signature</span>
                  <span className="text-muted-foreground block text-xs">Includes your details</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => share(forTeam(design), 'Team link copied. Your own details aren’t in it.')}>
                <Users />
                <span>
                  <span className="block">Copy link for your team</span>
                  <span className="text-muted-foreground block text-xs">Same design, with name and contact details left blank</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!exportHtml}
                onSelect={() =>
                  download(
                    new Blob([asFile(exportHtml, design.details.name)], {
                      type: 'text/html',
                    }),
                    `${slug(design.details.name) || 'signature'}.htm`,
                  )
                }
              >
                <FileDown /> Download .htm file
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setSaved(null)
                  setSelected(null)
                  setStep(0)
                  setMobile('edit')
                  setChoosing(true)
                  edit(() => designFrom('side-by-side'))
                  toast.info('Started again. Undo brings the last one back.')
                }}
              >
                <RotateCcw /> Start again
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={switchMode} className="sm:hidden">
                {advanced ? <Sparkles /> : <SlidersHorizontal />} {advanced ? 'Simple editor' : 'Advanced editor'}
              </DropdownMenuItem>
              {accounts && (
                <DropdownMenuItem asChild>
                  <Link href={signedIn ? '/account' : '/sign-in'}>
                    {signedIn ? <FolderOpen /> : <LogIn />} {signedIn ? 'My signatures' : 'Sign in'}
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          {accounts && (
            <Button variant="outline" size="sm" disabled={saving || (saved !== null && !unsaved)} onClick={save}>
              {saved && !unsaved ? <Check /> : <Bookmark />}{' '}
              <span className="max-sm:sr-only">{saving ? 'Saving…' : saved && !unsaved ? 'Saved' : 'Save'}</span>
            </Button>
          )}
          {advanced && (
            <Button size="sm" onClick={() => copy('designed')}>
              <Copy /> Copy<span className="max-sm:hidden"> signature</span>
            </Button>
          )}
        </header>

        <div
          className={cn(
            'grid min-h-0 flex-1',
            advanced
              ? 'md:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)_320px]'
              : 'md:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]',
          )}
        >
          {!advanced && (
            <div className={cn('flex min-h-0 flex-col md:border-r', mobile === 'preview' && 'max-md:hidden')}>
              <SimplePanel
                design={design}
                edit={edit}
                step={step}
                setStep={setStep}
                probes={slotProbes}
                checks={checks}
                ready={exportHtml !== ''}
                onHelp={setHelper}
                onCopy={() => copy('designed')}
                onGo={go}
                onDark={showDark}
              />
            </div>
          )}
          {advanced && (
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as Target)}
              className={cn('min-h-0 gap-0 md:border-r', mobile === 'preview' && 'max-md:hidden')}
            >
              <div className="shrink-0 border-b p-3">
                <TabsList className="w-full" aria-label="Edit">
                  {(
                    [
                      ['details', 'Details', User],
                      ['images', 'Images', ImageIcon],
                      ['look', 'Design', Palette],
                      ['layout', 'Layout', LayoutPanelTop],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <TabsTrigger key={id} value={id} className="px-1.5 text-[0.8125rem]">
                      <Icon className="size-3.5" /> {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4 max-md:pb-28">
                <TabsContent value="details">
                  <DetailsPanel design={design} edit={edit} />
                </TabsContent>
                <TabsContent value="images">
                  <ImagesPanel design={design} edit={edit} probes={slotProbes} onHelp={setHelper} />
                </TabsContent>
                <TabsContent value="look">
                  <LookPanel design={design} edit={edit} />
                </TabsContent>
                <TabsContent value="layout">
                  <LayoutPanel design={design} edit={edit} selected={selected} onSelect={setSelected} />
                </TabsContent>
              </div>
            </Tabs>
          )}

          <main id="stage" className={cn('bg-muted min-h-0 overflow-y-auto p-4 md:p-6 max-md:pb-28', mobile === 'edit' && 'max-md:hidden')}>
            <Stage
              previewHtml={previewHtml}
              exportHtml={exportHtml}
              text={text}
              reading={readingOrder(sized)}
              sender={design.details.name || GHOSTS.name}
              ghosts={ghosts}
              example={example}
              simple={!advanced}
              selected={advanced && tab === 'layout' ? selected : null}
              onPick={advanced ? pick : pickSimple}
              view={view}
              setView={setView}
            />
            {advanced && <div className="bg-background mt-8 rounded-xl border p-4 xl:hidden">{checksPanel}</div>}
          </main>
          {advanced && <aside className="min-h-0 overflow-y-auto border-l p-4 max-xl:hidden">{checksPanel}</aside>}
        </div>

        <div className="bg-background/95 fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t p-3 backdrop-blur md:hidden">
          <Button
            variant="secondary"
            className={advanced || mobile === 'preview' || step === 2 ? 'flex-1' : ''}
            onClick={() => setMobile(mobile === 'edit' ? 'preview' : 'edit')}
          >
            {mobile === 'edit' ? <Eye /> : <PencilLine />}
            {mobile === 'preview' ? 'Back to editing' : advanced ? `Preview (${summary(checks).toLowerCase()})` : 'Preview'}
          </Button>
          {!advanced && mobile === 'edit' && step < 2 && (
            <Button className="flex-1" onClick={() => setStep((step + 1) as Step)}>
              Next <ArrowRight />
            </Button>
          )}
        </div>
      </div>

      <ImageHelper
        slot={helper}
        width={helperBlock?.width ?? (helper ? SLOTS[helper].width : 84)}
        owner={helper === 'photo' ? design.details.name : design.details.company}
        onClose={() => setHelper(null)}
        onUse={(slot, src, cut) => {
          edit((d) => {
            const image = d.details.images[slot]
            const alt = image.alt || (slot === 'photo' ? d.details.name : slot === 'logo' ? d.details.company : '')
            const block = (b: Block): Block => (b.type === 'image' && b.slot === slot && cut ? { ...b, shape: 'square' } : b)
            const next: Design = {
              ...d,
              details: {
                ...d.details,
                images: {
                  ...d.details.images,
                  [slot]: { ...image, src, alt, w: 0, h: 0 },
                },
              },
              layout: d.layout.map((r) => ({
                ...r,
                cols: r.cols.map((c) => ({
                  ...c,
                  blocks: c.blocks.map(block),
                })),
              })),
            }
            return next
          })
          toast.success(usesSlot(design, slot) ? 'Image added' : 'Image saved. Add it to the layout to show it.')
        }}
      />
      <InstallDialog
        open={install}
        onClose={() => setInstall(false)}
        copied={copied}
        toFix={toFix}
        onCopy={copy}
        onDownload={() =>
          download(
            new Blob([asFile(exportHtml, design.details.name)], {
              type: 'text/html',
            }),
            `${slug(design.details.name) || 'signature'}.htm`,
          )
        }
      />
      {accounts && (
        <SaveDialog
          open={saveOpen}
          onClose={() => setSaveOpen(false)}
          design={design}
          signedIn={signedIn}
          ways={ways}
          onSaved={(s, kept) => {
            // A layout saved without details is a separate thing: later saves mustn't add them.
            if (kept)
              setSaved({
                id: s.id,
                name: s.name,
                snapshot: JSON.stringify(design),
              })
            toast.success(kept ? `Saved as ${s.name}` : `Saved the layout as ${s.name}, without your details`)
          }}
        />
      )}
    </TipsContext>
  )
}

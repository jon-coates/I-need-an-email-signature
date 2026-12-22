'use client'

import { cn } from 'cn'
import { ArrowLeft, ArrowRight, Check, Copy, Download, Globe, MessageSquare, Server, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ACCEPT, download, openImage, prepare, slug, type Prepared, type Recipe } from '@/lib/image-tools'
import { assessImageUrl, probeImage, type Probe } from '@/lib/sig/image-url'
import type { ImageSlot } from '@/lib/sig/model'
import { Field } from './field'
import { ImageStatus, SLOTS } from './images-panel'
import { Hint } from './tips'

const STEPS = ['Prepare the file', 'Put it online', 'Add the link']

interface Props {
  slot: ImageSlot | null
  width: number
  /** Used to name the file. */
  owner: string
  onClose: () => void
  onUse: (slot: ImageSlot, src: string, shapeIsCut: boolean) => void
}

export function ImageHelper(props: Props) {
  return (
    <Dialog open={props.slot !== null} onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        {props.slot && <Steps key={props.slot} {...props} slot={props.slot} />}
      </DialogContent>
    </Dialog>
  )
}

function Steps({ slot, width, owner, onUse, onClose }: Props & { slot: ImageSlot }) {
  const [step, setStep] = useState(0)
  const [file, setFile] = useState<{
    img: HTMLImageElement
    bytes: number
  } | null>(null)
  const [recipe, setRecipe] = useState<Recipe>({
    width,
    shape: slot === 'photo' ? 'circle' : 'whole',
    backing: 'none',
    crop: { zoom: 1, x: 0, y: 0 },
  })
  const [out, setOut] = useState<(Prepared & { dark: boolean; url: string }) | null>(null)
  const [problem, setProblem] = useState('')
  const [link, setLink] = useState('')
  const [probe, setProbe] = useState<{ src: string; probe: Probe } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) return
    let live = true
    let url = ''
    const timer = setTimeout(async () => {
      try {
        const result = await prepare(file.img, recipe)
        if (!live) return
        url = URL.createObjectURL(result.blob)
        setOut({ ...result, url })
      } catch {
        if (live) setProblem('That image couldn’t be processed. Try a different file.')
      }
    }, 60)
    return () => {
      live = false
      clearTimeout(timer)
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }, [file, recipe])

  const good = link.trim() !== '' && assessImageUrl(link).ok
  useEffect(() => {
    if (!good) return
    let live = true
    const timer = setTimeout(async () => {
      const result = await probeImage(link.trim())
      if (live) setProbe({ src: link, probe: result })
    }, 400)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [link, good])
  const current = probe?.src === link ? probe.probe : undefined

  const choose = async (f: File | undefined) => {
    if (!f) return
    setProblem('')
    try {
      setFile({ img: await openImage(f), bytes: f.size })
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That file wouldn’t open.')
    }
  }
  const name = `${[slug(owner), slot].filter(Boolean).join('-')}.${out?.type === 'image/jpeg' ? 'jpg' : 'png'}`
  const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
  const small = out && out.w < recipe.width * 1.5
  const set = (patch: Partial<Recipe>) => setRecipe((r) => ({ ...r, ...patch }))
  const message = `Hi, could you please upload the attached image (${name}) to our website and send me its direct link? It’s for my email signature, so the address needs to start with https, open just the image without signing in, and stay the same from now on. Thanks!`

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl">{SLOTS[slot].label}</DialogTitle>
        <DialogDescription>Three steps to an image that shows up for everyone.</DialogDescription>
      </DialogHeader>
      <ol className="flex gap-1 border-b pb-4">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={step === i ? 'step' : undefined}
              className={cn(
                'focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-md p-1.5 text-left text-sm outline-none focus-visible:ring-[3px]',
                step === i ? 'font-semibold' : 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-full text-xs',
                  step === i ? 'bg-canary text-foreground' : 'bg-muted',
                )}
              >
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className="max-sm:sr-only">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="grid gap-5">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose an image file"
            onChange={(e) => choose(e.target.files?.[0])}
          />
          {!file ? (
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                choose(e.dataTransfer.files[0])
              }}
              className="hover:bg-muted focus-visible:ring-ring/50 grid min-h-52 place-items-center rounded-xl border border-dashed p-6 text-center outline-none focus-visible:ring-[3px]"
            >
              <span className="grid justify-items-center gap-2">
                <Upload className="text-muted-foreground size-6" />
                <span className="font-medium">Choose an image, or drop one here</span>
                <span className="text-muted-foreground text-sm">It stays on your computer. Nothing is uploaded.</span>
              </span>
            </button>
          ) : (
            <div className="grid gap-6 sm:grid-cols-[1fr_1.1fr]">
              <div className="grid content-start gap-3">
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border">
                  {['bg-white', 'bg-[#1b1c1f]'].map((bg) => (
                    <div key={bg} className={cn('grid min-h-36 place-items-center p-3', bg)}>
                      {out && <img src={out.url} alt="" style={{ width: Math.min(recipe.width, 130) }} />}
                    </div>
                  ))}
                </div>
                <p className="text-muted-foreground text-center text-xs">In light and dark mode</p>
              </div>
              <div className="grid content-start gap-5">
                <ToggleGroup
                  type="single"
                  variant="outline"
                  className="w-full"
                  value={recipe.shape}
                  onValueChange={(v) => v && set({ shape: v as Recipe['shape'] })}
                  aria-label="Shape"
                >
                  <ToggleGroupItem value="whole" className="flex-1">
                    Whole
                  </ToggleGroupItem>
                  <ToggleGroupItem value="square" className="flex-1">
                    Square
                  </ToggleGroupItem>
                  <ToggleGroupItem value="circle" className="flex-1">
                    Circle
                  </ToggleGroupItem>
                </ToggleGroup>
                {recipe.shape !== 'whole' &&
                  (
                    [
                      ['Zoom', 'zoom', 1, 4],
                      ['Left and right', 'x', -1, 1],
                      ['Up and down', 'y', -1, 1],
                    ] as const
                  ).map(([label, key, min, max]) => (
                    <div key={key} className="grid gap-2.5">
                      <span className="text-sm font-medium">{label}</span>
                      <Slider
                        aria-label={label}
                        min={min}
                        max={max}
                        step={0.02}
                        value={[recipe.crop[key]]}
                        onValueChange={([v]) => set({ crop: { ...recipe.crop, [key]: v } })}
                      />
                    </div>
                  ))}
                <div className="grid gap-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Width in your signature</span>
                    <span className="text-muted-foreground tabular-nums">{recipe.width}px</span>
                  </div>
                  <Slider
                    aria-label="Width in your signature"
                    min={24}
                    max={slot === 'banner' ? 480 : 240}
                    step={2}
                    value={[recipe.width]}
                    onValueChange={([w]) => set({ width: w })}
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between text-sm font-medium">
                  White behind it{' '}
                  <Switch checked={recipe.backing === 'white'} onCheckedChange={(v) => set({ backing: v ? 'white' : 'none' })} />
                </label>
              </div>
            </div>
          )}
          {out?.dark && recipe.backing === 'none' && (
            <p className="bg-consider-soft text-consider rounded-lg p-3 text-sm">
              This is dark with a see-through background, so it will vanish in dark mode. Switch on White behind it, or use a lighter
              version.
            </p>
          )}
          {small && (
            <p className="bg-consider-soft text-consider rounded-lg p-3 text-sm">
              Your file is only {out.w} pixels wide at this crop, so it may look soft. A bigger original would help.
            </p>
          )}
          {problem && (
            <p role="alert" className="text-fix text-sm">
              {problem}
            </p>
          )}
          {file && out && (
            <div className="grid gap-3">
              <p className="text-sm">
                {out.w} × {out.h} {out.type === 'image/png' ? 'PNG' : 'JPG'}, <strong>{kb(out.blob.size)}</strong>
                <span className="text-muted-foreground"> (was {kb(file.bytes)})</span>
              </p>
              {out.w >= recipe.width * 2 && (
                <Hint>The file is twice the size it’s shown at, so it stays sharp on phones and newer laptops.</Hint>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    download(out.blob, name)
                    setStep(1)
                  }}
                >
                  <Download /> Download {name}
                </Button>
                <Button variant="outline" onClick={() => input.current?.click()}>
                  Choose another
                </Button>
              </div>
            </div>
          )}
          <Button variant="link" className="text-muted-foreground justify-self-start px-0" onClick={() => setStep(2)}>
            I already have a link <ArrowRight />
          </Button>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-4">
          <p className="text-sm leading-relaxed">
            Your signature holds a link to the image, and every email you send loads it from there. Put it somewhere you control and don’t
            plan to tidy up.
          </p>
          <Accordion type="single" collapsible defaultValue="site" className="rounded-xl border px-4">
            <AccordionItem value="site">
              <AccordionTrigger>
                <span className="flex items-center gap-2.5">
                  <Globe className="size-4" /> Your own website{' '}
                  <span className="bg-good-soft text-good rounded-full px-2 py-0.5 text-xs">Best choice</span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="grid gap-2">
                <p>
                  <strong>WordPress:</strong> Media, Add, then open the image and choose Copy URL.
                </p>
                <p>
                  <strong>Shopify:</strong> Content, Files, upload it, then click the link icon.
                </p>
                <p>
                  <strong>Squarespace, Wix or Webflow:</strong> upload it to your files or assets, then copy the file’s link.
                </p>
                <Hint>If you replace the file later, give the new one a new name. Mail apps keep old copies.</Hint>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="ask">
              <AccordionTrigger>
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="size-4" /> Ask whoever looks after your website
                </span>
              </AccordionTrigger>
              <AccordionContent className="grid gap-3">
                <p className="bg-muted rounded-lg p-3">{message}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="justify-self-start"
                  onClick={() =>
                    navigator.clipboard.writeText(message).then(
                      () => toast.success('Message copied'),
                      () => toast.error('Your browser blocked copying.'),
                    )
                  }
                >
                  <Copy /> Copy this message
                </Button>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="storage">
              <AccordionTrigger>
                <span className="flex items-center gap-2.5">
                  <Server className="size-4" /> Cloud storage, for technical folk
                </span>
              </AccordionTrigger>
              <AccordionContent className="grid gap-2">
                <p>
                  A public bucket on Cloudflare R2, Amazon S3 or similar works well, ideally on your own domain so you can move it later. So
                  does a GitHub Pages site.
                </p>
                <p>Set a long cache time, and serve the right content type (image/png or image/jpeg).</p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <div className="bg-fix-soft rounded-xl p-4 text-sm leading-relaxed">
            <strong>Don’t use</strong> Google Drive, Dropbox, OneDrive, Slack or a picture copied from LinkedIn. Those links open a page,
            need a sign-in or expire. They tend to work for you and nobody else.
          </div>
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(0)}>
              <ArrowLeft /> Back
            </Button>
            <Button onClick={() => setStep(2)}>
              I have the link <ArrowRight />
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-5">
          <Field
            label="Image link"
            value={link}
            onChange={setLink}
            inputMode="url"
            maxLength={1000}
            placeholder="https://example.com/image.png"
            hint="Test it by opening it in a private window. You should see only the image."
          />
          <ImageStatus src={link} probe={current} />
          {good && current?.state === 'loaded' && (
            <div className="bg-muted grid place-items-center rounded-xl p-6">
              <img
                src={link}
                alt="The image at your link"
                style={{
                  maxWidth: Math.min(recipe.width, 420),
                  maxHeight: 200,
                }}
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(1)}>
              <ArrowLeft /> Back
            </Button>
            <Button
              disabled={!good || current?.state !== 'loaded'}
              onClick={() => {
                onUse(slot, link.trim(), file !== null && recipe.shape !== 'whole')
                onClose()
              }}
            >
              <Check /> Use this image
            </Button>
          </div>
        </div>
      )}
    </>
  )
}

import {
  DETAIL_KEYS,
  IMAGE_SLOTS,
  newId,
  type Block,
  type Column,
  type Design,
  type DetailKey,
  type ImageSlot,
  type Layout,
  type Row,
} from './model'

/** Layout edits. Each takes a layout and returns a new one. */

export type Drag = { kind: 'row' | 'block'; id: string } | { kind: 'new'; block: Block }
export type Drop =
  { kind: 'before-block' | 'after-block'; id: string } | { kind: 'into-col'; id: string } | { kind: 'before-row' | 'after-row'; id: string }

const column = (blocks: Block[] = []): Column => ({
  id: newId(),
  blocks,
  align: 'left',
  valign: 'top',
  rule: false,
})
export const row = (blocks: Block[] = []): Row => ({
  id: newId(),
  gap: 16,
  cols: [column(blocks)],
})

export function findBlock(layout: Layout, id: string) {
  for (const [ri, r] of layout.entries())
    for (const [ci, c] of r.cols.entries()) {
      const bi = c.blocks.findIndex((b) => b.id === id)
      if (bi >= 0) return { ri, ci, bi, block: c.blocks[bi] }
    }
  return null
}

const mapCols = (layout: Layout, fn: (col: Column) => Column): Layout => layout.map((r) => ({ ...r, cols: r.cols.map(fn) }))

export const updateBlock = (layout: Layout, id: string, patch: Partial<Block>): Layout =>
  mapCols(layout, (c) => ({
    ...c,
    blocks: c.blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)),
  }))

export const removeBlock = (layout: Layout, id: string): Layout =>
  mapCols(layout, (c) => ({
    ...c,
    blocks: c.blocks.filter((b) => b.id !== id),
  }))

export const updateColumn = (layout: Layout, id: string, patch: Partial<Column>): Layout =>
  mapCols(layout, (c) => (c.id === id ? { ...c, ...patch } : c))

export const updateRow = (layout: Layout, id: string, patch: Partial<Row>): Layout =>
  layout.map((r) => (r.id === id ? { ...r, ...patch } : r))

export const removeRow = (layout: Layout, id: string): Layout => layout.filter((r) => r.id !== id)

export function addColumn(layout: Layout, rowId: string): Layout {
  return layout.map((r) => (r.id === rowId && r.cols.length < 4 ? { ...r, cols: [...r.cols, column()] } : r))
}

/** Removes a column, moving its blocks to its neighbour so nothing is lost. */
export function removeColumn(layout: Layout, colId: string): Layout {
  return layout.map((r) => {
    const i = r.cols.findIndex((c) => c.id === colId)
    if (i < 0 || r.cols.length === 1) return r
    const to = i ? i - 1 : 1
    return {
      ...r,
      cols: r.cols
        .map((c, n) =>
          n === to
            ? {
                ...c,
                blocks: i < to ? [...r.cols[i].blocks, ...c.blocks] : [...c.blocks, ...r.cols[i].blocks],
              }
            : c,
        )
        .filter((_, n) => n !== i),
    }
  })
}

export function moveRow(layout: Layout, id: string, by: -1 | 1): Layout {
  const from = layout.findIndex((r) => r.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= layout.length) return layout
  const next = [...layout]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

/**
 * Moves a block one step up or down. Past the end of its column it carries on
 * into the next one, so every position can be reached without dragging.
 */
export function moveBlock(layout: Layout, id: string, by: -1 | 1): Layout {
  const at = findBlock(layout, id)
  if (!at) return layout
  const flat = layout.flatMap((r) => r.cols)
  const ci = flat.findIndex((c) => c.id === layout[at.ri].cols[at.ci].id)
  const col = flat[ci]
  const to = at.bi + by
  if (to >= 0 && to < col.blocks.length) {
    const blocks = [...col.blocks]
    ;[blocks[at.bi], blocks[to]] = [blocks[to], blocks[at.bi]]
    return updateColumn(layout, col.id, { blocks })
  }
  const target = flat[ci + by]
  if (!target) return layout
  return updateColumn(removeBlock(layout, id), target.id, {
    blocks: by > 0 ? [at.block, ...target.blocks] : [...target.blocks, at.block],
  })
}

export function applyDrop(layout: Layout, drag: Drag, drop: Drop): Layout {
  if (drag.kind === 'row') {
    const moved = layout.find((r) => r.id === drag.id)
    if (!moved || (drop.kind !== 'before-row' && drop.kind !== 'after-row') || drop.id === drag.id) return layout
    const rest = layout.filter((r) => r.id !== drag.id)
    const i = rest.findIndex((r) => r.id === drop.id) + (drop.kind === 'after-row' ? 1 : 0)
    return [...rest.slice(0, i), moved, ...rest.slice(i)]
  }
  const block = drag.kind === 'new' ? drag.block : findBlock(layout, drag.id)?.block
  if (!block || drop.id === block.id) return layout
  const rest = drag.kind === 'new' ? layout : removeBlock(layout, block.id)
  if (drop.kind === 'before-row' || drop.kind === 'after-row') {
    const i = rest.findIndex((r) => r.id === drop.id) + (drop.kind === 'after-row' ? 1 : 0)
    return [...rest.slice(0, i), row([block]), ...rest.slice(i)]
  }
  if (drop.kind === 'into-col') return mapCols(rest, (c) => (c.id === drop.id ? { ...c, blocks: [...c.blocks, block] } : c))
  return mapCols(rest, (c) => {
    const i = c.blocks.findIndex((b) => b.id === drop.id)
    if (i < 0) return c
    const at = i + (drop.kind === 'after-block' ? 1 : 0)
    return {
      ...c,
      blocks: [...c.blocks.slice(0, at), block, ...c.blocks.slice(at)],
    }
  })
}

/** Adds after the selected block, or in a new row at the end. */
export function insertBlock(layout: Layout, block: Block, afterId: string | null): Layout {
  return afterId && findBlock(layout, afterId)
    ? applyDrop(layout, { kind: 'new', block }, { kind: 'after-block', id: afterId })
    : [...layout, row([block])]
}

export const usesSlot = (design: Design, slot: 'photo' | 'logo' | 'banner') =>
  design.layout.some((r) => r.cols.some((c) => c.blocks.some((b) => b.type === 'image' && b.slot === slot)))

export const isExtra = (b: Block) => 'extra' in b && b.extra === true

/** Which details a block shows, in order. */
export function keysOf(b: Block): DetailKey[] {
  if (b.type === 'contact') return b.items
  if (b.type === 'button') return b.link ? [] : ['booking']
  if (b.type !== 'text') return []
  return [...b.text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] as DetailKey).filter((k) => DETAIL_KEYS.includes(k))
}

/** What a layout needs from the person, so the simple editor asks for nothing else. */
export function needs(design: Design) {
  const all = design.layout.flatMap((r) => r.cols.flatMap((c) => c.blocks))
  const main = all.filter((b) => !isExtra(b))
  const extras = all.filter(isExtra)
  return {
    keys: new Set(main.flatMap(keysOf)),
    socials: main.some((b) => b.type === 'social'),
    slots: IMAGE_SLOTS.filter((s) => main.some((b) => b.type === 'image' && b.slot === s)),
    /** Optional parts, which the template can show but doesn’t ask for. */
    extras: {
      social: extras.some((b) => b.type === 'social'),
      booking: extras.some((b) => b.type === 'button'),
      banner: extras.some((b) => b.type === 'image' && b.slot === 'banner'),
    },
  }
}

/** Takes an image out, and the empty column it leaves behind. */
export function removeSlot(layout: Layout, slot: ImageSlot): Layout {
  const isSlot = (b: Block) => b.type === 'image' && b.slot === slot
  return layout
    .map((r) => {
      const cols = r.cols
        .filter((c) => c.blocks.length === 0 || !c.blocks.every(isSlot))
        .map((c) => ({ ...c, blocks: c.blocks.filter((b) => !isSlot(b)) }))
      // A dividing line needs something on its other side.
      return { ...r, cols: cols.map((c, i) => (i === 0 && c.rule ? { ...c, rule: false } : c)) }
    })
    .filter((r) => r.cols.length > 0)
}

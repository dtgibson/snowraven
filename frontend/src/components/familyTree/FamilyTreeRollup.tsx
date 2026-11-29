// The Family Tree table, the rollup (family-rollups-and-tree design-spec
// section 11; FR-36 to FR-45, FR-84, FR-86).
//
// It reads every count from the model (QA-33): no arithmetic over counts here
// beyond formatting, which the copy module does. Order headings over family
// disclosure rows; the whole family row is one `Button` with `aria-expanded`,
// and a closed family's contents are NOT in the accessibility tree or the tab
// order (FR-43), so toggling never unmounts the control that has focus
// (QA-41). Every species renders through `<BirdName>` in every Names state
// (FR-81). The list is an inline-size container that stacks its rows under
// 50em, and it has no scroller of its own on any tier (FR-86): it flows with
// the page.
//
// No DOM id or IDREF is minted from file content (FR-45): a row carries its
// family's ASSET index in a data attribute, which the tab's Find reads.
//
// THE ROW PLAN (family-tree-unseen-branches schema 6.3, 6.4). An open family's
// species rows render from ITS ENTRY in the tab's row plan, never from the
// current model: the entry's snapshot for its first `shown` rows and, while it
// is refreshed in place, the older snapshots' rows after them. The block is
// memoized on the entry's identity, so a block the plan has not reached keeps
// its mounted rows untouched whatever changed, and inside it each genus's rows
// render through memoized runs of at most EXPAND_CHUNK_SPECIES rows, each a
// fragment that adds no element, so a step's React work is the run it adds
// plus one comparison for each earlier run, and a fully mounted block's markup
// is the one 1.0.77 emits. Family rows and order headings are not species
// rows: they render in the control's own commit from the current model, so
// every figure on screen is current. A block that is not complete carries
// `aria-busy` and shows the rows it has and nothing in place of the rest; a
// block whose family closed takes `hidden` at once, so its contents leave the
// tab order and the accessibility tree in that commit, and its rows leave in
// steps.
//
// SHOW THE REST OF THE TREE (family-tree-unseen-branches design-spec 5; FR-22
// to FR-26). An off-list species row renders through `<BirdName>` with
// `hasEntry` false and no open-species handler, its code from the bundled
// asset by its sequence, no media cell, and the visible words "Not on this
// list"; an empty family row, order heading and genus line say it with their
// zeros, the phrase in their accessible names. The state is read from
// `leaf.off` and `isEmptyBranch` only. A genus line words its one figure by the
// snapshot its block renders from, so a block still catching up words itself
// by what it shows.

import { Fragment, memo, useMemo, useState, type CSSProperties } from 'react'
import { Camera, ChevronRight, ExternalLink, Mic, Video } from 'lucide-react'
import { Button } from '../ui/Button'
import { BirdName } from '../BirdName'
import { MediaPresenceCell } from '../MediaPresenceCell'
import { OutboundLink } from '../OutboundLink'
import { bowFamilyHref } from '../../lib/familyTreeLinks'
import type { FamilyIndex } from '../../lib/familyTreeAsset'
import type { FamilyModel, FamilyNode, GenusNode, OrderNode, SortKey, SpeciesLeaf } from '../../lib/familyTreeModel'
import { EXPAND_CHUNK_SPECIES, isEmptyBranch, sortFamilies } from '../../lib/familyTreeModel'
import {
  NOT_PLACED_KEY, codeIn, familyRows, isComplete, shownRows,
  type FamilyRows, type RowEntry, type RowPlan, type RowSnapshot,
} from '../../lib/familyTreeRows'
import { familyNames, genusNames, nameOf, namingWords, orderNames, type NamesState } from '../../lib/familyTreeNames'
import {
  BOW_LINK_TEXT, COLUMN_FAMILY, COLUMN_SEEN, DOT_SEPARATOR, barWidth, bowLinkLabel, KIND_COPY, KIND_KEYS, NOT_PLACED_HEADING, NOT_PLACED_ROW, familyRowLabel,
  NOT_ON_LIST_LABEL, OFF_LIST_SUFFIX, genusOnList, genusSpecies, itemsLabel, notPlacedReason, notPlacedRowLabel, notPlacedSub, orderFigures, seenOfWorld, share,
} from '../../lib/familyTreeCopy'

const KIND_GLYPHS = { photo: Camera, audio: Mic, video: Video } as const

export interface FamilyTreeRollupProps {
  /** The current model: family rows, order headings and their figures. */
  model: FamilyModel
  index: FamilyIndex
  /** The current Names state, for family rows and order headings. */
  names: NamesState
  /** The sort the table draws (the plan's grouping while it regroups). */
  sort: SortKey
  /** Open family indices, and NOT_PLACED_KEY for the Not placed group. */
  open: ReadonlySet<number>
  /** Keys a press just opened: their contents enter with the 180ms fade. */
  fresh: ReadonlySet<number>
  /** The row plan: what each block's species rows render from. */
  plan: RowPlan
  /** The current snapshot, for whether a block is complete. */
  snap: RowSnapshot
  /** A block a Find reveal is landing in, drawn in full for the reveal. */
  revealKey: number | null
  /** The table is not the view shown: it stays mounted, hidden, while its rows
   *  leave in steps (schema 6.4). */
  hidden?: boolean
  onToggle: (key: number) => void
  onOpenSpecies?: (commonName: string) => void
}

function barStyle(seen: number, world: number): CSSProperties {
  return { '--w': barWidth(seen, world) } as CSSProperties
}

function Bar({ seen, world }: { seen: number; world: number }) {
  return (
    <span className={seen > 0 ? 'sr-ft-bar' : 'sr-ft-bar is-zero'} aria-hidden="true">
      <i style={barStyle(seen, world)} />
    </span>
  )
}

function presence(kinds: number | null) {
  const k = kinds ?? 0
  return { photo: (k & 1) !== 0, audio: (k & 2) !== 0, video: (k & 4) !== 0 }
}

// Memoized, so a commit that adds rows to a family renders only the new rows
// (schema 9.2 as amended, D-43; the work-count row in FamilyTreeRollup.test.tsx).
// It takes its resolved code, so its memo never turns on a function's identity.
const SpeciesRow = memo(function SpeciesRow({ leaf, spKey, names, taxonCode, onOpenSpecies, mediaShown }: {
  leaf: SpeciesLeaf; spKey: string; names: NamesState; taxonCode: string | undefined
  onOpenSpecies?: (n: string) => void; mediaShown: boolean
}) {
  // `spKey` is Find's handle on the row (design-spec 8's reveal): the asset
  // sequence, or the place in the unplaced list, never the name.
  if (leaf.off === true) {
    // Off the list (FR-25): plain text, never a Species Detail link, its two
    // marks from the asset's code, no media cell, the state in words.
    return (
      <div className="sr-ft-sp is-off" data-ft-sp={spKey}>
        <BirdName
          commonName={leaf.name}
          scientificName={leaf.sci}
          taxonCode={taxonCode}
          hasEntry={false}
          showSci={names === 'both'}
          lead={names === 'scientific' ? 'scientific' : undefined}
          size="md"
        />
        <span className="sr-ft-offword">{NOT_ON_LIST_LABEL}</span>
      </div>
    )
  }
  return (
    <div className="sr-ft-sp" data-ft-sp={spKey}>
      <BirdName
        commonName={leaf.name}
        scientificName={leaf.sci}
        taxonCode={taxonCode}
        hasEntry
        onOpenSpecies={onOpenSpecies}
        showSci={names === 'both'}
        lead={names === 'scientific' ? 'scientific' : undefined}
        size="md"
      />
      {mediaShown && <MediaPresenceCell media={presence(leaf.kinds)} />}
    </div>
  )
})

/** A run of at most EXPAND_CHUNK_SPECIES rows of one snapshot, `[start, end)`
 *  of the key's rows: a fragment, so it adds no element. */
const RowRun = memo(function RowRun({ rows, start, end, unplaced, names, codes, assetCodes, mediaShown, onOpenSpecies }: {
  rows: FamilyRows; start: number; end: number; unplaced: boolean; names: NamesState
  codes: Readonly<Record<string, string>>
  /** The bundled asset's codes by sequence, for off-list rows (FR-36). */
  assetCodes: readonly string[]
  mediaShown: boolean; onOpenSpecies?: (n: string) => void
}) {
  const out = []
  for (let i = start; i < end; i++) {
    const leaf = rows.leaves[i]
    // Keyed on the row's position, so a row keeps its element across steps.
    out.push(
      <SpeciesRow
        key={rows.pos[i]}
        leaf={leaf}
        spKey={unplaced ? `u${i}` : `s${leaf.seq}`}
        names={names}
        taxonCode={leaf.off === true ? assetCodes[leaf.seq] : codeIn(codes, leaf.name)}
        onOpenSpecies={onOpenSpecies}
        mediaShown={mediaShown}
      />,
    )
  }
  return <>{out}</>
})

/** A number per snapshot, stable for the session, for the runs' keys. */
const snapIds = new WeakMap<RowSnapshot, number>()
let nextSnapId = 0
function snapId(s: RowSnapshot): number {
  let id = snapIds.get(s)
  if (id === undefined) { id = nextSnapId++; snapIds.set(s, id) }
  return id
}

/** The runs of one snapshot's rows `[lo, hi)`, each cut at a multiple of
 *  EXPAND_CHUNK_SPECIES of the key's rows, so earlier runs keep their props
 *  as a block grows and a step re-renders one run at its growing end. */
function runs(snap: RowSnapshot, rows: FamilyRows, lo: number, hi: number, unplaced: boolean, assetCodes: readonly string[], onOpenSpecies: ((n: string) => void) | undefined) {
  const out = []
  const id = snapId(snap)
  for (let j = Math.floor(lo / EXPAND_CHUNK_SPECIES); j * EXPAND_CHUNK_SPECIES < hi; j++) {
    const start = Math.max(lo, j * EXPAND_CHUNK_SPECIES)
    const end = Math.min(hi, (j + 1) * EXPAND_CHUNK_SPECIES)
    if (start >= end) continue
    out.push(
      <RowRun
        key={`${id}:${j}`}
        rows={rows}
        start={start}
        end={end}
        unplaced={unplaced}
        names={snap.names}
        codes={snap.codes}
        assetCodes={assetCodes}
        mediaShown={snap.model.mediaShown}
        onOpenSpecies={onOpenSpecies}
      />,
    )
  }
  return out
}

/** A block's segments: the newest snapshot's prefix, then any older rows. */
function segmentsOf(entry: RowEntry): { snap: RowSnapshot; a: number; b: number }[] {
  const segs = [{ snap: entry.snap, a: 0, b: entry.shown }]
  for (const s of entry.behind) segs.push({ snap: s.snap, a: s.from, b: s.to })
  return segs
}

/** The element an open block draws itself as: the entrance once, the reveal,
 *  the busy and closed states, and what the size estimate reads: the row count
 *  and how many lines a row's name takes in the Names state its newest rows
 *  draw (two in Both, one otherwise; family-tree-unseen-branches D-74). One key
 *  set in every state, varying values only (testing.md v1.0.38). */
function blockProps(isNew: boolean, busy: boolean, closed: boolean, reveal: boolean, rows: number, names: NamesState) {
  return {
    className: `sr-ft-open${isNew ? ' is-new' : ''}${reveal ? ' is-reveal' : ''}`,
    style: { '--sr-ft-rows': rows, '--sr-ft-lines': names === 'both' ? 2 : 1 } as CSSProperties,
    'aria-busy': busy || undefined,
    hidden: closed || undefined,
  }
}

interface FamilyOpenProps {
  entry: RowEntry; familyKey: number; index: FamilyIndex; onOpenSpecies?: (n: string) => void
  isNew: boolean; busy: boolean; closed: boolean; reveal: boolean
}

/** The open block's memo leaves `isNew` out: the entrance is latched at mount,
 *  so a later change of the entrance set re-renders nothing (D-43). */
function sameOpenBlock(a: FamilyOpenProps, b: FamilyOpenProps): boolean {
  return a.entry === b.entry && a.familyKey === b.familyKey && a.index === b.index && a.onOpenSpecies === b.onOpenSpecies
    && a.busy === b.busy && a.closed === b.closed && a.reveal === b.reveal
}

// FamilyOpen and FamilyRow are memoized so a step re-renders only the blocks
// whose entry it changed, never every family opened before (D-41, D-43).
const FamilyOpen = memo(function FamilyOpen({ entry, familyKey, index, onOpenSpecies, isNew, busy, closed, reveal }: FamilyOpenProps) {
  // A single press plays the entrance; rows a later step mounts arrive without it.
  const [entering] = useState(isNew)
  // The block's contents depend on its entry alone, so a change of its busy,
  // closed or reveal state re-renders the block's own element and hands React
  // the same children, which it does not walk again (measured in WebKit: 250
  // open blocks turning busy at once, D-68).
  const contents = useMemo(() => {
    const href = bowFamilyHref(index.families[familyKey].code)
    // Each genus once, in sequence, holding the parts of every segment in it.
    const genera: { genus: number; snap: RowSnapshot; node: GenusNode; parts: ReturnType<typeof runs> }[] = []
    for (const { snap, a, b } of segmentsOf(entry)) {
      const rows = familyRows(snap.model, familyKey)
      const fam = rows.family
      if (fam === null || a >= b) continue
      for (let gi = 0; gi < fam.genera.length; gi++) {
        const lo = Math.max(a, rows.genusStart[gi])
        const hi = Math.min(b, rows.genusStart[gi + 1])
        if (lo >= hi) continue
        const g = fam.genera[gi]
        const parts = runs(snap, rows, lo, hi, false, index.codes, onOpenSpecies)
        const last = genera[genera.length - 1]
        if (last !== undefined && last.genus === g.genus) last.parts.push(...parts)
        else genera.push({ genus: g.genus, snap, node: g, parts })
      }
    }
    return (
      <>
        {/* The family's Birds of the World link, the tree readout's own (same
            builder, flag, guard, text and name; D-55(a), NFR-07). It mounts
            with the block's frame, outside the species rows a step counts. */}
        {href !== null ? (
          <p className="sr-ft-open-links">
            <OutboundLink href={href} className="sr-ft-out sr-touch-target" aria-label={bowLinkLabel(index.families[familyKey].name)}>
              {BOW_LINK_TEXT}<ExternalLink size={12} strokeWidth={2.2} aria-hidden="true" />
            </OutboundLink>
          </p>
        ) : null}
        {genera.map(({ genus, snap, node, parts }) => {
          const n = genusNames(index, genus)
          const nm = nameOf('genus', n.common, n.scientific, snap.names)
          // One figure, its on-list species; its words follow the option
          // (D-46): "{n} species" off, "{n} on this list" on, the phrase for
          // a genus with nothing on the list.
          const empty = isEmptyBranch(node)
          return (
            <div key={genus} className="sr-ft-genus-block">
              <p className={empty ? 'sr-ft-genus is-off' : 'sr-ft-genus'}>
                <b className={nm.leadItalic ? 'is-sci' : undefined}>{nm.lead}</b>
                {nm.alt !== null && <span className={nm.altItalic ? 'alt is-sci' : 'alt'}>{nm.alt}</span>}
                <span>{snap.model.offList === true ? genusOnList(node.seen) : genusSpecies(node.seen)}</span>
              </p>
              {parts}
            </div>
          )
        })}
      </>
    )
  }, [entry, familyKey, index, onOpenSpecies])
  return <div {...blockProps(entering, busy, closed, reveal, shownRows(entry), entry.snap.names)}>{contents}</div>
}, sameOpenBlock)

interface UnplacedOpenProps {
  entry: RowEntry; onOpenSpecies?: (n: string) => void; isNew: boolean; busy: boolean; closed: boolean; reveal: boolean
  /** The current model's Not placed count, for the reason's agreement. */
  count: number
}

/** The Not placed group's block, from its entry, as a family's is. */
const UnplacedOpen = memo(function UnplacedOpen({ entry, onOpenSpecies, isNew, busy, closed, reveal, count }: UnplacedOpenProps) {
  const [entering] = useState(isNew)
  const rows = useMemo(() => segmentsOf(entry).map(({ snap, a, b }) => (a < b
    ? <Fragment key={snapId(snap)}>{runs(snap, familyRows(snap.model, NOT_PLACED_KEY), a, b, true, [], onOpenSpecies)}</Fragment>
    : null)), [entry, onOpenSpecies])
  return (
    <div {...blockProps(entering, busy, closed, reveal, shownRows(entry), entry.snap.names)}>
      <p className="sr-ft-reason">{notPlacedReason(count)}</p>
      {rows}
    </div>
  )
}, (a, b) => a.entry === b.entry && a.onOpenSpecies === b.onOpenSpecies && a.busy === b.busy && a.closed === b.closed
  && a.reveal === b.reveal && a.count === b.count)

const FamilyRow = memo(function FamilyRow({ order, family, index, names, flat, isOpen, onToggle, mediaShown }: {
  order: OrderNode; family: FamilyNode; index: FamilyIndex; names: NamesState; flat: boolean
  isOpen: boolean; onToggle: (k: number) => void; mediaShown: boolean
}) {
  const fn = familyNames(index, family.family)
  const nm = nameOf('family', fn.common, fn.scientific, names)
  const on = orderNames(index, order.order)
  const orderLead = nameOf('order', on.common, on.scientific, names).lead
  const second = [nm.alt, flat ? orderLead : null].filter((x): x is string => x !== null)
  const sw = seenOfWorld(family.seen, family.world)
  // An empty family (FR-22): its zero of its world count, set back, the phrase in its name.
  const empty = isEmptyBranch(family)
  return (
    <Button
      type="button"
      className={empty ? 'sr-ft-frow is-off' : 'sr-ft-frow'}
      aria-expanded={isOpen}
      aria-label={familyRowLabel([namingWords(nm), ...(flat ? [orderLead] : [])].join(', '), family.seen, family.world, mediaShown ? family.withKind : null, mediaShown ? family.items : null, empty)}
      data-ft-family={family.family}
      onClick={() => onToggle(family.family)}
    >
      <ChevronRight size={14} strokeWidth={2.2} className="sr-ft-rowchev" aria-hidden="true" />
      <span className="sr-ft-fname">
        <span className="n">{nm.lead}</span>
        {second.length > 0 && <span className="s">{second.join(DOT_SEPARATOR)}</span>}
      </span>
      <span className="sr-ft-seen">
        <span className="sr-ft-seen-figs">
          <span><b>{sw.seen}</b>{sw.rest}</span>
          <span className="pct">{share(family.seen, family.world)}</span>
        </span>
        <Bar seen={family.seen} world={family.world} />
      </span>
      {mediaShown && family.withKind !== null && family.items !== null && KIND_KEYS.map((k, i) => (
        <span key={k} className={family.withKind![i] === 0 ? 'sr-ft-mc is-zero' : 'sr-ft-mc'}>
          <b>{family.withKind![i]}</b>
          {family.items![i] > 0 && <span>{itemsLabel(k, family.items![i])}</span>}
        </span>
      ))}
      {mediaShown && family.withKind !== null && (
        <span className="sr-ft-mline">
          {KIND_KEYS.map((k, i) => {
            const Glyph = KIND_GLYPHS[k]
            return (
              <span key={k}>
                <Glyph size={12} strokeWidth={2.2} aria-hidden="true" />
                <b>{family.withKind![i]}</b>
              </span>
            )
          })}
        </span>
      )}
    </Button>
  )
})

export const FamilyTreeRollup = memo(function FamilyTreeRollup({
  model, index, names, sort, open, fresh, plan, snap, revealKey, hidden = false, onToggle, onOpenSpecies,
}: FamilyTreeRollupProps) {
  const mediaShown = model.mediaShown
  const block = (key: number, inModel: boolean) => {
    const entry = plan.get(key)
    if (entry === undefined) return null
    const closed = !inModel || !open.has(key)
    const busy = !closed && !isComplete(entry, snap, key)
    return <FamilyOpen entry={entry} familyKey={key} index={index} onOpenSpecies={onOpenSpecies} isNew={fresh.has(key)} busy={busy} closed={closed} reveal={revealKey === key} />
  }
  const placed = new Set<number>()
  const family = (order: OrderNode, f: FamilyNode, flat: boolean) => {
    placed.add(f.family)
    return (
      <div key={f.family} className="sr-ft-fblock">
        <FamilyRow order={order} family={f} index={index} names={names} flat={flat} isOpen={open.has(f.family)} onToggle={onToggle} mediaShown={mediaShown} />
        {block(f.family, true)}
      </div>
    )
  }
  const body = sort === 'taxonomic'
    ? model.orders.map(order => {
      const on = orderNames(index, order.order)
      const nm = nameOf('order', on.common, on.scientific, names)
      const figs = orderFigures(order.seen, order.world, order.familiesSeen, order.familiesWorld)
      return (
        <section key={order.order} className="sr-ft-order" data-ft-order={order.order}>
          <div className={isEmptyBranch(order) ? 'sr-ft-oband is-off' : 'sr-ft-oband'}>
            <h3>
              {nm.lead}
              {nm.alt !== null && <span className="alt"> {nm.alt}</span>}
              {isEmptyBranch(order) ? <span className="sr-only">{OFF_LIST_SUFFIX}</span> : null}
            </h3>
            <p><b>{figs.seen}</b>{figs.rest1}<b>{figs.families}</b>{figs.rest2}</p>
          </div>
          {order.families.map(f => family(order, f, false))}
        </section>
      )
    })
    : sortFamilies(model, index, sort).map(({ order, family: f }) => family(order, f, true))
  const unplacedOpen = open.has(NOT_PLACED_KEY)
  const unplacedEntry = plan.get(NOT_PLACED_KEY)
  // Blocks whose family has left the model (a filter, or the option turned
  // off) are closed: hidden at once, their rows leaving in steps.
  const orphans = [...plan.keys()].filter(k => k !== NOT_PLACED_KEY && !placed.has(k))
  const unplacedOrphan = unplacedEntry !== undefined && model.unplaced.length === 0
  return (
    <div className="sr-ft-list" hidden={hidden || undefined}>
      <div className="sr-ft-cols" aria-hidden="true">
        <span className="c-name">{COLUMN_FAMILY}</span>
        <span>{COLUMN_SEEN}</span>
        {mediaShown && KIND_KEYS.map(k => {
          const Glyph = KIND_GLYPHS[k]
          return <span key={k} className="c-m"><Glyph size={12} strokeWidth={2.2} />{KIND_COPY[k].column}</span>
        })}
      </div>
      {body}
      {model.unplaced.length > 0 && (
        <section className="sr-ft-order sr-ft-unplaced">
          <div className="sr-ft-oband">
            <h3>{NOT_PLACED_HEADING}</h3>
            <p><b>{model.unplaced.length}</b> species</p>
          </div>
          <div className="sr-ft-fblock">
            <Button
              type="button"
              className="sr-ft-frow sr-ft-frow--unplaced"
              aria-expanded={unplacedOpen}
              aria-label={notPlacedRowLabel(model.unplaced.length)}
              data-ft-family={NOT_PLACED_KEY}
              onClick={() => onToggle(NOT_PLACED_KEY)}
            >
              <ChevronRight size={14} strokeWidth={2.2} className="sr-ft-rowchev" aria-hidden="true" />
              <span className="sr-ft-fname">
                <span className="n">{NOT_PLACED_ROW}</span>
                <span className="s">{notPlacedSub(model.unplaced.length)}</span>
              </span>
            </Button>
            {unplacedEntry !== undefined && (
              <UnplacedOpen
                entry={unplacedEntry}
                onOpenSpecies={onOpenSpecies}
                isNew={fresh.has(NOT_PLACED_KEY)}
                busy={unplacedOpen && !isComplete(unplacedEntry, snap, NOT_PLACED_KEY)}
                closed={!unplacedOpen}
                reveal={revealKey === NOT_PLACED_KEY}
                count={model.unplaced.length}
              />
            )}
          </div>
        </section>
      )}
      {orphans.length > 0 || unplacedOrphan ? (
        <div hidden>
          {orphans.map(k => <div key={k}>{block(k, false)}</div>)}
          {unplacedOrphan ? <UnplacedOpen entry={unplacedEntry} onOpenSpecies={onOpenSpecies} isNew={false} busy={false} closed reveal={false} count={0} /> : null}
        </div>
      ) : null}
    </div>
  )
})

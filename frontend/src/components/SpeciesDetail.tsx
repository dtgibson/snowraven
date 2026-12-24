import { Button } from './ui/Button'
import { Link } from './ui/Link'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Loader2, ChevronDown, Search, ExternalLink, Image, Mic, Video, Eye,
  MessageSquare, Dna, MapPin, Play, SlidersHorizontal, Share2,
  Tag
} from 'lucide-react'
import { SetupRequired } from './SetupRequired'
import { TabLoadErrorAlert } from './ui/TabLoadErrorAlert'
import { EBIRD_BACKUP_STEPS, EBIRD_BACKUP_LOAD_ERROR } from './setupCopy'
import { ToggleSwitch } from './ui/ToggleSwitch'
import { DateRangeFields } from './ui/DateRangeFields'
import { loadEbirdObservations } from '../lib/observationsCache'
import { loadMLExport } from '../lib/mlExportCache'
import type { MLExportRow } from '../lib/parseMLExport'
import { buildGraphData } from '../lib/sightingsGraph'
import { TIER_COLORS } from '../lib/breedingCodes'
import {
  countDistinctChecklists, computeSightingsStats, computeMediaCounts, computeRecentMediaIds, computeBreedingPill,
  computeBreedingBreakdown, computeLocationsSorted, computeCoOccurrence,
} from '../lib/speciesStats'
import { SpeciesLinks } from './SpeciesLinks'
import { SpeciesCombobox } from './SpeciesCombobox'
import { BirdName } from './BirdName'
import { computeNamedBirds } from '../lib/namedBirds'
import { NamedBirdsTable } from './NamedBirdsTable'
import { ChecklistLink } from './ChecklistLink'
import { HotspotLink } from './HotspotLink'
import { useHotspotSet } from '../lib/useHotspotSet'
import type { ObservationEntry, MediaType } from '../types'
import { normalizeSpeciesName, isNonCountableForm } from '../lib/speciesUtils'
import { inSightingsView, inViewDates, isViewFiltered, type SightingsView } from '../lib/sightingsView'
import { SHOW_FORMS_TOGGLE_LABEL } from '../lib/countabilityCopy'
import { SHOW_ESCAPEES_TOGGLE_LABEL } from '../lib/exoticCopy'
import { checklistFilterSummary } from '../lib/speciesDetailCopy'
import { useProvenanceLookup } from '../lib/useProvenanceLookup'
import { transport } from '../lib/transport'
import { storage } from '../lib/storage'
import { formatDate } from '../lib/formatDate'
import { HEAT_INTENSITY_DEFAULT, heatWeight } from '../lib/heat'
import { jumpTo, smoothScrollIntoView } from '../lib/scroll'
import { buildSubspeciesIndex, computeSpeciesBreakdown, explorerEntries } from '../lib/subspeciesExplorer'
import { SubspeciesExplorerControl, SubspeciesBreakdownSection } from './speciesDetail/SubspeciesExplorer'
import { buildTaxonomyHistoryIndex, historyListEntries, lineageFor, type TaxonomyHistory } from '../lib/taxonomyHistory'
import { loadTaxonomyHistory } from '../lib/taxonomyHistoryAsset'
import { SplitsLumpsControl, SplitsLumpsSection } from './speciesDetail/SplitsLumps'
import { buildSlashSpuhIndex, orderSlashSpuh, potentialFigure, slashSpuhTableFor } from '../lib/taxonomySlashSpuh'
import { loadSlashSpuh, type SlashSpuhRecord } from '../lib/taxonomySlashSpuhAsset'
import { SlashSpuhControl, PotentialSlashFigure } from './speciesDetail/SlashSpuh'
import { SnowMap } from './SnowMap'
import { SightingsMap } from './SightingsMap'
import { buildSightingMarkers } from '../lib/sightingMarkers'
// STATIC imports, deliberately (FR-21). entryChunk.test.ts's walker follows
// STATIC edges only, so its guard-the-guard — "this host's subtree really does
// reach CountyLayer" — is satisfiable only this way, and the intuitive dynamic
// import would make a correct implementation fail. It is safe because this whole
// component is already off App.tsx's static closure (it mounts SnowMap, and the
// entry-chunk guard asserts maplibre is absent from the App externals). The
// GEOMETRY is the thing that must stay lazy, and it is: `loadCountyGeometry` is
// reached by `await import()` in the toggle handler below.
import { CountyLayer } from './map/CountyLayer'
import { BasemapDesaturation } from './map/BasemapDesaturation'
import { CountyShadingPanel } from './map/CountyShadingPanel'
import {
  buildCountyAggregates, computeCountyTiers, nonZeroMetricValues, COUNTY_CLASS_COUNT,
} from '../lib/countyShading'
import { computeChecklists } from '../lib/birdingStats'
import {
  SHADED_PIN_OPACITY, SPECIES_SHADING_HINT, speciesEmptyNote, speciesLegendTitle,
} from '../lib/countyShadingUi'
import type { CountyFC } from '../lib/countyBoundaries'
import { extractUserId, mlCatalogLink, resolveMediaLinkTaxonCode } from '../lib/mlCatalog'
import { openNewTabLink } from '../lib/openExternal'
import { RecentMediaEmbed } from './RecentMediaEmbed'
import { SectionCard, SectionHead, StatLabel, StatValueLink } from './speciesDetail/ui'
import { SightingsGraph } from './speciesDetail/SightingsGraph'
import { FirstOfYearSection } from './speciesDetail/FirstOfYearSection'
import { computeFirstOfYear } from '../lib/firstOfYear'
import { ChartViewTip } from './ChartViewTip'
import { HeatmapLayer } from './speciesDetail/HeatmapLayer'
import { MapBoundsFitter } from './speciesDetail/MapBoundsFitter'
import { MapCornerControls } from './map/MapCornerControls'
import { useMapFullscreen, MapFullscreenProvider } from '../lib/useMapFullscreen'
import { FsOpenRow } from './ui/FsOpenRow'
import { MapExitStandIn } from './ui/MapExitStandIn'
import { OPEN_MAP_LABEL, OPEN_MAP_NOTE, STILL_NAMES } from '../lib/mapStillCopy'
import { useExportWeather } from '../lib/useExportWeather'
import { allWhitePigeonReports } from '../lib/allWhitePigeon'
import { AllWhitePigeonFigure } from './AllWhitePigeonFigure'

// LAZY, and that is NFR-03's structural half (species-detail-weather): a user
// whose export carries no weather block never fetches the card's chunk at all,
// because `useExportWeather`'s gate leaves `exportWeather` null and the branch
// below never renders. `fallback={null}` because the card sits low in the tab
// and has nothing to reserve space for.
const SpeciesWeatherCard = lazy(
  () => import('./SpeciesWeatherCard').then(m => ({ default: m.SpeciesWeatherCard })),
)

// ── Types ──────────────────────────────────────────────────────────────────

type Phase =
  | { tag: 'loading-saved' }
  | { tag: 'setup-required' }
  | { tag: 'error'; message: string }
  | { tag: 'ready'; observations: ObservationEntry[]; mediaMap: Map<string, MediaType>; mlRows: MLExportRow[]; hasML: boolean; userId: string | null }

const COMMENTS_PAGE = 10

// A stable empty input for the passive provenance hook while the backup is not
// ready, so its confirmation pass is memoized on one reference rather than a
// fresh `[]` per render (the Map Explorer's shape).
const EMPTY_OBSERVATIONS: ObservationEntry[] = []

// ── Main component ─────────────────────────────────────────────────────────

export function SpeciesDetail({ onGoToSettings, onGoToWeather, filesVersion, requestedSpecies, onRequestedSpeciesConsumed, embedAllowed }: { onGoToSettings: () => void; onGoToWeather: () => void; filesVersion?: number; requestedSpecies?: string; onRequestedSpeciesConsumed?: () => void; embedAllowed: boolean }) {
  const [phase, setPhase] = useState<Phase>({ tag: 'loading-saved' })
  // The files epoch the observations in `phase` were loaded under, set beside the
  // ready phase (all-white-pigeon-stat schema 7.4). `null` until the first load,
  // so an absent `filesVersion` prop still matches once that load lands.
  const [loadedEpoch, setLoadedEpoch] = useState<number | undefined | null>(null)
  const [taxonOrders, setTaxonOrders] = useState<Record<string, number>>({})
  const [taxonMap, setTaxonMap] = useState<Record<string, string>>({})
  // All-category name→code map (species + issf/domestic/form). Drives the ML link's
  // taxonCode when "Show subspecies" is on, so a selected form filters to its own media
  // (media-catalog-taxon-links). taxonMap stays species-only (favicons / selector).
  const [formTaxonMap, setFormTaxonMap] = useState<Record<string, string>>({})
  const [selectedSpecies, setSelectedSpecies] = useState<string | null>(null)

  const [mergeSubspecies, setMergeSubspecies] = useState(true)
  const [showSpuh, setShowSpuh] = useState(false)
  // "Show escapees": its own session-only state, never persisted and never
  // shared with Statistics' `includeEscapees`. Both default to off, which is
  // what makes the two tabs' figures agree; a shared store would let a press on
  // Statistics silently reshape this selector, and possibly deselect the open
  // species, while this tab sits hidden but mounted.
  const [showEscapees, setShowEscapees] = useState(false)

  const [countyFilter, setCountyFilter] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' })

  const [commentFilter, setCommentFilter] = useState('')
  const [commentSort, setCommentSort] = useState<'newest' | 'oldest'>('newest')
  const [showAllComments, setShowAllComments] = useState(false)
  const [showAllLocations, setShowAllLocations] = useState(false)
  const [mapMode, setMapMode] = useState<'pins' | 'heatmap'>('pins')
  const [heatIntensity, setHeatIntensity] = useState(HEAT_INTENSITY_DEFAULT)
  // Counties overlay (FR-06): off on mount, session-scoped (plain useState, no
  // storage seam). A tab stays mounted once opened, so this survives leaving and
  // returning to Species Detail and resets only on relaunch. Deliberately NOT
  // reset by selectSpecies, along with the Pins/Heatmap mode: switching species
  // must keep the shading on and keep the map mode (FR-11). The map does still
  // re-fit its BOUNDS to the new species' coordinates — see `selectSpecies`.
  const [countiesOn, setCountiesOn] = useState(false)
  const [countyUseTextures, setCountyUseTextures] = useState(false)
  const [countyData, setCountyData] = useState<CountyFC | null>(null)
  const [countyLoading, setCountyLoading] = useState(false)
  const [graphInterval, setGraphInterval] = useState<'weekly' | 'monthly' | 'yearly'>('monthly')
  const [viewMode, setViewMode] = useState<'per-period' | 'cumulative'>('per-period')
  const [showAllCoOccurrence, setShowAllCoOccurrence] = useState(false)

  // Public-hotspot membership for location names (Top Locations, Comments). Loads the
  // backup itself via the shared cache, so it's safe to call before the phase guard.
  const { isHotspot } = useHotspotSet()

  const selectSpecies = (name: string | null) => {
    setSelectedSpecies(name)
    setCommentFilter('')
    setCommentSort('newest')
    setShowAllComments(false)
    setShowAllLocations(false)
    // NO `setMapMode('pins')` HERE. FR-11 forbids a species switch resetting the
    // Pins/Heatmap mode, and the comment on `countiesOn` above claimed it did
    // not while this line did exactly that — a pre-existing behavior the county
    // work inherited and had to decide about, because county shading now rides
    // on that mode and a silent snap back to Pins takes the user's heatmap and
    // its shading with it. The PRD is the tie-breaker and it is unambiguous, so
    // the CODE moved: the mode is now sticky across a species switch.
    //
    // The heat intensity IS still re-defaulted, deliberately and narrowly. It is
    // a per-species density tuning, not a mode: the slider that reads well for
    // 12,000 crow records is unreadable for 9 records of a rarity. FR-11 names
    // the viewport, the mode and the Counties control, and says nothing about
    // it.
    setHeatIntensity(HEAT_INTENSITY_DEFAULT)
    setGraphInterval('monthly')
    setViewMode('per-period')
    setShowAllCoOccurrence(false)
  }

  const handleToggleMerge = () => {
    if (!mergeSubspecies) {
      if (selectedSpecies) setSelectedSpecies(normalizeSpeciesName(selectedSpecies))
    } else {
      selectSpecies(null)
    }
    setShowAllLocations(false)
    setMergeSubspecies(prev => !prev)
  }

  const handleToggleSpuh = () => {
    const nextShowSpuh = !showSpuh
    if (!nextShowSpuh && selectedSpecies && !countableKeys.has(selectedSpecies)) {
      selectSpecies(null)
    }
    setShowSpuh(nextShowSpuh)
  }

  // Mirrors handleToggleSpuh: switching off while an escapee species is the
  // open one deselects it, so the selector never shows a name its own list no
  // longer carries. Under "Show subspecies" the selection is a raw form name,
  // hence the normalization, which is the same key the display layer uses.
  const handleToggleEscapees = () => {
    const next = !showEscapees
    if (!next && selectedSpecies && escapeeNames.has(normalizeSpeciesName(selectedSpecies))) {
      selectSpecies(null)
    }
    setShowEscapees(next)
  }

  const fetchTaxonData = async (obs: ObservationEntry[]) => {
    try {
      const seen = new Map<string, string>()
      for (const o of obs) {
        // Request the raw name (form code lives in formCodes) AND the normalized
        // species name (so `codes` carries the SPECIES code keyed by the merged name —
        // the OFF-state ML link, even when the user only recorded a form). First
        // scientificName wins; the normalized entry reuses the same one.
        if (!seen.has(o.commonName)) seen.set(o.commonName, o.scientificName)
        const norm = normalizeSpeciesName(o.commonName)
        if (!seen.has(norm)) seen.set(norm, o.scientificName)
      }
      const species = [...seen.entries()].map(([commonName, scientificName]) => ({ commonName, scientificName }))
      const data = await transport.post<{ codes: Record<string, string>; orders: Record<string, number>; formCodes?: Record<string, string> }>(
        '/taxonomy/codes',
        { species }
      )
      setTaxonOrders(data.orders ?? {})
      setTaxonMap(data.codes ?? {})
      setFormTaxonMap(data.formCodes ?? {})
    } catch {
      // silently fail — selector usable in A–Z; ML links fall back to the species
      // code or omit taxonCode
    }
  }

  // Auto-load from stored files
  useEffect(() => {
    let cancelled = false
    const epoch = filesVersion
    async function autoLoad() {
      setPhase({ tag: 'loading-saved' })
      try {
        const status = await storage.getFilesStatus()
        if (cancelled) return
        if (!status.ebird) { setPhase({ tag: 'setup-required' }); return }

        const mlUserId = extractUserId(status.ml?.filename ?? '')

        const [ebird, ml] = await Promise.all([
          loadEbirdObservations(),
          // .catch: defense in depth, and deliberately kept. Since v1.0.15 the read
          // sits INSIDE loadMLExport's own try, so it resolves null on a read or a
          // parse failure and this guard has nothing left to catch. It stays because
          // the cost of being wrong is asymmetric: a rejection here rejects the whole
          // Promise.all and misattributes an optional ML failure to the required
          // eBird backup — over a shared seam four tabs read through.
          status.ml ? loadMLExport().catch(() => null) : Promise.resolve(null),
        ])
        if (cancelled) return

        if (!ebird) { setPhase({ tag: 'error', message: EBIRD_BACKUP_LOAD_ERROR }); return }

        const observations = ebird.observations

        let mediaMap = new Map<string, MediaType>()
        let mlRows: MLExportRow[] = []
        let hasML = false

        if (ml) {
          mediaMap = new Map(Object.entries(ml.mediaMap) as [string, MediaType][])
          mlRows = ml.rows
          hasML = true
        }

        if (cancelled) return
        setLoadedEpoch(epoch)
        setPhase({ tag: 'ready', observations, mediaMap, mlRows, hasML, userId: mlUserId })
        fetchTaxonData(observations)
      } catch {
        if (!cancelled) setPhase({ tag: 'error', message: EBIRD_BACKUP_LOAD_ERROR })
      }
    }
    autoLoad()
    return () => { cancelled = true }
  }, [filesVersion])

  // ── Derived data ───────────────────────────────────────────────────────

  const { sciNameMap, sortedSpeciesList, countableKeys } = useMemo(() => {
    if (phase.tag !== 'ready') return { sciNameMap: new Map<string, string>(), sortedSpeciesList: [], countableKeys: new Set<string>() }

    const seen = new Map<string, string>()   // name → first sci name
    const orders = new Map<string, number>() // name → min taxon order

    // Countability is a monotone OR over the RAW names behind each key: countable
    // if AT LEAST ONE observation under it counts. It must be decided from
    // `o.commonName`, because under "Show subspecies" off the key is the
    // normalized base and the form the rule judges is already gone from it
    // ("Brewster's Warbler (hybrid)" collapses to "Brewster's Warbler", which
    // reads exactly like a species). Same shape as the escapee rule.
    const countableKeys = new Set<string>()

    for (const o of phase.observations) {
      const key = mergeSubspecies ? normalizeSpeciesName(o.commonName) : o.commonName
      if (!seen.has(key)) seen.set(key, o.scientificName)
      if (!isNonCountableForm(o.commonName)) countableKeys.add(key)
      const order = taxonOrders[o.commonName.toLowerCase()] ?? taxonOrders[key.toLowerCase()] ?? Infinity
      const current = orders.get(key) ?? Infinity
      if (order < current) orders.set(key, order)
    }

    const sorted = [...seen.keys()].sort((a, b) => {
      const oa = orders.get(a) ?? Infinity
      const ob = orders.get(b) ?? Infinity
      if (oa !== ob) return oa - ob
      return a.localeCompare(b)
    })

    return { sciNameMap: seen, sortedSpeciesList: sorted, countableKeys }
  }, [phase, taxonOrders, mergeSubspecies])

  // The escapee rule, read PASSIVELY (the Calendar and Map Explorer pattern).
  // `useProvenanceLookup` touches the storage seam and the pure model only: it
  // imports no network module, needs no key, and initiates nothing; Statistics
  // is the only initiator (FR-17), and `exoticProvenanceGraph.test.ts` enforces
  // that by the import graph. Each published name is confirmed against the
  // persisted checklist ledger using THIS tab's observations, so a name whose
  // carrying checklist is not in the ledger stays visible. With an empty cache
  // the set is empty and every number and option here is byte-identical to
  // before the switch existed.
  const escapeeNames = useProvenanceLookup(phase.tag === 'ready' ? phase.observations : EMPTY_OBSERVATIONS)

  // Apply the countable-form filter ("Show all forms"), then the escapee layer
  // ("Show escapees") on top of it. The two compose and neither replaces the
  // other; `countableKeys` is untouched. The escapee set is keyed by normalized
  // name, so under "Show subspecies" a raw form key ("Muscovy Duck (Domestic
  // type)") hides with its parent. The "N species" figure is this list's length,
  // so the rows and the number agree by construction.
  const displaySpeciesList = useMemo(() => {
    const countable = showSpuh ? sortedSpeciesList : sortedSpeciesList.filter(name => countableKeys.has(name))
    if (showEscapees || escapeeNames.size === 0) return countable
    return countable.filter(name => !escapeeNames.has(normalizeSpeciesName(name)))
  }, [sortedSpeciesList, showSpuh, countableKeys, showEscapees, escapeeNames])

  // The picker's `options` prop, memoized on the two values it is derived from.
  // Built inline at the call site this was a fresh array on every Species Detail
  // render, which `SpeciesCombobox` compares with `Object.is` -- so its `filtered`
  // and `rows` memos missed every time. This tab re-renders constantly for reasons
  // that have nothing to do with the species list: the comment filter and the
  // heatmap intensity slider both re-render on every keystroke and every drag tick.
  //
  // `sciNameMap` is named here as a CORRECTNESS statement, not because a
  // measurement distinguishes it: dropping it turns no row of
  // `speciesComboboxOptionsIdentity.test.tsx` red, and that is a fact about this
  // component rather than a gap in the guard. `sciNameMap` and
  // `sortedSpeciesList` are returned by the SAME memo (keyed on `phase`,
  // `taxonOrders` and `mergeSubspecies`), and `displaySpeciesList` derives from
  // the latter, so nothing can rebuild the map without also rebuilding the list
  // the first dependency already tracks. It stays named because the day that
  // coupling is broken -- a map rebuilt on its own -- this memo has to follow it,
  // and a dependency list is the wrong place to bank on an invariant that is
  // enforced somewhere else. See the Calendar's note above on why the staleness
  // direction is the one that matters.
  const speciesComboOptions = useMemo(
    () => displaySpeciesList.map(n => ({ name: n, sciName: sciNameMap.get(n) })),
    [displaySpeciesList, sciNameMap],
  )

  // Select a key of `sortedSpeciesList` that a toolbar switch may be hiding.
  // A target that is in the export but absent from the selector is REVEALED
  // rather than dropped: whichever switch hides it is turned on first, then it
  // is selected. One condition covers both switches, so a name hidden by "Show
  // all forms" (a hybrid clicked on Multimedia with that tab's switch on) is
  // revealed exactly as an escapee clicked in the Statistics list is. On a key
  // that is already visible neither branch fires, so this is a plain select.
  const revealAndSelect = useCallback((match: string) => {
    if (!countableKeys.has(match)) setShowSpuh(true)
    if (escapeeNames.has(normalizeSpeciesName(match))) setShowEscapees(true)
    selectSpecies(match)
  }, [countableKeys, escapeeNames])

  // Select a species and scroll the detail back to the top (used by in-tab
  // BirdName clicks — Reported With / Top Locations — and external requests).
  // The visible list is searched first, so a request never flips a switch it
  // does not need to; only a target hidden by a switch falls through to the
  // full key list and the reveal above.
  const rootRef = useRef<HTMLDivElement>(null)
  const openSpeciesInTab = useCallback((name: string) => {
    const target = mergeSubspecies ? normalizeSpeciesName(name) : name
    const norm = normalizeSpeciesName(name)
    const findIn = (list: readonly string[]): string | undefined =>
      list.includes(target) ? target : list.find(n => normalizeSpeciesName(n) === norm)
    const match = findIn(displaySpeciesList) ?? findIn(sortedSpeciesList)
    if (!match) return
    revealAndSelect(match)
    requestAnimationFrame(() => smoothScrollIntoView(rootRef.current))
  }, [mergeSubspecies, displaySpeciesList, sortedSpeciesList, revealAndSelect])

  // Consume an external "open this species" request once data is ready (single-use).
  // Deferred to a microtask so the selection state-update isn't applied
  // synchronously inside the effect (mirrors the LifeList requestedFilter pattern).
  useEffect(() => {
    if (phase.tag !== 'ready' || !requestedSpecies) return
    queueMicrotask(() => {
      openSpeciesInTab(requestedSpecies)
      onRequestedSpeciesConsumed?.()
    })
  }, [phase.tag, requestedSpecies, openSpeciesInTab, onRequestedSpeciesConsumed])

  // Resolve an eBird taxon code for any species name (handles subspecies merge).
  const taxonCodeFor = useCallback((name: string): string | undefined => {
    const direct = taxonMap[name]
    if (direct) return direct
    const norm = normalizeSpeciesName(name)
    for (const [k, code] of Object.entries(taxonMap)) {
      if (normalizeSpeciesName(k) === norm) return code
    }
    return undefined
  }, [taxonMap])

  const counties = useMemo(() => {
    if (phase.tag !== 'ready') return []
    const set = new Set<string>()
    for (const o of phase.observations) {
      if (o.county) set.add(o.county)
    }
    return [...set].sort()
  }, [phase])

  // The county and date filter as the one view every row test reads
  // (lib/sightingsView.ts): the Sightings card, the Frequency denominator, the
  // graph's media rows and the Potential Slash Reports figure all call the same
  // predicate (spuh-and-slash-reports FR-27).
  const sightingsView = useMemo(
    (): SightingsView => ({ county: countyFilter, from: dateRange.from, to: dateRange.to }),
    [countyFilter, dateRange.from, dateRange.to],
  )
  const hasLocationFilter = isViewFiltered(sightingsView)

  // The Weather card's whole-export read (species-detail-weather). Gated and
  // scheduled inside the hook: the presence check and the aggregate both run in
  // an effect after a real frame, so opening the tab costs nothing extra, and a
  // species change is a map read rather than a recompute. Null until the answer
  // exists, and null forever on an export with no weather block.
  const exportWeather = useExportWeather(
    phase.tag === 'ready' ? phase.observations : EMPTY_OBSERVATIONS, phase.tag === 'ready',
  )

  const baseSpeciesObs = useMemo((): ObservationEntry[] => {
    if (phase.tag !== 'ready' || !selectedSpecies) return []
    return mergeSubspecies
      ? phase.observations.filter(o => normalizeSpeciesName(o.commonName) === selectedSpecies)
      : phase.observations.filter(o => o.commonName === selectedSpecies)
  }, [phase, selectedSpecies, mergeSubspecies])

  const speciesObs = useMemo((): ObservationEntry[] => {
    if (!hasLocationFilter) return baseSpeciesObs
    return baseSpeciesObs.filter(o => inSightingsView(o, sightingsView))
  }, [baseSpeciesObs, sightingsView, hasLocationFilter])

  // Full-backup count for the selected species — the "of N" denominator in the
  // location-filter strip. It does NOT depend on the date/county filter, so
  // memoize it once per species/merge change instead of rescanning the whole
  // backup on every date-filter keystroke.
  const baseChecklistCount = useMemo(
    () => countDistinctChecklists(baseSpeciesObs),
    [baseSpeciesObs],
  )

  // Sightings stats
  const sightingsStats = useMemo(() => computeSightingsStats(speciesObs), [speciesObs])

  // First of Year (species-first-of-year): one row per calendar year, from the
  // same in-scope set as First seen, so it follows the species, Show subspecies
  // and the county and date filters with no filtering of its own, and re-runs
  // only when that set changes.
  const firstOfYear = useMemo(() => computeFirstOfYear(speciesObs), [speciesObs])

  // ── Subspecies Explorer (subspecies-explorer) ──────────────────────────
  // Contract A: the full-backup tally, ONCE per loaded backup. `phase` is a
  // fresh object per load (the auto-load effect), so keying on it is keying on
  // the observations array reference: FR-22's recompute-on-reload and NFR-02's
  // once-per-load both fall out of reference identity. The county/date filters
  // and both toggles are structurally not inputs (FR-08, FR-20).
  const subspeciesIndex = useMemo(
    () => (phase.tag === 'ready' ? buildSubspeciesIndex(phase.observations) : null),
    [phase],
  )

  // The explorer list: qualifying species in the selector's order (FR-05).
  // `sortedSpeciesList` holds merged-mode keys exactly when the explorer
  // renders (mergeSubspecies gates it below); re-derives only when the
  // taxonomy order arrives or the mode flips — the tally above never re-runs.
  const ssxEntries = useMemo(
    () => (subspeciesIndex ? explorerEntries(subspeciesIndex, sortedSpeciesList) : []),
    [subspeciesIndex, sortedSpeciesList],
  )

  // Contract B: the filtered breakdown, once per species/filter change —
  // inherited from the existing `speciesObs` memo chain, the SAME rows the
  // Sightings section aggregates, so FR-14's filter parity holds by
  // construction and the FR-13 identity is exact:
  //   breakdown.total + breakdown.nonCountableCount === speciesObs.length
  const speciesBreakdown = useMemo(() => computeSpeciesBreakdown(speciesObs), [speciesObs])

  // Picking from the explorer selects through the page's own path (FR-06),
  // then brings the breakdown into view and moves focus there (jumpTo honors
  // prefers-reduced-motion and focuses the tabindex="-1" container). Deferred
  // a frame so the selection render has committed and the section exists.
  const breakdownRef = useRef<HTMLDivElement>(null)
  // Through the reveal: the explorer lists every species with a form noted,
  // which includes an escapee-only species carrying a domestic-type form, so a
  // pick here can land on a name "Show escapees" is hiding from the selector.
  const pickExplorerSpecies = useCallback((name: string) => {
    revealAndSelect(name)
    requestAnimationFrame(() => jumpTo(breakdownRef.current, { block: 'nearest' }))
  }, [revealAndSelect])

  // ── Splits/Lumps/Renames (taxonomic-splits-lumps, recorded-names) ──────
  // The bundled history asset, loaded through its one dynamic import once the
  // tab is ready (it rides its own chunk, off the entry graph). The loader
  // memoizes its promise for the session and resolves null on failure, which is
  // FR-28: nothing renders and no alert is raised.
  const [history, setHistory] = useState<TaxonomyHistory | null>(null)
  useEffect(() => {
    if (phase.tag !== 'ready') return
    let cancelled = false
    loadTaxonomyHistory().then(h => { if (!cancelled) setHistory(h) })
    return () => { cancelled = true }
  }, [phase.tag])

  // The index over the FULL backup, once per (observations, asset, codes)
  // triple: the county/date filters and all three toolbar switches are
  // structurally not inputs (FR-09, FR-24). `taxonMap` is the page's existing
  // `/taxonomy/codes` result, so the index re-derives once more when that batch
  // lands after the asset. A new load is a new observations array, so FR-27's
  // full recompute falls out of memo identity and the old index becomes
  // unreachable (the in-memory lifetime schema.md section 8 states).
  const readyObservations = phase.tag === 'ready' ? phase.observations : null
  const historyIndex = useMemo(
    () => (readyObservations && history
      ? buildTaxonomyHistoryIndex(readyObservations, history, { codes: taxonMap })
      : null),
    [readyObservations, history, taxonMap],
  )
  // The list: affected keys in the selector's order (FR-11). O(keys), no row work.
  const historyEntries = useMemo(
    () => (historyIndex ? historyListEntries(historyIndex, sortedSpeciesList) : []),
    [historyIndex, sortedSpeciesList],
  )
  // The selected species' lineage: a Map read per species change (FR-25: one
  // index and one lookup, whichever route selected it).
  const selectedLineage = useMemo(
    () => (historyIndex ? lineageFor(historyIndex, selectedSpecies) : null),
    [historyIndex, selectedSpecies],
  )
  // A list pick selects through the page's own path, escapee reveal included,
  // then brings the lineage section into view and focuses it (FR-12), exactly as
  // the Subspecies Explorer's pick does for its breakdown.
  const lineageRef = useRef<HTMLDivElement>(null)
  const pickLineageSpecies = useCallback((name: string) => {
    revealAndSelect(name)
    requestAnimationFrame(() => jumpTo(lineageRef.current, { block: 'nearest' }))
  }, [revealAndSelect])
  // The shared host both taxonomy controls portal their open panels into, so a
  // panel opens below BOTH toggles at full width with DOM order equal to visual
  // order (PanelSlot in speciesDetail/ui.tsx). State, not a ref, so the controls
  // re-render once it has mounted (ui.md v1.0.17).
  const [taxToolsHost, setTaxToolsHost] = useState<HTMLDivElement | null>(null)

  // ── Slashes and spuhs (spuh-and-slash-reports) ─────────────────────────
  // The bundled slash-and-spuh record, through its one dynamic import once the
  // tab is ready, beside the history asset's and in the same shape: memoized
  // for the session, null on failure, and then nothing of the feature renders
  // and no alert is raised (FR-11). It is bundled data, so a files-epoch change
  // keeps it (schema 11.3).
  const [slashSpuhRecord, setSlashSpuhRecord] = useState<SlashSpuhRecord | null>(null)
  useEffect(() => {
    if (phase.tag !== 'ready') return
    let cancelled = false
    loadSlashSpuh().then(r => { if (!cancelled) setSlashSpuhRecord(r) })
    return () => { cancelled = true }
  }, [phase.tag])
  // The one row pass, once per (observations, record) pair: no toggle, filter
  // or selection is in the key, so none can rerun it (NFR-04). A new load is a
  // new array, so the old index and its row references become unreachable
  // (FR-39, schema 6.3).
  const slashSpuhIndex = useMemo(
    () => (readyObservations && slashSpuhRecord
      ? buildSlashSpuhIndex(readyObservations, slashSpuhTableFor(slashSpuhRecord))
      : null),
    [readyObservations, slashSpuhRecord],
  )
  // The list, walking the selector's own order (FR-17 by construction). Only in
  // the merged view, where the page's keys are merged-view names (FR-12).
  const slashSpuhList = useMemo(
    () => (slashSpuhIndex && mergeSubspecies ? orderSlashSpuh(slashSpuhIndex, sortedSpeciesList) : null),
    [slashSpuhIndex, sortedSpeciesList, mergeSubspecies],
  )
  // The figure for the selected species, through the Sightings card's own
  // predicate (FR-27). A key no countable name sits under gets none (FR-32).
  // Show all forms and Show escapees are not inputs.
  const potentialSlash = useMemo(
    () => (slashSpuhIndex && slashSpuhList && mergeSubspecies && selectedSpecies && countableKeys.has(selectedSpecies)
      ? potentialFigure(slashSpuhIndex, selectedSpecies, sightingsView, slashSpuhList.rank)
      : null),
    [slashSpuhIndex, slashSpuhList, mergeSubspecies, selectedSpecies, countableKeys, sightingsView],
  )
  // One handler for a list pick and a breakdown link (schema 11.1). The detail
  // region takes focus first, because a breakdown link is about to unmount
  // under it; Show all forms goes on unconditionally (FR-22); the page's own
  // path selects, reveal included; then the region is brought into view and
  // focused a frame later, once the selection has committed (FR-23). Filters,
  // Show subspecies and Show escapees are left as they were.
  const detailRef = useRef<HTMLDivElement>(null)
  const pickSlashSpuh = useCallback((name: string) => {
    detailRef.current?.focus({ preventScroll: true })
    setShowSpuh(true)
    revealAndSelect(name)
    requestAnimationFrame(() => jumpTo(detailRef.current, { block: 'start' }))
  }, [revealAndSelect])

  // Media counts
  const mediaCounts = useMemo(
    () => computeMediaCounts(speciesObs, phase.tag === 'ready' ? phase.mediaMap : new Map<string, string>()),
    [speciesObs, phase],
  )

  // Highest catalog ID per media type (for embedded media)
  const recentMediaIds = useMemo(
    () => computeRecentMediaIds(speciesObs, phase.tag === 'ready' ? phase.mediaMap : new Map<string, string>()),
    [speciesObs, phase],
  )

  // Per-asset export row keyed by catalog id, so each Recent Media embed can show its
  // capture date + checklist beneath the player (from the user's own ML export rows).
  const mediaRowById = useMemo(() => {
    const m = new Map<string, MLExportRow>()
    if (phase.tag === 'ready') for (const r of phase.mlRows) m.set(r.catalogId, r)
    return m
  }, [phase])

  // Highest breeding category pill
  const breedingPill = useMemo(() => computeBreedingPill(speciesObs), [speciesObs])

  // Breeding code breakdown
  const breedingBreakdown = useMemo(() => computeBreedingBreakdown(speciesObs), [speciesObs])

  // Locations list sorted by count desc
  const locationsSorted = useMemo(() => computeLocationsSorted(speciesObs), [speciesObs])

  // ML rows filtered to selected species + date range (for graph overlay lines)
  const speciesMlRows = useMemo((): MLExportRow[] => {
    if (phase.tag !== 'ready' || !selectedSpecies) return []
    return phase.mlRows.filter(r => {
      const name = mergeSubspecies ? normalizeSpeciesName(r.commonName) : r.commonName
      if (name !== selectedSpecies) return false
      // Dates only: the county filter has never narrowed the media rows.
      return inViewDates(r.date, sightingsView)
    })
  }, [phase, selectedSpecies, mergeSubspecies, sightingsView])

  // Total unique checklists in scope (same filters as speciesObs) — denominator for Frequency stat
  const totalFilteredChecklists = useMemo(() => {
    if (phase.tag !== 'ready') return 0
    const ids = new Set<string>()
    for (const o of phase.observations) {
      if (!o.submissionId) continue
      if (!inSightingsView(o, sightingsView)) continue
      ids.add(o.submissionId)
    }
    return ids.size
  }, [phase, sightingsView])

  // Map markers: one per unique lat/lng, with all sightings at that coordinate.
  // Shared with the Named Birds card map via buildSightingMarkers.
  const coordMarkers = useMemo(() => buildSightingMarkers(speciesObs), [speciesObs])

  // ── Per-species county aggregates (FR-09, FR-10) ──────────────────────────
  // THE ONE PLACE THIS HALF CAN BE SILENTLY, PLAUSIBLY WRONG.
  // `buildCountyAggregates(observations, checklists)` derives `records` from its
  // SECOND argument. FR-09 names only `speciesObs`, and the obvious reading —
  // passing the tab's or the backup's full checklist array — shades EVERY county
  // the user has ever birded, at its TOTAL checklist count, regardless of
  // species: a map that looks right and is wrong everywhere.
  //
  // `computeChecklists(speciesObs)` yields one ChecklistEntry per distinct
  // submission IN THE SPECIES SLICE, which makes `records` the user's checklists
  // in that county that reported this bird, and `topLocations` the top locations
  // by those same checklists (FR-10). It is the shipped MapExplorer pattern
  // applied to the species slice, so both maps and the Map Explorer answer from
  // one implementation.
  //
  // GATED ON THE TOGGLE: a user who never turns Counties on never runs this at
  // all, so "a feature I do not use costs me nothing" is structural rather than
  // measured. `speciesObs` is the only data input, so switching species reshades
  // and nothing else re-runs (FR-11).
  const countyAggregates = useMemo(
    () => (countiesOn ? buildCountyAggregates(speciesObs, computeChecklists(speciesObs)) : null),
    [countiesOn, speciesObs],
  )
  const countyTiers = useMemo(
    () => computeCountyTiers(
      countyAggregates ? nonZeroMetricValues(countyAggregates, 'records') : [],
      COUNTY_CLASS_COUNT,
    ),
    [countyAggregates],
  )
  const speciesContext = useMemo(
    () => (selectedSpecies ? { commonName: selectedSpecies } : null),
    [selectedSpecies],
  )

  // Lazy-load the boundary geometry on FIRST enable, so it stays off the entry
  // chunk (FR-21) and off any session that never turns Counties on (FR-20).
  // Through the shared module loader, so a second mount site in the same session
  // parses no geometry a second time (FR-01). Clock- and network-free otherwise:
  // the shading itself issues zero requests and needs no API key.
  const handleToggleCounties = useCallback(async () => {
    const next = !countiesOn
    setCountiesOn(next)
    if (!next || countyData || countyLoading) return
    setCountyLoading(true)
    try {
      const { loadCountyGeometry } = await import('../lib/countyGeometry')
      setCountyData(await loadCountyGeometry())
    } catch {
      // Asset failed to load — leave data null; the overlay simply won't draw.
    } finally {
      setCountyLoading(false)
    }
  }, [countiesOn, countyData, countyLoading])

  const countyShadeOn = countiesOn && !!countyData && !!countyAggregates

  const uniqueCoords = useMemo(
    (): [number, number][] => coordMarkers.map(m => [m.lat, m.lng] as [number, number]),
    [coordMarkers]
  )

  // Heat layer points: [lat, lng, weight] — weight scales the per-location obs
  // count by the intensity slider (shared model with the Map Explorer; lib/heat.ts).
  const heatPoints = useMemo(
    (): [number, number, number][] => coordMarkers.map(m => [m.lat, m.lng, heatWeight(m.sightings.length, heatIntensity)]),
    [coordMarkers, heatIntensity]
  )

  // Fullscreen for the Sighting Locations map. The state belongs to the
  // CONTAINER that wraps both branches, not to either map: Pins mounts the shared
  // SightingsMap and Heatmap mounts its own inline SnowMap, so state held inside
  // a map would die on a mode switch. Held here, switching modes while expanded
  // stays expanded, and whichever branch is rendering shows the Exit toggle.
  //
  // `resetKey` reuses the value already threaded as the share pin's reset key,
  // for the reason recorded there: this map keeps its JSX position across a
  // species change, so nothing unmounts and stale state would otherwise survive.
  const mapBoxRef = useRef<HTMLDivElement>(null)
  const mapFs = useMapFullscreen({
    containerRef: mapBoxRef,
    baseClass: 'sr-map-container',
    active: coordMarkers.length > 0,
    resetKey: selectedSpecies,
  })

  // Graph data (lifted from SightingsGraph for hasGraphData check and GraphOptions card)
  const graphResult = useMemo(
    () => buildGraphData(speciesObs, speciesMlRows, graphInterval),
    [speciesObs, speciesMlRows, graphInterval],
  )
  const hasGraphData = graphResult.data.length >= 2

  // Co-occurrence: species sharing target-species checklists, filtered by county/date
  const coOccurrence = useMemo(
    () => phase.tag !== 'ready' ? null : computeCoOccurrence(phase.observations, speciesObs, selectedSpecies, mergeSubspecies),
    [phase, selectedSpecies, speciesObs, mergeSubspecies],
  )

  // Comments
  const allComments = useMemo(() => {
    const base = speciesObs.filter(o => o.speciesComments.trim() !== '')
    const sorted = [...base].sort((a, b) =>
      commentSort === 'newest'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
    )
    if (!commentFilter.trim()) return sorted
    const q = commentFilter.toLowerCase()
    return sorted.filter(o => o.speciesComments.toLowerCase().includes(q))
  }, [speciesObs, commentSort, commentFilter])

  // Named individuals of this species, parsed from [name:…] tags in comments.
  const namedIndividuals = useMemo(() => computeNamedBirds(speciesObs), [speciesObs])

  // All-white pigeon reports among the reports this view is showing: the same
  // rows the Comments list draws from, after Show subspecies and the county and
  // date filters (FR-14). Every view gets the figure for its own rows, so another
  // species' view is zero and silent with no "is this the pigeon page" test (D-21,
  // D-30). Memoized on `speciesObs`, a verdict per parsed entry beneath it, so a
  // filter change scans only comments never judged (schema 7.3).
  const allWhite = useMemo(() => allWhitePigeonReports(speciesObs), [speciesObs])

  // Species code for the header favicons (eBird / Birds of the World). This is the
  // SPECIES code in BOTH toggle states — favicon behavior stays byte-identical to
  // before the media-catalog-taxon-links fix. taxonMap now also carries the code keyed
  // by the normalized name (requested above), so a form-only species resolves here too;
  // the legacy scan is the belt-and-braces fallback for the merged case.
  const speciesTaxonCode = useMemo(() => {
    if (!selectedSpecies) return undefined
    const direct = taxonMap[selectedSpecies] ?? taxonMap[normalizeSpeciesName(selectedSpecies)]
    if (direct) return direct
    if (mergeSubspecies) {
      for (const [key, code] of Object.entries(taxonMap)) {
        if (normalizeSpeciesName(key) === selectedSpecies) return code
      }
    }
    return undefined
  }, [selectedSpecies, taxonMap, mergeSubspecies])

  // Taxon code for the ML MEDIA links, toggle-aware (media-catalog-taxon-links):
  //  • "Show subspecies" ON (mergeSubspecies false): selectedSpecies is a FORM name —
  //    use the form's OWN issf code (formTaxonMap) so the link filters to just that
  //    form; fall back to the species code (offline gap / unmapped).
  //  • OFF (merged): the species code above.
  // Species code is the universal fallback — never a bare link for a resolvable species.
  const mediaLinkTaxonCode = useMemo(() => {
    if (!selectedSpecies) return undefined
    return resolveMediaLinkTaxonCode(!mergeSubspecies, formTaxonMap[selectedSpecies], speciesTaxonCode)
  }, [selectedSpecies, formTaxonMap, mergeSubspecies, speciesTaxonCode])

  // ── Render ─────────────────────────────────────────────────────────────

  // ── Phase gates ───────────────────────────────────────────────────────────
  // ONE gate for every pre-ready phase, with the load-failure live region ABOVE
  // the phase branch rather than inside the error arm. These were three separate
  // early returns, so a `role="alert"` written on the error panel would be
  // CREATED at the instant its text existed -- the insert-with-first-message trap
  // (DECISIONS.md v0.5.83, `.claude/rules/ui.md`). `TabLoadErrorAlert` is the
  // first child of every branch here, so React reconciles it to the same DOM node
  // and the region is already in the accessibility tree when the message arrives.
  // This tab's load effect resets the phase to `loading-saved` before every
  // reload, so the error phase is only ever entered from a phase this gate has
  // already rendered.
  if (phase.tag !== 'ready') {
    return (
      <>
        <TabLoadErrorAlert
          message={phase.tag === 'error' ? phase.message : null}
          onGoToSettings={onGoToSettings}
        />
        {phase.tag === 'setup-required' ? (
          <SetupRequired
            title="eBird Backup Required"
            body="Species Detail loads automatically from your stored eBird backup. Upload it once in Settings and this tab will always be ready."
            steps={EBIRD_BACKUP_STEPS}
            onGoToSettings={onGoToSettings}
          />
        ) : phase.tag === 'error' ? null : (
          <div role="status" aria-label="Loading saved eBird data" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Loader2 size={24} strokeWidth={2} className="spin" style={{ color: 'var(--sr-accent)' }} aria-hidden="true" />
          </div>
        )}
      </>
    )
  }

  const { observations, hasML, userId } = phase

  // ── Ready state ────────────────────────────────────────────────────────
  return (
    <div ref={rootRef} className="sr-sd-root" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Toolbar. .sr-ctl-row keeps the three switches at the same phone-tier size
          as the .sr-input-16 combobox directly beneath them (globals.css). Order:
          the merge control first, then the two reveal switches on the countability
          axis (countabilityCopy.ts). "Show escapees" always renders, whether or not
          Statistics has ever run the check: with an empty set it is a no-op, and a
          control that appeared after a Statistics visit would be a layout shift and
          a discoverability gap. The count is a polite live region (parity with the
          Multimedia count): its text changes only when the number does, so a press
          that hides nothing announces nothing. */}
      <div className="sr-ctl-row" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexShrink: 0, flexWrap: 'wrap' }}>
        <ToggleSwitch label="Show subspecies" checked={!mergeSubspecies} onChange={handleToggleMerge} />
        <ToggleSwitch label={SHOW_FORMS_TOGGLE_LABEL} checked={showSpuh} onChange={handleToggleSpuh} />
        <ToggleSwitch label={SHOW_ESCAPEES_TOGGLE_LABEL} checked={showEscapees} onChange={handleToggleEscapees} />
        <span aria-live="polite" style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
          {displaySpeciesList.length} species
        </span>
      </div>

      {/* Species selector — the shared searchable combobox (reference impl for it). */}
      <div style={{ marginBottom: 16, flexShrink: 0 }}>
        <SpeciesCombobox
          options={speciesComboOptions}
          value={selectedSpecies}
          onChange={selectSpecies}
          placeholder="Choose a species…"
          ariaLabel="Select species"
          size="md"
          className="sr-input-16"
        />
      </div>

      {/* The taxonomy tools row, directly below the selector and above the
          filter row: "Subspecies and forms" (FR-04) with "Splits/Lumps/Renames"
          beside it (taxonomic-splits-lumps FR-10). Merged mode only (FR-19,
          FR-24); ready state only by position in this branch (FR-23). The
          Splits/Lumps/Renames control also waits for its asset and is absent if it
          fails to load (FR-28). Each control's panel opens in the host below
          the row, at full width. */}
      {mergeSubspecies && (
        <div className="sr-taxtools">
          <div className="sr-taxtools-row">
            <SubspeciesExplorerControl
              entries={ssxEntries}
              selectedSpecies={selectedSpecies}
              onPick={pickExplorerSpecies}
              panelHost={taxToolsHost}
            />
            {history && historyIndex && (
              <SplitsLumpsControl
                entries={historyEntries}
                coverage={history.coverage}
                selectedSpecies={selectedSpecies}
                onPick={pickLineageSpecies}
                panelHost={taxToolsHost}
              />
            )}
            {/* Slashes and spuhs (spuh-and-slash-reports): third in the row,
                drawn once its record has loaded; absent if it fails (FR-11). */}
            {slashSpuhList && (
              <SlashSpuhControl
                list={slashSpuhList}
                selectedSpecies={selectedSpecies}
                onPick={pickSlashSpuh}
                panelHost={taxToolsHost}
              />
            )}
          </div>
          <div ref={setTaxToolsHost} />
        </div>
      )}

      {/* Filter controls row. .sr-ctl-row keeps the Clear filter button at the same
          phone-tier size as the .sr-input-16 county select and date inputs. */}
      {counties.length > 0 && (
        <div className="sr-ctl-row" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap', flexShrink: 0 }}>
          {/* Where & when (county-date-filter-mobile). Layout-transparent on
              desktop, so the county, the date range and Clear filter sit in this
              row exactly as before. On a phone the block takes the row's full
              width: county on top, the joined From / To pair, then Clear filter
              on a line of its own beneath them. */}
          <div className="sr-whenwhere">
            <div className="sr-whenwhere-county">
              <MapPin size={12} strokeWidth={2} style={{
                position: 'absolute', left: 7, color: countyFilter ? 'var(--sr-accent)' : 'var(--sr-text-muted)',
                pointerEvents: 'none', flexShrink: 0,
              }} />
              <select
                aria-label="County"
                value={countyFilter ?? ''}
                onChange={e => setCountyFilter(e.target.value || null)}
                className="sr-input-16"
                style={{
                  minHeight: '1.625rem', paddingLeft: 24, paddingRight: 22, borderRadius: 5,
                  border: countyFilter ? '1.5px solid var(--sr-accent-border-strong)' : '1.5px solid var(--sr-border)',
                  background: countyFilter ? 'var(--sr-accent-bg)' : 'var(--sr-surface)',
                  color: countyFilter ? 'var(--sr-accent)' : 'var(--sr-text-muted)',
                  fontSize: '0.75rem', fontWeight: 500, fontFamily: 'inherit',
                  cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none',
                }}
              >
                <option value="">All Counties</option>
                {counties.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 6, pointerEvents: 'none', color: countyFilter ? 'var(--sr-accent)' : 'var(--sr-text-muted)', fontSize: '0.5625rem' }}>▾</span>
            </div>

            <DateRangeFields
              register="species-detail"
              from={dateRange.from}
              to={dateRange.to}
              onFrom={from => setDateRange(prev => ({ ...prev, from }))}
              onTo={to => setDateRange(prev => ({ ...prev, to }))}
            />

            {hasLocationFilter && (
              <Button
                className="sr-whenwhere-tail"
                onClick={() => { setCountyFilter(null); setDateRange({ from: '', to: '' }) }}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '0.75rem', color: 'var(--sr-accent)', fontFamily: 'inherit',
                  padding: '0 2px', minHeight: 24, display: 'inline-flex', alignItems: 'center',
                  textDecoration: 'underline',
                }}
              >
                Clear filter
              </Button>
            )}
          </div>
        </div>
      )}

      {/* No species selected prompt */}
      {!selectedSpecies && (
        <SectionCard style={{ flex: 1 }}>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '56px 32px', textAlign: 'center',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'var(--sr-surface-subtle)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 14, color: 'var(--sr-border-medium)',
            }}>
              <Search size={22} strokeWidth={1.8} />
            </div>
            <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--sr-text-muted)' }}>
              Choose a species to see your history with it
            </div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--sr-text-muted)', marginTop: 4 }}>
              All statistics come from your loaded eBird backup.
            </div>
          </div>
        </SectionCard>
      )}

      {/* Species detail — shown when a species is selected. tabIndex -1: the
          focus target after a Slashes and spuhs pick (spuh-and-slash-reports
          FR-23); .sr-sd-detail only rounds its keyboard ring (globals.css). */}
      {selectedSpecies && (
        <div ref={detailRef} tabIndex={-1} className="sr-sd-detail" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Filter strip — appears above Summary card when filters active */}
          {hasLocationFilter && (() => {
            const parts: string[] = []
            if (countyFilter) parts.push(countyFilter)
            if (dateRange.from && dateRange.to) parts.push(`${formatDate(dateRange.from)} – ${formatDate(dateRange.to)}`)
            else if (dateRange.from) parts.push(`From ${formatDate(dateRange.from)}`)
            else if (dateRange.to) parts.push(`Through ${formatDate(dateRange.to)}`)
            parts.push(checklistFilterSummary(sightingsStats?.checklistCount ?? 0, baseChecklistCount))
            return (
              <div className="sr-action-row" style={{
                padding: '7px 14px',
                background: 'var(--sr-accent-bg)', borderRadius: 6,
                fontSize: '0.75rem', color: 'var(--sr-accent)',
              }}>
                <span className="sr-min0" style={{ fontWeight: 500 }}>{parts.join(' · ')}</span>
                <Button
                  onClick={() => { setCountyFilter(null); setDateRange({ from: '', to: '' }) }}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', color: 'var(--sr-accent)', fontFamily: 'inherit',
                    padding: 0, textDecoration: 'underline',
                  }}
                >
                  Clear filter
                </Button>
              </div>
            )
          })()}

          {sightingsStats && (<>
          {/* Summary card */}
          <SectionCard>
            {/* The Summary card's padded block. AllWhitePigeonFigure draws it, so
                the block keeps one owner as the figure comes and goes: with no
                counted report in view it is the block exactly as before (FR-15);
                with one, the row of this identity block and the figure, and the
                panel under it inside the card (all-white-pigeon-stat). */}
            <AllWhitePigeonFigure
              entries={allWhite}
              fresh={phase.tag === 'ready' && loadedEpoch === filesVersion}
              filtered={hasLocationFilter}
              isHotspot={isHotspot}
              surface="species-detail"
            >
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, color: 'var(--sr-text)', wordBreak: 'break-word' }}>
                  {selectedSpecies}
                </div>
                <div style={{ fontSize: '0.875rem', fontStyle: 'italic', color: 'var(--sr-text-muted)', marginTop: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, wordBreak: 'break-word' }}>
                  <span>{sciNameMap.get(selectedSpecies)}</span>
                  <SpeciesLinks speciesCode={speciesTaxonCode} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {/* Media indicator buttons */}
                {(['Photo', 'Audio', 'Video'] as MediaType[]).map(type => {
                  const Icon = type === 'Photo' ? Image : type === 'Audio' ? Mic : Video
                  const count = mediaCounts[type]
                  const state: 'unavailable' | 'has' | 'none' = !hasML ? 'unavailable' : count > 0 ? 'has' : 'none'
                  return (
                    <Button
                      key={type}
                      title={!hasML ? 'Load ML export in Settings for media data' : undefined}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        height: 28, padding: '0 10px', borderRadius: 6,
                        fontSize: '0.75rem', fontWeight: 500, fontFamily: 'inherit',
                        cursor: 'default', border: '1.5px solid',
                        ...(state === 'has' ? {
                          background: 'var(--sr-accent-bg)',
                          borderColor: 'var(--sr-accent-border)',
                          color: 'var(--sr-accent)',
                        } : {
                          background: 'var(--sr-surface-subtle)',
                          borderColor: 'var(--sr-border)',
                          color: 'var(--sr-text-muted)',
                        }),
                      }}
                    >
                      <Icon size={12} strokeWidth={2.2} />
                      {type}
                    </Button>
                  )
                })}

                {/* Breeding category pill */}
                {breedingPill && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    height: 28, padding: '0 10px', borderRadius: 6,
                    fontSize: '0.75rem', fontWeight: 600,
                    background: `rgba(var(--sr-tier-${breedingPill.tier}-rgb), 0.08)`,
                    border: `1px solid rgba(var(--sr-tier-${breedingPill.tier}-rgb), 0.2)`,
                    color: `var(--sr-tier-${breedingPill.tier}-fg)`,
                  }}>
                    <span style={{
                      width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                      background: TIER_COLORS[breedingPill.tier],
                    }} />
                    {breedingPill.category}
                  </span>
                )}
              </div>
            </AllWhitePigeonFigure>
          </SectionCard>

          {/* Sightings + Media two-column grid */}
          <div className="sr-two-col">

            {/* Sightings */}
            <SectionCard>
              <SectionHead icon={<Eye size={14} strokeWidth={2.2} />} title="Sightings" />
              <div style={{ padding: '16px 18px' }}>
                {(() => {
                  const frequencyPct = totalFilteredChecklists > 0
                    ? (sightingsStats.checklistCount / totalFilteredChecklists) * 100
                    : null
                  const frequencyDisplay = frequencyPct === null ? null
                    : frequencyPct < 1 ? '<1%'
                    : `${Math.round(frequencyPct)}%`
                  return (
                <div className="sr-grid-2" style={{ ['--sr-grid-gap' as string]: '12px' }}>
                  <div>
                    <StatLabel>Checklists</StatLabel>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, color: 'var(--sr-text)' }}>
                      {sightingsStats.checklistCount}
                    </div>
                  </div>
                  <div>
                    <StatLabel>Individuals</StatLabel>
                    {sightingsStats.totalIndividuals !== null ? (
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, color: 'var(--sr-text)' }}>
                        {sightingsStats.totalIndividuals}
                      </div>
                    ) : (
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--sr-text-muted)' }}>-</div>
                    )}
                  </div>
                  {frequencyDisplay !== null && (
                    <div style={{ borderLeft: '1.5px solid var(--sr-border-subtle)', paddingLeft: 12 }}>
                      <StatLabel>Frequency</StatLabel>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, color: 'var(--sr-accent)' }}>
                        {frequencyDisplay}
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 2 }}>of your checklists</div>
                      <div style={{
                        height: 3, borderRadius: 2, marginTop: 6,
                        background: 'var(--sr-border)',
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%', borderRadius: 2,
                          background: 'var(--sr-accent)',
                          width: `${Math.min(frequencyPct ?? 0, 100)}%`,
                        }} />
                      </div>
                    </div>
                  )}
                  <div style={{ gridColumn: '1 / -1' }}>
                    <StatLabel>Personal best</StatLabel>
                    {sightingsStats.bestObs ? (
                      <StatValueLink value={String(sightingsStats.bestCount)} submissionId={sightingsStats.bestObs.submissionId} />
                    ) : (
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--sr-text-muted)' }}>-</div>
                    )}
                  </div>
                  <div>
                    <StatLabel>First seen</StatLabel>
                    <StatValueLink
                      value={formatDate(sightingsStats.firstObs.date)}
                      submissionId={sightingsStats.firstObs.submissionId}
                      small
                    />
                  </div>
                  <div>
                    <StatLabel>Last seen</StatLabel>
                    <StatValueLink
                      value={formatDate(sightingsStats.lastObs.date)}
                      submissionId={sightingsStats.lastObs.submissionId}
                      small
                    />
                  </div>
                </div>
                  )
                })()}
              </div>
            </SectionCard>

            {/* Media Statistics */}
            <SectionCard>
              <SectionHead icon={<Image size={14} strokeWidth={2.2} />} title="Media" />
              <div style={{ padding: '16px 18px' }}>
                {!hasML ? (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: 'var(--sr-text-muted)' }}>
                    <span style={{ fontSize: '0.8125rem', lineHeight: 1.5 }}>
                      Load your ML export in Settings to see media statistics.
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(['Photo', 'Audio', 'Video'] as MediaType[]).map(type => {
                      const Icon = type === 'Photo' ? Image : type === 'Audio' ? Mic : Video
                      const count = mediaCounts[type]
                      const link = mlCatalogLink(type, mediaLinkTaxonCode, userId)
                      return (
                        <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 22, height: 22, borderRadius: 5, flexShrink: 0,
                            background: 'var(--sr-surface-subtle)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'var(--sr-text-muted)',
                          }}>
                            <Icon size={11} strokeWidth={2.2} />
                          </div>
                          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)', flex: 1 }}>{type}s</span>
                          {count > 0 ? (
                            <Link
                              href={link}
                              target="_blank"
                              rel="noreferrer"
                              onClick={e => openNewTabLink(e, link)}
                              aria-label={`${count} ${type.toLowerCase()} on the Macaulay Library (opens in a new tab)`}
                              style={{
                                fontSize: '0.84375rem', fontWeight: 600, color: 'var(--sr-accent)',
                                textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3,
                              }}
                              onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                              onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                            >
                              {count}
                              <ExternalLink size={10} strokeWidth={2.5} aria-hidden="true" />
                            </Link>
                          ) : (
                            <span style={{ fontSize: '0.84375rem', fontWeight: 500, color: 'var(--sr-text-muted)' }}>0</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          {/* First of Year, full width after the Sightings and Media row and
              before Subspecies and Forms (design-spec.md, OQ-03). Inside this
              fragment, so it renders in every body state the Sightings card
              does; it returns nothing when no in-scope date is well formed. */}
          <FirstOfYearSection rows={firstOfYear} dateRangeActive={!!dateRange.from || !!dateRange.to} />

          </>)}

          {/* Potential Slash Reports (spuh-and-slash-reports), its own card
              after the cards above and before Subspecies and Forms. Outside
              the Sightings fragment, so a filter that leaves the species no
              rows still shows its filtered line (FR-31); absent when no slash
              in the backup names the species (FR-32). */}
          {potentialSlash && (
            <PotentialSlashFigure figure={potentialSlash} onOpenSlash={pickSlashSpuh} />
          )}

          {/* Subspecies and Forms breakdown, immediately after the Sightings/
              Media row and before Graph Options (FR-18; full width because
              Sightings shares its grid row with Media). Merged mode only
              (FR-19), and NEVER silently absent for a selected species in that
              mode (FR-15): it renders in every body state, including a filter
              that leaves zero rows, where the Summary/Sightings cards above
              vanish (their own pre-existing behavior). */}
          {mergeSubspecies && (
            <SubspeciesBreakdownSection
              ref={breakdownRef}
              breakdown={speciesBreakdown}
              qualifies={(subspeciesIndex?.get(selectedSpecies)?.formCounts.size ?? 0) > 0}
              sightingsTotal={speciesObs.length}
              resetKey={`${selectedSpecies}|${countyFilter ?? ''}|${dateRange.from}|${dateRange.to}`}
            />
          )}

          {/* Splits/Lumps/Renames lineage (taxonomic-splits-lumps), immediately
              after Subspecies and Forms and before Graph Options (OQ-03), full
              width. Merged mode only, and never silently absent for a selected
              species there (FR-21): outside the Sightings fragment, so it
              renders in every body state. Counts cover the whole backup; a
              county or date filter only adds the one-line note (FR-09). */}
          {mergeSubspecies && history && historyIndex && (
            <SplitsLumpsSection
              ref={lineageRef}
              lineage={selectedLineage}
              events={historyIndex.events}
              selectedSpecies={selectedSpecies}
              coverage={history.coverage}
              filterActive={hasLocationFilter}
              onOpenSpecies={openSpeciesInTab}
            />
          )}

          {/* Graph Options */}
          {hasGraphData && (() => {
            const btnBase: React.CSSProperties = {
              padding: '5px 13px', border: 'none', borderRadius: 5, fontSize: '0.75rem',
              fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer',
            }
            const btnActive: React.CSSProperties = {
              ...btnBase, background: 'var(--sr-surface)', color: 'var(--sr-text)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            }
            const btnInactive: React.CSSProperties = {
              ...btnBase, background: 'transparent', color: 'var(--sr-text-muted)',
            }
            return (
              <SectionCard>
                <SectionHead icon={<SlidersHorizontal size={14} strokeWidth={2.2} />} title="Graph Options" />
                <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                  <div role="group" aria-label="Graph interval" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)', whiteSpace: 'nowrap' }}>
                      Interval
                    </span>
                    <div style={{ display: 'inline-flex', gap: 2, background: 'var(--sr-surface-subtle)', borderRadius: 7, padding: 2 }}>
                      {(['weekly', 'monthly', 'yearly'] as const).map(v => (
                        <Button key={v} aria-pressed={graphInterval === v} onClick={() => setGraphInterval(v)} style={graphInterval === v ? btnActive : btnInactive}>
                          {v === 'weekly' ? 'Weekly' : v === 'monthly' ? 'Monthly' : 'Yearly'}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div role="group" aria-label="Graph view mode" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)', whiteSpace: 'nowrap' }}>
                      View
                    </span>
                    <div style={{ display: 'inline-flex', gap: 2, background: 'var(--sr-surface-subtle)', borderRadius: 7, padding: 2 }}>
                      {(['per-period', 'cumulative'] as const).map(v => (
                        <Button key={v} aria-pressed={viewMode === v} onClick={() => setViewMode(v)} style={viewMode === v ? btnActive : btnInactive}>
                          {v === 'per-period' ? 'Per Period' : 'Cumulative'}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </SectionCard>
            )
          })()}

          {/* One-time mobile chart tip (phones only; renders only where the
              graphs do, directly above the first one) */}
          {hasGraphData && <ChartViewTip page="species-detail" />}

          {/* Sightings Over Time + Checklists Over Time + Media Over Time graphs */}
          <SightingsGraph data={graphResult.data} interval={graphResult.interval} viewMode={viewMode} hasML={hasML} />

          {/* Breeding Codes */}
          <SectionCard>
            <SectionHead icon={<Dna size={14} strokeWidth={2.2} />} title="Breeding Codes" />
            <div style={{ padding: breedingBreakdown.length ? '4px 18px' : '16px 18px' }}>
              {breedingBreakdown.length === 0 ? (
                <span style={{ fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>No breeding codes recorded.</span>
              ) : (
                breedingBreakdown.map(({ code, tier, label, count }, idx) => (
                  <div key={code} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '9px 0',
                    borderBottom: idx < breedingBreakdown.length - 1 ? '1px solid var(--sr-border-subtle)' : 'none',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: TIER_COLORS[tier] }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--sr-text)', minWidth: 28, fontFamily: 'inherit' }}>{code}</span>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--sr-text)', flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{label}</span>
                    <span style={{
                      fontSize: '0.75rem', fontWeight: 500, color: 'var(--sr-text-muted)',
                      background: 'var(--sr-surface-subtle)', padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap',
                    }}>
                      {count} {count === 1 ? 'time' : 'times'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </SectionCard>

          {/* Reported With */}
          {coOccurrence && (
            <SectionCard>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '14px 18px 12px',
                borderBottom: '1px solid var(--sr-border-subtle)',
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                  background: 'var(--sr-accent-bg)', color: 'var(--sr-accent)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Share2 size={14} strokeWidth={2.2} />
                </div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--sr-text)' }}>Reported With</span>
                {coOccurrence.type === 'results' && (
                  <span style={{ marginLeft: 'auto', fontSize: '0.6875rem', color: 'var(--sr-text-muted)' }}>
                    of {coOccurrence.totalChecklists} checklists
                  </span>
                )}
              </div>

              {coOccurrence.type === 'no-data' ? (
                <div style={{ padding: '16px 18px', fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>
                  No checklist data available.
                </div>
              ) : coOccurrence.results.length === 0 ? (
                <div style={{ padding: '16px 18px', fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>
                  No species met the minimum co-occurrence threshold.
                </div>
              ) : (() => {
                const maxPct = coOccurrence.results[0]?.pct ?? 1
                const visible = showAllCoOccurrence
                  ? coOccurrence.results
                  : coOccurrence.results.slice(0, 10)
                return (
                  <div style={{ padding: '0 18px' }}>
                    {/* Wide row layout (rank + name + 100px bar + rate + checklists ≈ 282px
                        of fixed cells) crushes the name column on phones; the wrapper
                        scrolls horizontally instead (house wideMode pattern). */}
                    <div className="sr-scroll-x">
                    {/* Column headers */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 10, minWidth: 320,
                      padding: '8px 0 6px', borderBottom: '1px solid var(--sr-border-subtle)', marginBottom: 2,
                    }}>
                      <span style={{ width: 20, flexShrink: 0 }} />
                      <span style={{ flex: 1, minWidth: 80, fontSize: '0.625rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)' }}>Species</span>
                      <span style={{ width: 100, flexShrink: 0 }} />
                      <span style={{ width: 38, textAlign: 'right' as const, flexShrink: 0, fontSize: '0.625rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)' }}>Rate</span>
                      <span style={{ width: 84, textAlign: 'right' as const, flexShrink: 0, fontSize: '0.625rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)' }}>Checklists</span>
                    </div>
                    {/* Rows */}
                    {visible.map((r, idx) => (
                      <div key={r.name} style={{
                        display: 'flex', alignItems: 'center', gap: 10, minWidth: 320,
                        padding: '9px 0',
                        borderBottom: idx < visible.length - 1 ? '1px solid var(--sr-border-subtle)' : 'none',
                      }}>
                        <span style={{ width: 20, textAlign: 'right' as const, fontSize: '0.6875rem', color: 'var(--sr-text-muted)', flexShrink: 0 }}>
                          {idx + 1}
                        </span>
                        <span style={{ flex: 1, minWidth: 80 }}>
                          <BirdName commonName={r.name} taxonCode={taxonCodeFor(r.name)} hasEntry onOpenSpecies={openSpeciesInTab} />
                        </span>
                        <div style={{ width: 100, height: 5, background: 'var(--sr-surface-subtle)', borderRadius: 3, flexShrink: 0, overflow: 'hidden' }}>
                          <div style={{ height: '100%', borderRadius: 3, background: 'var(--sr-accent)', opacity: 0.55, width: `${Math.round((r.pct / maxPct) * 100)}%` }} />
                        </div>
                        <span style={{ width: 38, textAlign: 'right' as const, fontSize: '0.8125rem', fontWeight: 600, color: 'var(--sr-accent)', flexShrink: 0 }}>
                          {r.pct}%
                        </span>
                        <span style={{ width: 84, textAlign: 'right' as const, fontSize: '0.6875rem', color: 'var(--sr-text-muted)', flexShrink: 0 }}>
                          {r.count} {r.count === 1 ? 'checklist' : 'checklists'}
                        </span>
                      </div>
                    ))}
                    </div>
                    {/* Expand / collapse */}
                    {coOccurrence.results.length > 10 && (
                      <Button
                        onClick={() => setShowAllCoOccurrence(prev => !prev)}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: '100%', padding: '10px 0 4px',
                          border: 'none', background: 'none',
                          fontSize: '0.75rem', fontWeight: 500, color: 'var(--sr-accent)',
                          fontFamily: 'inherit', cursor: 'pointer',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                      >
                        {showAllCoOccurrence
                          ? 'Show top 10'
                          : `Show all ${coOccurrence.results.length} species`}
                      </Button>
                    )}
                  </div>
                )
              })()}
            </SectionCard>
          )}

          {/* Top Locations */}
          <SectionCard>
            <SectionHead icon={<MapPin size={14} strokeWidth={2.2} />} title="Top Locations" />
            <div style={{ padding: locationsSorted.length ? '4px 18px' : '16px 18px' }}>
              {locationsSorted.length === 0 ? (
                <span style={{ fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>No location data found.</span>
              ) : (
                <>
                  {(showAllLocations ? locationsSorted : locationsSorted.slice(0, 10)).map(({ location, locationId, count }, idx) => {
                    const visibleCount = showAllLocations ? locationsSorted.length : Math.min(locationsSorted.length, 10)
                    return (
                      <div key={`${locationId || location}-${idx}`} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 0',
                        borderBottom: idx < visibleCount - 1 ? '1px solid var(--sr-border-subtle)' : 'none',
                      }}>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', minWidth: 22, flexShrink: 0, textAlign: 'right' }}>
                          {idx + 1}.
                        </span>
                        <HotspotLink
                          locId={locationId}
                          name={location}
                          isHotspot={isHotspot(locationId)}
                          truncate
                          style={{ fontSize: '0.8125rem', flex: 1 }}
                        />
                        <span style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {count} {count === 1 ? 'sighting' : 'sightings'}
                        </span>
                      </div>
                    )
                  })}

                  {locationsSorted.length > 10 && (
                    <Button
                      onClick={() => setShowAllLocations(prev => !prev)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        width: '100%', padding: '13px 18px',
                        border: 'none', borderTop: '1px solid var(--sr-border-subtle)',
                        background: 'var(--sr-surface-faint)',
                        fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-accent)',
                        fontFamily: 'inherit', cursor: 'pointer',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--sr-accent-bg)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'var(--sr-surface-faint)')}
                    >
                      <ChevronDown
                        size={13}
                        strokeWidth={2.5}
                        style={{ transform: showAllLocations ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
                      />
                      {showAllLocations ? 'Show top 10' : `Show all ${locationsSorted.length} locations`}
                    </Button>
                  )}
                </>
              )}
            </div>
          </SectionCard>

          {/* Sighting Locations Map */}
          {coordMarkers.length > 0 && (
            <SectionCard>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
                padding: '14px 18px 12px',
                borderBottom: '1px solid var(--sr-border-subtle)',
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                  background: 'var(--sr-accent-bg)', color: 'var(--sr-accent)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <MapPin size={14} strokeWidth={2.2} />
                </div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--sr-text)' }}>Sighting Locations</span>
                <div role="group" aria-label="Map display mode" style={{
                  marginLeft: 'auto', display: 'inline-flex', gap: 2,
                  background: 'var(--sr-surface-subtle)', borderRadius: 6, padding: 2,
                }}>
                  {(['pins', 'heatmap'] as const).map((mode) => (
                    <Button
                      key={mode}
                      aria-pressed={mapMode === mode}
                      onClick={() => setMapMode(mode)}
                      className="sr-touch-target"
                      style={{
                        padding: '4px 10px', border: 'none', borderRadius: 4, fontSize: '0.6875rem',
                        fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer',
                        background: mapMode === mode ? 'var(--sr-surface)' : 'transparent',
                        color: mapMode === mode ? 'var(--sr-text)' : 'var(--sr-text-muted)',
                        boxShadow: mapMode === mode ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {mode === 'pins' ? 'Pins' : 'Heatmap'}
                    </Button>
                  ))}
                </div>
                {/* Counties: the shipped boxed ToggleSwitch, off on mount and
                    session-scoped. It sits to the RIGHT of the Pins/Heatmap
                    group, which is the same rule Statistics follows: the
                    Counties switch lives in its section's header row. The
                    cluster keeps flex-wrap, so at 320px it drops to its own
                    line beneath the title rather than squeezing the group. */}
                <ToggleSwitch
                  label="Counties"
                  checked={countiesOn}
                  onChange={() => { void handleToggleCounties() }}
                  busy={countyLoading}
                />
              </div>
              {mapMode === 'heatmap' && (
                <div style={{ padding: '10px 18px', borderBottom: '1px solid var(--sr-border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--sr-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Heatmap Intensity</span>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{heatIntensity}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={heatIntensity}
                    onChange={e => setHeatIntensity(Number(e.target.value))}
                    aria-label="Heatmap intensity"
                    style={{ width: '100%', accentColor: 'var(--sr-accent)', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.625rem', color: 'var(--sr-text-muted)', marginTop: 2 }}>
                    <span>Tighter</span>
                    <span>Broader</span>
                  </div>
                </div>
              )}
              {/* On the phone tier the container is a STILL (map-scroll-on-
                  phones): the same live map, its body inert and taking no
                  pointer, so a swipe on it moves the page; a press on it opens
                  it in fullscreen, and so does the opener row under it, which
                  is the keyboard and screen-reader route (D-18). Above the tier
                  every one of these is absent and the map is HEAD's. */}
              <div
                ref={mapBoxRef}
                className={mapFs.hostClassName}
                role={mapFs.still ? 'img' : undefined}
                aria-label={mapFs.still ? STILL_NAMES.species : undefined}
                onClick={mapFs.still ? mapFs.open : undefined}
              >
                <div className="sr-map-still-body" inert={mapFs.still}>
                <MapFullscreenProvider value={mapFs}>
                {/* The Exit while the map has not drawn (D-38, M-1): the opener
                    opens the panel at once, before either branch's corner row
                    exists. Around BOTH branches, so it covers either. */}
                <MapExitStandIn compact={false}>
                {/* Pins mode: the shared SightingsMap owns the markers + popup +
                    its own MapBoundsFitter. Heatmap mode keeps its inline SnowMap
                    with the HeatmapLayer and a top-level MapBoundsFitter, so the
                    fitter runs in BOTH modes. */}
                {/* Pin Share note: Pins and Heatmap are TWO different <SnowMap>
                    mounts, not one map with a toggle, so the share pin has to be
                    wired into both or a user toggling the mode silently loses the
                    feature (FR-01 / QA-01). Both branches also pass
                    `selectedSpecies` as the pin's reset key: this map keeps its
                    JSX position across a species change, so nothing unmounts and
                    a stale pin would otherwise survive (FR-09 / QA-16). Two
                    branches, two fixes, and a test for each — a single combined
                    test would pass on a half-fix. */}
                {mapMode === 'pins' ? (
                  <SightingsMap
                    markers={coordMarkers}
                    switcher
                    compact={false}
                    sharePinResetKey={selectedSpecies}
                    countyData={countyData}
                    countyShade={countiesOn}
                    countyAggregates={countyAggregates}
                    countyTiers={countyTiers}
                    countyUseTextures={countyUseTextures}
                    speciesContext={speciesContext}
                    isPublicHotspot={isHotspot}
                  />
                ) : (
                  <SnowMap
                    initialViewState={{ longitude: uniqueCoords[0]?.[1] ?? 0, latitude: uniqueCoords[0]?.[0] ?? 0, zoom: 5 }}
                    style={{ height: '100%', width: '100%' }}
                    switcher
                    scrollZoom={false}
                    // Heatmap-mode branch of the same page-embedded Sighting
                    // Locations map — parity with the pins-mode SightingsMap:
                    // two-finger pan on touch so a thumb-scroll moves the page.
                    cooperativeGestures
                  >
                    {/* Two mounts, two wirings (FR-07). The heat layer is
                        re-ordered UNDER the county fill and dimmed while shading
                        is on, so the tier colors read on top; with Counties off
                        both props are absent and the layer is byte-identical. */}
                    <HeatmapLayer
                      points={heatPoints}
                      intensity={heatIntensity}
                      belowFillId={countyShadeOn ? 'sr-county-fill' : undefined}
                      opacity={countyShadeOn ? SHADED_PIN_OPACITY : undefined}
                    />
                    {countyData && (
                      <>
                        <CountyLayer
                          data={countyData}
                          shade={countiesOn}
                          aggregates={countyAggregates}
                          tiers={countyTiers}
                          metric="records"
                          useTextures={countyUseTextures}
                          speciesContext={speciesContext}
                          isPublicHotspot={isHotspot}
                        />
                        <BasemapDesaturation active={countyShadeOn} />
                      </>
                    )}
                    <MapBoundsFitter coordinates={uniqueCoords} />
                    {/* The corner row (share drop button, then fullscreen
                        toggle). Both branches mount it, or a user switching
                        modes silently loses the feature — the exact trap the
                        share-pin build hit and fixed on this same pair. */}
                    <MapCornerControls compact={false} share fsOnly={false} sharePinResetKey={selectedSpecies} />
                  </SnowMap>
                )}
                </MapExitStandIn>
                </MapFullscreenProvider>
                </div>
              </div>
              {/* The map runs edge to edge in this card, so the row takes the
                  card's own 18px side gutter. */}
              <FsOpenRow fs={mapFs} label={OPEN_MAP_LABEL} note={OPEN_MAP_NOTE} inset />

              {/* The shading panel, beneath the map. Everything that changes how
                  the shading paints lives here, in the Map Explorer's order
                  (metric, textures, legend) — minus the metric, which per
                  species would offer one useful option and one meaningless one
                  (OQ-04). */}
              <div style={{ padding: '0 18px 14px' }}>
                <CountyShadingPanel
                  open={countiesOn}
                  metric="records"
                  useTextures={countyUseTextures}
                  onToggleTextures={() => setCountyUseTextures(v => !v)}
                  tiers={countyTiers}
                  legendTitle={selectedSpecies ? speciesLegendTitle(selectedSpecies) : undefined}
                  hint={SPECIES_SHADING_HINT}
                  emptyNote={selectedSpecies ? speciesEmptyNote(selectedSpecies) : ''}
                />
              </div>
            </SectionCard>
          )}

          {/* Comments */}
          <SectionCard>
            <SectionHead icon={<MessageSquare size={14} strokeWidth={2.2} />} title="Comments" />

            {/* Controls */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
              padding: '12px 18px', borderBottom: '1px solid var(--sr-border-subtle)',
              background: 'var(--sr-surface-faint)',
            }}>
              {/* Keyword filter */}
              <div style={{ position: 'relative', flex: 1, minWidth: 160 }}>
                <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--sr-text-muted)', pointerEvents: 'none' }}>
                  <Search size={12} strokeWidth={2.5} />
                </span>
                <input
                  type="text"
                  value={commentFilter}
                  onChange={e => setCommentFilter(e.target.value)}
                  placeholder="Filter comments…"
                  aria-label="Filter comments"
                  style={{
                    width: '100%', height: 32, padding: '0 10px 0 30px',
                    border: '1.5px solid var(--sr-border)', borderRadius: 6,
                    fontSize: '0.8125rem', fontFamily: 'inherit', color: 'var(--sr-text)',
                    background: 'var(--sr-surface)',
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = 'var(--sr-accent)')}
                  onBlur={e => (e.currentTarget.style.borderColor = 'var(--sr-border)')}
                />
              </div>

              {/* Sort toggle */}
              <div className="sr-segbar" style={{ flexShrink: 0 }} role="group" aria-label="Sort order">
                {(['newest', 'oldest'] as const).map(dir => (
                  <Button
                    key={dir}
                    className="sr-segbar-btn"
                    onClick={() => setCommentSort(dir)}
                    aria-pressed={commentSort === dir}
                  >
                    {dir === 'newest' ? 'Newest' : 'Oldest'}
                  </Button>
                ))}
              </div>

              <span style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', fontWeight: 500, flexShrink: 0 }}>
                {allComments.length} {allComments.length === 1 ? 'comment' : 'comments'}
              </span>
            </div>

            {/* Comment rows */}
            {allComments.length === 0 ? (
              <div style={{ padding: '16px 18px', fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>
                {commentFilter.trim()
                  ? 'No comments match this filter.'
                  : 'No species comments found.'}
              </div>
            ) : (
              <>
                {(showAllComments ? allComments : allComments.slice(0, COMMENTS_PAGE)).map((o, idx, arr) => (
                  <div
                    key={`${o.submissionId}-${idx}`}
                    style={{
                      padding: '14px 18px',
                      borderBottom: idx < arr.length - 1 ? '1px solid var(--sr-border-subtle)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, flexWrap: 'wrap' }}>
                      <ChecklistLink
                        submissionId={o.submissionId}
                        label={formatDate(o.date)}
                        style={{ fontSize: '0.75rem', fontWeight: 600 }}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--sr-gray-300)' }}>·</span>
                      <HotspotLink
                        locId={o.locationId}
                        name={o.location}
                        isHotspot={isHotspot(o.locationId)}
                        className="sr-wrap-anywhere"
                        style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}
                      />
                    </div>
                    <div className="sr-wrap-anywhere" style={{ fontSize: '0.84375rem', color: 'var(--sr-text)', lineHeight: 1.55 }}>
                      {o.speciesComments}
                    </div>
                  </div>
                ))}

                {allComments.length > COMMENTS_PAGE && (
                  <Button
                    onClick={() => setShowAllComments(prev => !prev)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      width: '100%', padding: '13px 18px',
                      border: 'none', borderTop: '1px solid var(--sr-border-subtle)',
                      background: 'var(--sr-surface-faint)',
                      fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-accent)',
                      fontFamily: 'inherit', cursor: 'pointer',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--sr-accent-bg)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'var(--sr-surface-faint)')}
                  >
                    <ChevronDown
                      size={13}
                      strokeWidth={2.5}
                      style={{ transform: showAllComments ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
                    />
                    {showAllComments ? 'Show fewer' : `Show all ${allComments.length} comments`}
                  </Button>
                )}
              </>
            )}
          </SectionCard>

          {/* Weather — after Comments, above Named Individuals: it closes the run
              of sections built from the bird's own records, and the two below it
              are about something else. */}
          {exportWeather && (
            <Suspense fallback={null}>
              <SpeciesWeatherCard
                stats={exportWeather.stats}
                ownChecklists={exportWeather.ownChecklists}
                selectedSpecies={selectedSpecies}
                sciName={sciNameMap.get(selectedSpecies)}
                taxonCode={taxonCodeFor(selectedSpecies)}
                filtersActive={hasLocationFilter}
                onGoToWeather={onGoToWeather}
              />
            </Suspense>
          )}

          {/* Named Individuals — birds named in this species' comments via [name:…] */}
          {namedIndividuals.length > 0 && (
            <SectionCard>
              <SectionHead icon={<Tag size={14} strokeWidth={2.2} />} title="Named Individuals" />
              <div style={{ padding: '16px 18px' }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>
                  Individuals you've named in this species' checklist comments with a <code style={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.6875rem', color: 'var(--sr-text)' }}>[name:…]</code> tag. The full cross-species list is on the Named Birds tab.
                </p>
                <NamedBirdsTable birds={namedIndividuals} showSpecies={false} embedAllowed={embedAllowed} />
              </div>
            </SectionCard>
          )}

          {/* Recent Media — at bottom, only when ML is loaded and species has ≥1 catalog item */}
          {hasML && (['Photo', 'Audio', 'Video'] as MediaType[]).some(t => recentMediaIds[t] !== null) && (
            <SectionCard>
              <SectionHead icon={<Play size={14} strokeWidth={2.2} />} title="Recent Media" />
              <div style={{ padding: '16px 18px' }}>
                <div className="sr-media-grid">
                  {(['Photo', 'Audio', 'Video'] as MediaType[]).map(type => {
                    const id = recentMediaIds[type]
                    if (!id) return null
                    const row = mediaRowById.get(id)
                    return <RecentMediaEmbed key={type} id={id} type={type} species={selectedSpecies} date={row?.date} checklistId={row?.checklistId} embedAllowed={embedAllowed} />
                  })}
                </div>
              </div>
            </SectionCard>
          )}

        </div>
      )}

      {/* Suppress unused-variable warning for observations */}
      <span style={{ display: 'none' }}>{observations.length}</span>
    </div>
  )
}

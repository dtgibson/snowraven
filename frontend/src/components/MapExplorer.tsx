import { Button } from './ui/Button'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
// LocateFixed (a ring, a centre dot, four cardinal ticks) replaces Navigation on
// BOTH controls that centre this map — the sidebar button below and the new map
// FAB. Two reasons, and the swap is deliberately a two-site edit so the two
// controls doing the same job keep the same face (FR-18):
//   * Navigation's dominant mass is a triangle, and so is the share pin's new
//     FlagTriangleRight. Side by side at 17px in the FAB cluster the only thing
//     separating them would be a hairline staff, which reproduces the exact
//     confusion this feature exists to fix.
//   * Navigation is the turn-by-turn/heading glyph everywhere else. It says "go
//     there", not "centre on me".
// Settings.tsx and WeatherForecastPanel.tsx deliberately KEEP Navigation: those
// set a persisted default and run a weather lookup, on other tabs, and never
// appear beside this cluster. Not an oversight.
import { AlertCircle, Binoculars, Camera, ChevronDown, Crosshair, Filter, Info, Loader2, LocateFixed, Maximize2, Minimize2, MapPin, Search, X } from 'lucide-react'
import { SetupRequired } from './SetupRequired'
import { AddressSearch } from './AddressSearch'
import { TabLoadErrorAlert } from './ui/TabLoadErrorAlert'
import { DateRangeFields } from './ui/DateRangeFields'
import { EBIRD_BACKUP_STEPS, EBIRD_BACKUP_LOAD_ERROR } from './setupCopy'
import { loadEbirdObservations } from '../lib/observationsCache'
import { loadMLExport } from '../lib/mlExportCache'
import { useFilesEpoch } from '../lib/useFilesEpoch'
import type { MLExportRow } from '../lib/parseMLExport'
import { observationMediaFormats, matchesMediaFilter } from '../lib/observationMedia'
import type { MediaFilter } from '../lib/observationMedia'
import type { ObservationEntry } from '../types'
import { BREEDING_CODES } from '../lib/breedingCodes'
import { transport, TransportError } from '../lib/transport'
import { classifyLiveError, formatLoadedTime, OFFLINE_MESSAGE_SHORT, type LiveErrorKind } from '../lib/offlineMessage'
import { OfflineMessage } from './OfflineMessage'
import { storage } from '../lib/storage'
import { useIsPhone } from '../lib/useIsPhone'
import { usePanelOnFloor } from '../lib/mapPanelChrome'
import { OPEN_MAP_LABEL, OPEN_MAP_NOTE, STILL_NAMES } from '../lib/mapStillCopy'
import { FsOpenRow } from './ui/FsOpenRow'
import { StillCredits } from './map/StillCredits'
import { mapContentClass, mobileMapFullscreen } from '../lib/mapFullscreen'
import { showLocationControls } from '../lib/platformGates'
import { focusablesIn, useFocusTrap } from '../lib/useFocusTrap'
import { getCurrentLocation, describeLocationError } from '../lib/location'
import type { LocationError } from '../lib/location'
import { geoErrorReducer, GEO_ERROR_NONE } from '../lib/geoErrorState'
import { deriveSearchArea, shouldOfferSearchArea, RUNGS, type SearchRecord } from '../lib/searchArea'
import { useSearchControlFit } from '../lib/useSearchControlFit'
import {
  searchOutcomeReducer, searchOutcomeMessage, searchAreaSearchedLabel,
  SEARCH_OUTCOME_NONE, SEARCH_OUTCOME_DISMISS_MS, SEARCH_AREA_LABEL, SEARCH_AREA_TEXT,
} from '../lib/searchOutcomeState'
import { SearchedAreaLayer } from './map/SearchedAreaLayer'
import { SnowMap } from './SnowMap'
import { AtlasLayer } from './AtlasLayer'
import type { AtlasData } from '../lib/atlasBlocks'
import { buildBreedingByBlock } from '../lib/atlasBreeding'
import { CountyLayer } from './map/CountyLayer'
import type { CountyFC } from '../lib/countyBoundaries'
import { buildCountyAggregates, computeCountyTiers, nonZeroMetricValues, COUNTY_METRIC_META, COUNTY_CLASS_COUNT } from '../lib/countyShading'
import { buildCountyCompletenessLocal, type CountyShadeMetric } from '../lib/countyCompleteness'
import { useCountyCompleteness, EBIRD_NO_KEY_MESSAGE } from '../lib/useCountyCompleteness'
import type { CountyTier } from '../lib/countyTextures'
import { nextShadingState } from '../lib/shadingExclusion'
import { computeChecklists, filterObservations } from '../lib/birdingStats'
import { useHotspotSet } from '../lib/useHotspotSet'
import { HEAT_INTENSITY_DEFAULT } from '../lib/heat'
import { isNonCountableForm, normalizeSpeciesName, withNormalizedParents } from '../lib/speciesUtils'
import { NO_COUNTED_SIGHTING_NOTE } from '../lib/exoticCopy'
import { markersInView, pointNeedsPan, MARKER_LIST_CAP, type MarkerBounds } from '../lib/markersInView'
import { formatDate } from '../lib/formatDate'
import { BirdName } from './BirdName'
import { HotspotLink } from './HotspotLink'
import type {
  ViewMode, CenterViewMode, DisplayMode, PointSize, MapPhase, BreedingFilter,
  HotspotPin, TargetPin, DisplayTargetPin, LocationGroup, NearbyLiferLocation,
} from '../lib/mapExplorerTypes'
import {
  buildHotspotPersonalStats, computeHotspotTiers, hotspotReading, readingSpriteKey,
  hotspotLegendModel, hotspotPopupModeLine, hotspotListValue,
  type HotspotColorMode, type ActivityWindow, type HotspotReading,
} from '../lib/hotspotColorModes'
import { useHotspotActivity } from '../lib/useHotspotActivity'
import { HotspotModeControl } from './map/HotspotModeControl'
import {
  distanceMiles, recencyTier, tierColors, radiusToZoom,
  MEDIA_ICONS, TEARDROP_HTML, SELECT_STYLE,
} from '../lib/mapExplorerFormat'
import { MAP_VIEW_MODE_ORDER } from '../lib/mapViewModes'
import { SegControl, SidebarLabel, InViewMarkerList, KeyNotice, TierHatchSwatch, CountyDensitySwatch, CountyCompletenessLegend, HotspotModeMiniPin, HotspotModeDot, HotspotTierBadge, type HotspotModeMiniVariant } from './map/MapSidebarUI'
import { SpeciesCombobox, type SpeciesComboboxOption } from './SpeciesCombobox'
import { TargetSpeciesList } from './map/TargetSpeciesList'
import { MapEffects, BoundsTracker, DetectedLocationPin, CenterPinDropper, CenterPin } from './map/MapControls'
import { SharePin } from './map/SharePin'
import { SharePopup } from './map/SharePopup'
import { SightingMarkers } from './map/SightingMarkers'
import { BasemapDesaturation } from './map/BasemapDesaturation'
import { HotspotMarkers } from './map/HotspotMarkers'
import { TargetMarkers } from './map/TargetMarkers'
import { NearbyLiferMarkers, type MarkerMode } from './map/NearbyLiferMarkers'
import { buildNearbyLifers, isWithinWindow } from '../lib/nearbyLifers'
import { WIDGET_RADIUS_MI, type LinkMedia } from '../lib/links/deepLink'
import type { PendingLink } from '../lib/links/linkRequest'
import {
  boundedLocation, focusAbsentStatement, focusLifers, focusPillLabel, focusPillText, focusTargets,
  LANDING_LOCATION_BOUND_MS, landingText, nameForCode, type LinkFocus,
} from '../lib/links/linkFocus'
import type { BirdRef } from '../lib/links/deepLink'
import { readDefaultLocation } from '../lib/widgets/widgetHandover'
import { useProvenanceLookup } from '../lib/useProvenanceLookup'

// ── The filters sidebar's focus-trap options ─────────────────────────────────
//
// MODULE SCOPE ON PURPOSE, and the reason is the FUNCTION, not the object.
// `useFocusTrap` destructures its options and puts `filter` — a function — in the
// effect's dependency array; the options object itself is never a dependency. So
// an inline arrow would be a fresh identity on every render of this very large
// component and would tear down and re-arm the trap's two document listeners each
// time (measured: 12 listener adds / 10 removes, against 2 / 0 for a module
// constant). `SIDEBAR_TRAP` is hoisted alongside `SIDEBAR_VISIBLE` because it
// holds that function, not because a fresh object literal would re-arm anything —
// it would not, and a call site that needs a DYNAMIC option can pass a fresh
// literal freely rather than reaching for a `useMemo` whose incomplete dep list
// would freeze the option at its first value.
//
// SIDEBAR_VISIBLE is the sidebar's shipped visibility filter, unchanged and
// layered ON the shared selector rather than replacing it: `focusablesIn` says
// what COUNTS as focusable (one copy, lib/useFocusTrap.ts), this says which of
// those the user can actually reach right now. `offsetParent` rejects a control
// in a `display: none` region; `closest('[inert]')` rejects one inside a
// CSS-collapsed disclosure, which is clipped rather than unmounted and which no
// selector can see (see .claude/rules/ui.md's `inert` rule). jsdom implements
// neither layout nor `offsetParent` — it is null on every element — so a test
// that needs a non-empty list here has to supply that primitive itself. Exported
// for exactly that: MapExplorerSidebarTrap.test.tsx measures the shipped
// predicate rather than a copy of it, which is the whole point of this build.
export const SIDEBAR_VISIBLE = (el: HTMLElement): boolean =>
  el.offsetParent !== null && !el.closest('[inert]')

const SIDEBAR_TRAP = { containOutsideFocus: true, filter: SIDEBAR_VISIBLE } as const

interface MapExplorerProps {
  onGoToSettings: () => void
  onNavigateToMediaList: () => void
  keysVersion?: number
  /** True when the map occupies the full viewport (mobile fullscreen). */
  isFullscreen?: boolean
  /** Toggle mobile fullscreen. When absent, the fullscreen button is hidden. */
  onToggleFullscreen?: () => void
  /** Navigate to + select a species on the Species Detail tab. */
  onOpenSpecies?: (commonName: string) => void
  /** A home-screen widget tap (ios-lifer-widgets FR-36): the view, window and
   *  media to apply, then a search from the current location. */
  linkRequest?: PendingLink
  /** Called once a link request has been applied (or can go no further). */
  onLinkRequestApplied?: (id: number) => void
}

// ── Constants ──────────────────────────────────────────────────────────────────

const POSSIBLE_CODES  = new Set(BREEDING_CODES.filter(d => d.tier === 1).map(d => d.code))
const PROBABLE_CODES  = new Set(BREEDING_CODES.filter(d => d.tier === 2 || d.tier === 3).map(d => d.code))
const CONFIRMED_CODES = new Set(BREEDING_CODES.filter(d => d.tier === 4).map(d => d.code))

// Shared "Time Range" filter — used by both Media Targets and Nearby Lifers so
// the two panels stay consistent. 'all' = the full 30-day fetch window.
type TimeWindow = 'day' | 'week' | 'all'
const TIME_WINDOW_OPTS = [
  { value: 'day',  label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'all',  label: '30 days' },
]
const WINDOW_DAYS: Record<TimeWindow, number> = { day: 1, week: 7, all: 30 }

// Session-stable "now" for the recency windows — computed once at module load,
// not during render (calling Date.now() inside a memo trips react-hooks/purity).
const SESSION_NOW_MS = Date.now()

// The widget's media value -> the in-app Filter by Type chips (FR-52). Each
// single type is its one chip; the widget's Any lands on the chip row the app
// labels All (no chip selected). Exact in every setting: the in-app chips AND
// over `missingTypes`, and one chip is one type.
const LINK_MEDIA_CHIPS: Record<LinkMedia, ('Photo' | 'Audio' | 'Video')[]> = {
  photo: ['Photo'], audio: ['Audio'], video: ['Video'], any: [],
}

/** Stable empty reference for the passive provenance read before data loads. */
const EMPTY_OBSERVATIONS: ObservationEntry[] = []

/** Stable empty reference for the activity controller while no hotspot search
 *  exists (a fresh array per render would re-trigger its pass effect). */
const EMPTY_HOTSPOT_PINS: HotspotPin[] = []

/** reading.state → the legend/list mini variant (zero and quiet share the
 *  hollow drawing by design — one semantic answer, distinct wording). */
function miniVariantFor(reading: HotspotReading): HotspotModeMiniVariant | null {
  switch (reading.state) {
    case 'ramp': return 'ramp'
    case 'zero':
    case 'quiet': return 'hollow'
    case 'noData': return 'nodata'
    case 'unanswered': return 'unanswered'
    case 'personal': return 'personal'
    default: return null
  }
}

// A classified overlay error — the kind drives the OfflineMessage icon + token
// palette + role so offline / no-key / server-error get three distinct, more-
// than-color treatments (FR-35/NFR-09); a plain validation error is kind 'error'.
type OverlayError = { kind: LiveErrorKind; message: string }

// Classify a live nearby-overlay (hotspots / sightings / lifers) fetch failure
// into one of the three distinct treatments (FR-35/FR-38):
//   • offline (connection-level)        → the honest "you're offline" line
//   • no-key (eBird 401 / message text) → "eBird API key not configured…"
//   • other HTTP/server error           → the surface's detail or generic fallback
// These overlays have NO replay path (FR-38), so offline always shows the
// offline message. Mirrors the existing inline status/detail extraction.
function classifyOverlayError(err: unknown, fallback: string): OverlayError {
  // Offline first — a connection-level rejection carries no HTTP status. (On web/
  // Pi + online this surfaces the backend-down copy via classifyLiveError, FR-39a.)
  const classified = classifyLiveError(err, { offlineMessage: OFFLINE_MESSAGE_SHORT, errorMessage: fallback })
  if (classified.kind === 'offline') return classified
  const e = err as { status?: number; detail?: string }
  const status = err instanceof TransportError ? err.status : e.status
  const detail = err instanceof TransportError ? err.detail : (e.detail ?? (err instanceof Error ? err.message : undefined))
  // The overlays hit eBird directly, so a 401 is specifically a missing eBird key.
  if (status === 401) return { kind: 'no-key', message: 'eBird API key not configured. Add it in Settings.' }
  return { kind: 'error', message: detail ?? fallback }
}

// A plain validation message (bad lat/lng, nothing selected) is an alert-level error.
function validationError(message: string): OverlayError {
  return { kind: 'error', message }
}

// ── Sub-components ─────────────────────────────────────────────────────────────
// The place-name search is the shared `components/AddressSearch.tsx` (lifted out
// of this file so the Targets tab's measuring-point chooser runs the same one).

// ── Main component ─────────────────────────────────────────────────────────────

export function MapExplorer({ onGoToSettings, onNavigateToMediaList, keysVersion, isFullscreen, onToggleFullscreen, onOpenSpecies, linkRequest, onLinkRequestApplied }: MapExplorerProps) {
  const [phase, setPhase] = useState<MapPhase>({ tag: 'loading-saved' })
  const [viewMode, setViewMode] = useState<ViewMode>('sightings')
  const [displayMode, setDisplayMode] = useState<DisplayMode>('pins')
  // Session-only Pins-mode point sizing (Normal / Small / Off) — mirrors
  // displayMode: plain useState, NOT the storage seam, so it resets on relaunch.
  const [pointSize, setPointSize] = useState<PointSize>('normal')
  const [heatIntensity, setHeatIntensity] = useState(HEAT_INTENSITY_DEFAULT)

  const sidebarRef = useRef<HTMLDivElement>(null)
  const filtersButtonRef = useRef<HTMLButtonElement>(null)

  // ── Pin Share ───────────────────────────────────────────────────────────────
  // Surface A (My Sightings) mounts <SharePin>, whose drop button is portaled
  // into the SHIPPED FAB cluster. The cluster is rendered outside <SnowMap>, so
  // the target element travels as state; while the mobile filters overlay has
  // unmounted the cluster this is null and SharePin simply renders no button.
  const [fabSlot, setFabSlot] = useState<HTMLDivElement | null>(null)
  // Surface B: the copy popup hangs off the EXISTING search-center pin. Set only
  // by an explicit press, on the pin itself or on the centre-share FAB that
  // uniform-map-fabs added as a second route to the same popup — `applyCenter`
  // never touches it, so a drop-to-search stays visually identical to today
  // (FR-16). That guarantee needs the cleared-centre adjustment further down to
  // hold: a latched flag would have the drop re-open a popup nobody pressed for.
  const [centerShareOpen, setCenterShareOpen] = useState(false)
  const centerPinButtonRef = useRef<HTMLButtonElement>(null)
  const centerShareFabRef = useRef<HTMLButtonElement>(null)
  // Where focus goes when the popup closes. SharePin's openerRef shape, needed
  // here as of uniform-map-fabs because the popup now has TWO openers (the pin
  // and the centre-share FAB) — this used to focus the pin unconditionally,
  // which would send focus to the wrong control after a FAB-opened popup closed.
  // The FAB also re-points it at ITSELF when it is the control doing the closing,
  // so a press never moves focus off the button the user just pressed.
  const centerShareOpenerRef = useRef<HTMLElement | null>(null)
  const restoreCenterPinFocusRef = useRef(false)
  const closeCenterShare = useCallback(() => {
    setCenterShareOpen(false)
    restoreCenterPinFocusRef.current = true
  }, [])
  // Focus returns to the opener AFTER the close render commits, the same
  // flag-ref-in-effect shape closeSidebar uses below.
  useEffect(() => {
    if (centerShareOpen || !restoreCenterPinFocusRef.current) return
    restoreCenterPinFocusRef.current = false
    const opener = centerShareOpenerRef.current
    centerShareOpenerRef.current = null
    if (opener?.isConnected) { opener.focus(); return }
    // The map canvas (SharePin's fallback) is unreachable from here — it lives
    // inside <SnowMap> — so fall back to whichever of the two openers is still
    // on screen rather than dropping the keyboard user on <body>.
    ;(centerPinButtonRef.current ?? centerShareFabRef.current)?.focus()
  }, [centerShareOpen])
  // FR-18 — a view-mode change closes the copy popup outright, so stale open
  // state cannot re-appear when the user comes back to a center view. React's
  // "adjusting state when a prop changes" pattern (a bare setState during
  // render), not an effect: an effect here is a cascading render and is what
  // react-hooks/set-state-in-effect rejects.
  const [shareViewMode, setShareViewMode] = useState(viewMode)
  if (shareViewMode !== viewMode) {
    setShareViewMode(viewMode)
    setCenterShareOpen(false)
  }

  // My Sightings filters
  const [filterOpen, setFilterOpen]         = useState(true)
  // True once the filter panel's grid-rows OPEN transition has finished. While
  // true (and the panel is open) the panel's clip wrapper releases overflow so
  // the Species picker's listbox can paint past the panel's bottom edge; it
  // clears on EVERY toggle so a closing panel re-clips instantly and an opening
  // one stays clipped until its transitionend. Starts true because the panel
  // mounts open with no transition to wait for.
  const [panelSettled, setPanelSettled]     = useState(true)
  // Per-panel collapsed state for the "… in view" lists (session-only, like
  // filterOpen and the Counties-in-view disclosure). Absent key = expanded.
  const [inviewCollapsed, setInviewCollapsed] = useState<Record<string, boolean>>({})
  const toggleInview = (key: string) => setInviewCollapsed(m => ({ ...m, [key]: !m[key] }))
  const [speciesFilter, setSpeciesFilter]   = useState('')
  const [dateFrom, setDateFrom]             = useState('')
  const [dateTo, setDateTo]                 = useState('')
  const [countyFilter, setCountyFilter]     = useState('')
  const [breedingFilter, setBreedingFilter] = useState<BreedingFilter>('all')
  const [mediaFilter, setMediaFilter]       = useState<MediaFilter>('any')

  // Shared center point (hotspots + targets)
  const [lat, setLat]         = useState('')
  const [lng, setLng]         = useState('')
  const [radius, setRadius]   = useState(5)
  // The location-failure text plus its announcement sequence. See
  // lib/geoErrorState.ts for why this is a reducer (dispatch is stable AND
  // recognized as stable by exhaustive-deps, so handleUseMyLocation keeps both
  // its call sites and its dependency array byte-identical — QA-03).
  const [geo, setGeoError] = useReducer(geoErrorReducer, GEO_ERROR_NONE)
  const geoError = geo.text
  const [isLocating, setIsLocating] = useState(false)

  // Hotspot state
  const [hotspotPins, setHotspotPins]         = useState<HotspotPin[] | null>(null)
  const [hotspotsLoading, setHotspotsLoading] = useState(false)
  const [hotspotsError, setHotspotsError]     = useState<OverlayError | null>(null)
  const [legendVisible, setLegendVisible]     = useState(false)
  const [hiddenKinds, setHiddenKinds]         = useState<Set<HotspotPin['kind']>>(new Set())

  // Hotspot color modes (color-coded-hotspots) — session-only plain useState
  // (FR-02/NFR-08, the Point Size convention): survives tab switches because
  // the tab stays mounted, resets on relaunch, never the storage seam.
  const [hotspotColorMode, setHotspotColorMode] = useState<HotspotColorMode>('default')
  const [activityWindow, setActivityWindow]     = useState<ActivityWindow>(7)
  // True after a Week ↔ 30 days flip within the current result set — drives
  // the zero-request confirmation sentence; reset on a mode change and on a
  // new result set (the render-adjustment below).
  const [hotspotWindowFlipped, setHotspotWindowFlipped] = useState(false)
  // Use Tier Rings (colorblind-accessible-hotspot-pins): the opt-in structural
  // cue on ramp pins. PERSISTED through the storage seam (key
  // 'hotspotTierRings', default off) — a deliberate, user-approved deviation
  // from the session-only county/atlas Use-Textures precedent: a vision-linked
  // accessibility preference must not be re-enabled every launch (pipeline
  // decisions.md). Never localStorage (the desktop relaunch rule).
  const [hotspotTierRings, setHotspotTierRings] = useState(false)
  // React's "adjusting state when a prop changes" pattern (a bare setState
  // during render — the shareViewMode shape above): a NEW result set clears
  // the flip flag so a stale confirmation can't outlive the pass it described.
  const [flipResultSet, setFlipResultSet] = useState(hotspotPins)
  if (flipResultSet !== hotspotPins) {
    setFlipResultSet(hotspotPins)
    setHotspotWindowFlipped(false)
  }

  // Atlas block overlay state (California Breeding Bird Atlas)
  const [atlasEnabled, setAtlasEnabled]       = useState(false)
  const [atlasData, setAtlasData]             = useState<AtlasData | null>(null)
  const [atlasLoading, setAtlasLoading]       = useState(false)
  const [shadeByBreeding, setShadeByBreeding] = useState(false)
  const [useTextures, setUseTextures]         = useState(false)

  // County overlay state (County Lines & Shading) — mirrors the atlas state:
  // session-scoped, shared across view modes, NOT persisted across relaunch.
  const [countyLinesEnabled, setCountyLinesEnabled] = useState(false)
  const [countyData, setCountyData]                 = useState<CountyFC | null>(null)
  const [countyLoading, setCountyLoading]           = useState(false)
  const [shadeByCounty, setShadeByCounty]           = useState(false)
  const [countyMetric, setCountyMetric]             = useState<CountyShadeMetric>('species')
  // Colorblind-accessible county shading: paint shaded counties as a per-tier
  // crosshatch density instead of color. Session-scoped, off by default, NO
  // storage seam / persistence (NFR-06 / QA-24); independent of the atlas
  // `useTextures` above (separate overlay, separate control).
  const [useCountyTextures, setUseCountyTextures]   = useState(false)

  // Target state
  const [targetPins, setTargetPins]           = useState<TargetPin[] | null>(null)
  const [targetsLoading, setTargetsLoading]   = useState(false)
  const [targetsError, setTargetsError]       = useState<OverlayError | null>(null)
  const [manualTargets, setManualTargets]     = useState<Set<string>>(new Set())
  const [targetSearch, setTargetSearch]       = useState('')
  const toggleManualTarget = useCallback((name: string, checked: boolean) => {
    setManualTargets(prev => {
      const next = new Set(prev)
      if (checked) next.add(name); else next.delete(name)
      return next
    })
  }, [])
  const [targetViewMode, setTargetViewMode]   = useState<TimeWindow>('all')
  // Selected target LOCATION (locId) — shared between the "Nearest Targets"
  // sidebar list and the TargetMarkers popup, so a sidebar row opens the same
  // popup the map marker does (consistent with the sightings/hotspots lists).
  const [selectedTargetLocId, setSelectedTargetLocId] = useState<string | null>(null)
  const [targetTypeFilter, setTargetTypeFilter] = useState<Set<'Photo' | 'Audio' | 'Video'>>(new Set())

  // Nearby Lifers state — recent reports near the center of species NOT on the
  // user's life list, grouped by location. Shares the center/radius controls.
  const [liferPins, setLiferPins]           = useState<NearbyLiferLocation[] | null>(null)
  const [lifersLoading, setLifersLoading]   = useState(false)
  const [lifersError, setLifersError]       = useState<OverlayError | null>(null)
  const [liferWindow, setLiferWindow]       = useState<TimeWindow>('all')
  const [selectedLiferLocId, setSelectedLiferLocId] = useState<string | null>(null)

  // The bird-tap focus (ios-lifer-widgets Stage 8; lib/links/linkFocus.ts).
  // SESSION state only: never written to storage, map-defaults, searchRecords
  // or any replay document, and gone on relaunch. `searchSeq` numbers every
  // lifers or targets search on entry; `resultSeq` records which search the
  // results on screen came from, so a focus is applied only to the results of
  // the search its link started. Cleared by Show all, a view change, a window
  // or media chip change, and any new search (the first statement of both
  // search handlers).
  const [linkFocus, setLinkFocus]           = useState<LinkFocus | null>(null)
  const searchSeq                           = useRef(0)
  const [resultSeq, setResultSeq]           = useState<{ lifers: number; targets: number }>({ lifers: 0, targets: 0 })

  // The widget-link LANDING (ios-lifer-widgets, device pass on 1.0.36 build 2):
  // from the moment a link arrives until its results, or an honest failure,
  // are on the map, the in-app search chip shows what is happening, across all
  // three waits (the stored data loading, the location fix, the eBird fetch),
  // not only the fetch. Ended by the link's own flow on every path (below), and
  // by a view switch, the user taking over. Session state only.
  const [linkLanding, setLinkLanding]       = useState<{ id: number; view: 'lifers' | 'targets'; bird?: BirdRef; fromPoint?: boolean } | null>(null)

  // Marker style per panel (session-only): 'labels' shows the name chip, 'dots'
  // collapses each marker to just its locator dot. Independent for Lifers/Targets.
  const [liferMarkerMode, setLiferMarkerMode]   = useState<MarkerMode>('labels')
  const [targetMarkerMode, setTargetMarkerMode] = useState<MarkerMode>('labels')

  // Map pan target (set by sidebar clicks, consumed by MapEffects inside SnowMap)
  const [panTarget, setPanTarget]             = useState<{ lat: number; lng: number } | null>(null)
  const handlePanDone                         = useCallback(() => setPanTarget(null), [])

  // Current map viewport (padded), reported by BoundsTracker on load + moveend.
  // Scopes the keyboard-accessible in-view marker lists to what's on screen.
  const [mapBounds, setMapBounds]             = useState<MarkerBounds | null>(null)
  const handleBounds                          = useCallback((b: MarkerBounds) => setMapBounds(b), [])

  // ── Search this area ────────────────────────────────────────────────────────
  // Everything a press would SEND, derived from the viewport the map already
  // reports: the centre, the covering radius snapped up the RUNGS ladder, and
  // whether the cap bit. `deriveSearchArea` takes the PADDED bounds and unpads
  // internally, so "one reading, one unpad" is structural: this feature adds no
  // second `map.getBounds()` call and no second `moveend` listener (FR-06).
  //
  // Pure, O(1), and re-run once per moveend rather than per render. No clock on
  // this path at all — no Date.now(), no new Date() — so react-hooks/purity is
  // satisfied by construction (NFR-04, NFR-13).
  const derivedArea = useMemo(() => deriveSearchArea(mapBounds), [mapBounds])

  // The record a press WOULD write, which is exactly what it would send.
  //
  // `capped` is dropped here deliberately: it describes the DERIVATION, not the
  // request, and FR-12 says the record holds exactly the three values that went
  // out. Keeping it would make two records with the same lat/lng/radius compare
  // unequal on a field neither search ever sent.
  //
  // The press sends these same values through `applyCenter`, and the record the
  // handlers write is built from the arguments they were called with — so the
  // control cannot be offered on the strength of one radius and then send
  // another. That is the FR-11 property the explicit radius argument exists for;
  // see the comment on `handleFindHotspots`.
  const pendingSearch = useMemo<SearchRecord | null>(
    () => (derivedArea
      ? { lat: derivedArea.lat, lng: derivedArea.lng, radiusMi: derivedArea.radiusMi }
      : null),
    [derivedArea],
  )

  // FR-12 / FR-19. What each centre view actually searched, session-only,
  // starting empty and never persisted (FR-28). One map rather than three
  // useStates: "show the incoming view's record, or nothing" becomes a lookup,
  // and there is one write shape instead of three. Records are NOT cleared on a
  // view switch, so switching back restores that view's circle.
  const [searchRecords, setSearchRecords] = useState<Partial<Record<CenterViewMode, SearchRecord>>>({})
  /**
   * Per view: did the results currently on the map come from a search whose
   * centre and radius were DERIVED FROM the viewport ("Search this area")?
   *
   * Deliberately NOT a fourth field on SearchRecord. That record is compared for
   * equality by the moved predicate and drawn by the indicator, and widening it
   * would make two searches of the same circle compare unequal over a fact that
   * has nothing to do with where the user is looking (the reason stated on
   * SearchRecord itself).
   *
   * Written by the three handlers, in the same batch as the pins, so the marker
   * component sees the right value on the very render its new key remounts it —
   * which is the render whose effect would otherwise re-frame the map out from
   * under the search record it just wrote. Same three-site invariant as the
   * record write, and for the same reason: every route to a search funnels
   * through one of those handlers.
   *
   * SCOPE: this is per RESULT SET, not per press. It stays true for as long as
   * the results on screen came from a viewport-derived search, so it suppresses
   * EVERY re-fit trigger on that view for that whole time, not only the press
   * that produced it. A changed pin count is one such trigger on all three
   * views. A DISPLAY FILTER is another on two of them: Media Targets and Nearby
   * Lifers each pass a FILTERED derivative as `pins` (`displayedTargetPins`,
   * `displayedLiferLocations`), so the fit key moves when Nearby Lifers' Time
   * Range, or Media Targets' Time Range or media-type filter, changes — and that
   * re-fit is suppressed here too, which is what stops a filter change yanking
   * the map away from a circle the user is still reading.
   *
   * Hotspots is NOT a third such case, and that is worth stating because it
   * looks like one. It passes the UNFILTERED `hotspotPins` and applies
   * `hiddenKinds` as a GL filter expression inside the layer, so hiding a kind
   * never moves its fit key and there is no filter-driven re-fit there to
   * suppress. Measured per surface rather than reasoned about: with `autoFit`
   * true a filter change re-fits on Media Targets and Nearby Lifers and does
   * nothing on Hotspots; with it false, none of the three moves.
   */
  const [framedByViewport, setFramedByViewport] = useState<Partial<Record<CenterViewMode, boolean>>>({})

  // FR-25. The search outcome plus its announcement sequence — see
  // lib/searchOutcomeState.ts for why this is a reducer (dispatch is stable AND
  // recognized as stable by exhaustive-deps, so announcing from the three fetch
  // handlers changes none of their dependency arrays).
  const [outcome, setSearchOutcome] = useReducer(searchOutcomeReducer, SEARCH_OUTCOME_NONE)

  // A RESULT dismisses itself; a FAILURE persists until the next search clears
  // it. The dimmed area is the durable answer and the count is a confirmation,
  // which has no reason to become permanent furniture over the layers switcher.
  // Keyed on `seq` so a repeat announcement restarts the clock, and the cleanup
  // is what "cleared on any new announcement" means. A timer, never a
  // render-time clock read (NFR-04).
  useEffect(() => {
    if (!outcome.text || outcome.kind !== 'result') return
    const id = window.setTimeout(() => setSearchOutcome(''), SEARCH_OUTCOME_DISMISS_MS)
    return () => window.clearTimeout(id)
  }, [outcome.text, outcome.kind, outcome.seq])

  // FR-24. Whether the control stays mounted, in its already-searched state,
  // after a press that would otherwise unmount it under the user's focus.
  // Reset at THREE call sites rather than by a useEffect mirror (the convention
  // this component already states at the setViewMode site): the button's own
  // onBlur, a view switch, and opening the Filters overlay — the last two can
  // unmount the button without a blur ever firing.
  const [retainSearchBtn, setRetainSearchBtn] = useState(false)

  // OI-01 / QA-31. Whether the control row has room between the shipped disc
  // line and whichever of the map area's top edge or the layers switcher's
  // controls comes lower down. On an ordinary map area this is always true and
  // nothing about the approved design changes; on a 320px phone at 150%+ text
  // scale the map area is shorter than the SHIPPED cluster already needs, and
  // the control yields rather than being drawn outside the map or over a
  // control the user still has to be able to press.
  const mapAreaRef = useRef<HTMLDivElement>(null)
  const fabClusterRef = useRef<HTMLDivElement>(null)
  const searchAreaRowRef = useRef<HTMLDivElement>(null)
  // Declared up here with the other hooks rather than beside the render gate it
  // feeds: this component has an early return for the loading phase, so a hook
  // called down there would be a conditional one.
  const searchAreaFits = useSearchControlFit(mapAreaRef, fabClusterRef, searchAreaRowRef)

  // Marker selection lifted out of the marker components, so a focusable sidebar
  // row opens the SAME <Popup> a pin click does (one owner per mode). null = no
  // popup. Sidebar activation also pans the map (setPanTarget) so the popup is
  // brought into view if the marker was near the edge.
  const [selectedSightingLocId, setSelectedSightingLocId] = useState<string | null>(null)
  const [selectedHotspotLocId, setSelectedHotspotLocId]   = useState<string | null>(null)

  // Detected location pin (set by "Use my location", cleared when user edits coords manually)
  const [detectedLocation, setDetectedLocation] = useState<{ lat: number; lng: number } | null>(null)

  // Mobile sidebar overlay state
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // THE OVERLAY TIER. `.sr-map-sidebar-overlay` is an OVERLAY — absolutely
  // positioned, z-index 1200, backdrop over a live map — inside exactly two CSS
  // blocks: the ≤640 phone tier and `.sr-map-ios-fullscreen`. Everywhere else it
  // is an in-flow column beside the map. This is the ONE expression for that
  // condition for the SIDEBAR's behaviour, and it is the same condition the CSS
  // uses; `globals.css` gates the backdrop on that tier by hand and explains why.
  //
  // `useIsPhone` is the sanctioned render-safe width read (useSyncExternalStore
  // over the `(max-width:640px)` MQL) — never window.innerWidth and never a
  // resize handler, which `.claude/rules/ui.md` forbids.
  // `mobileFullscreen` is the single source for both the layout class and
  // sidebar containment, so their mobile fullscreen tier cannot drift apart.
  const isPhoneWidth = useIsPhone()
  const mobileFullscreen = mobileMapFullscreen(isFullscreen)
  const sidebarIsOverlay = isPhoneWidth || mobileFullscreen

  // `sidebarOpen` MUST NOT OUTLIVE THE TIER, and this is the line that says so.
  // It is plain state with no width awareness, so without this it survives a
  // phone→landscape rotation, an iPad resize or a widened desktop window — and
  // leaves a focus trap armed, with `containOutsideFocus` on, over a region that
  // is no longer modal, has no backdrop, and whose "Close filters" button
  // `SIDEBAR_VISIBLE` has just filtered out of the trap's own list because the
  // tier hid it.
  //
  // Closing it costs the user nothing that is on screen:
  // `.sr-map-sidebar-hidden { display: none }` exists ONLY inside those same two
  // blocks, so above the tier the sidebar's content stays fully visible in flow
  // whether this flag is true or false. It also clears the stale backdrop and
  // hidden-Close states in the same move.
  //
  // ADJUSTED DURING RENDER — a bare setState, never an effect. Same shape and
  // same reasons as the `centerShareOpen` adjustment further down this file: an
  // effect here is a cascading render (and `react-hooks/set-state-in-effect`
  // rejects it), while a render-phase adjustment is discarded and re-run before
  // anything commits, so no effect ever observes the stale flag. It needs no
  // tracking state because this is a standing invariant rather than a change
  // signal — the flag itself is the whole test — and it is self-terminating: the
  // update falsifies its own condition, so the adjustment render runs once.
  //
  // DELIBERATELY ROUTED AROUND `closeSidebar`, exactly as that precedent is. The
  // close path exists to return focus to the control the USER pressed, and nobody
  // pressed anything here — the viewport changed. `closeSidebar` would arm the
  // restore ref, and the restore targets `filtersButtonRef`, whose
  // `.sr-map-filters-btn` is `display: none` above the tier: `.focus()` would
  // no-op and drop focus to `<body>`. Leaving focus alone is correct, because it
  // is resting on a sidebar control that is still on screen, still in flow, and
  // has not moved.
  if (sidebarOpen && !sidebarIsOverlay) setSidebarOpen(false)

  // Single close path for the mobile sidebar: Escape, the Close button, and the
  // backdrop all route through here so every close restores focus to the
  // Filters button. The FAB cluster only mounts while the sidebar is CLOSED, so
  // the restore must run in an effect AFTER the close render commits — at
  // close() time filtersButtonRef.current is still null.
  const restoreFiltersFocusRef = useRef(false)
  const closeSidebar = useCallback(() => {
    restoreFiltersFocusRef.current = true
    setSidebarOpen(false)
  }, [])
  useEffect(() => {
    if (!sidebarOpen && restoreFiltersFocusRef.current) {
      restoreFiltersFocusRef.current = false
      filtersButtonRef.current?.focus()
    }
  }, [sidebarOpen])

  // Escape closes the filters overlay, and opening it puts focus on the
  // overlay's first VISIBLE control. The Tab trap itself is the shared hook
  // below; only these two are this call site's own.
  useEffect(() => {
    if (!sidebarOpen) return
    const sidebar = sidebarRef.current
    if (!sidebar) return

    focusablesIn(sidebar).filter(SIDEBAR_VISIBLE)[0]?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSidebar()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [sidebarOpen, closeSidebar])

  // THE TAB TRAP: the shared hook, containing on `focusin`, over the shared
  // selector NARROWED by this call site's own visibility filter. Both halves are
  // load-bearing and neither is the other's default.
  //
  // WHY THE FILTER SURVIVES THE CONSOLIDATION. `focusablesIn` is a selector
  // query with disabled-removal and no visibility filtering at all — correct for
  // a dialog whose whole subtree is visible, wrong here. This sidebar's filter
  // panels and in-view accordions are CSS-collapsed (`grid-template-rows: 0fr`)
  // rather than unmounted, so their controls still match the selector. Handing
  // the raw list to the trap would admit collapsed-accordion content and park
  // focus on something the user cannot see — a regression, not a simplification.
  // `SIDEBAR_VISIBLE` is the sidebar's shipped predicate, unchanged.
  //
  // WHY `containOutsideFocus` IS ON: only in the states where this sidebar is an
  // absolutely positioned overlay over a live map with a backdrop, which is
  // `.claude/rules/ui.md`'s stated condition for the opt-in. Those states are
  // the ≤640 phone tier and `.sr-map-ios-fullscreen`, and `sidebarIsOverlay`
  // above is the single source of that condition — the SAME expression that
  // decides the CSS class, so the trap and the layout cannot disagree.
  //
  // THIS USED TO BE ARGUED FROM WHERE THE OPENER RENDERS, AND THAT ARGUMENT WAS
  // WRONG. It ran: `sidebarOpen` can only become true where the Filters button
  // is rendered, `.sr-map-filters-btn` is `display: none` at the base register,
  // therefore the trap is never armed at desktop widths. Every step is true and
  // the conclusion does not follow, because `sidebarOpen` is state that PERSISTS
  // across a viewport change: open Filters on a phone and rotate to landscape and
  // it is still true at ~844px, where the sidebar is in flow, the backdrop is
  // gone, and `.sr-map-sidebar-close` is `display: none` — so `SIDEBAR_VISIBLE`
  // filters the Close button out of the trap's own list. The keydown cycle was
  // already armed in that state before this build; what the `focusin` arm added
  // was the removal of the click-outside release, turning an escapable cycle into
  // a hard capture on a non-modal region. The tier effect above is what makes the
  // sentence true rather than aspirational: `sidebarOpen` cannot outlive the tier.
  //
  // The Cmd-K palette can open above this overlay too. The shared hook now gives
  // that later-activated trap ownership of focus, so this lower arm yields until
  // the palette closes and then resumes its own containment.
  //
  // F061 does not reach this call site, checked rather than inherited: the
  // opener-restore is the `restoreFiltersFocusRef` effect ABOVE this one, which
  // runs post-commit on the render where `sidebarOpen` goes false. React runs a
  // commit's destroy functions before any of its create functions, so this
  // hook's cleanup has already detached the `focusin` listener by the time the
  // Filters button is focused. Keep this call BELOW that effect.
  useFocusTrap(sidebarOpen, sidebarRef, SIDEBAR_TRAP)

  // Escape exits map fullscreen — innermost layer first: while the mobile
  // filters overlay is open its own Escape handler (above) closes it instead,
  // so this listener is only armed when the sidebar is closed. Focus returns to
  // the fullscreen toggle so the keyboard user isn't dropped to <body>.
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!isFullscreen || !onToggleFullscreen || sidebarOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      onToggleFullscreen()
      fullscreenButtonRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isFullscreen, onToggleFullscreen, sidebarOpen])

  // Initial map center from saved defaults
  const [defaultCenter, setDefaultCenter] = useState<{ lat: number; lng: number; zoom: number } | null>(null)
  const handleDefaultCenterDone = useCallback(() => setDefaultCenter(null), [])

  // Species code map and key status
  const [speciesCodeMap, setSpeciesCodeMap] = useState<Record<string, string>>({})
  const [hasEbirdKey, setHasEbirdKey]       = useState<boolean | null>(null)

  // Load eBird key status — re-runs when a key is saved in Settings
  useEffect(() => {
    storage.getApiKey('ebird')
      .then(key => setHasEbirdKey(key !== null))
      .catch(() => setHasEbirdKey(false))
  }, [keysVersion])

  // Pre-fill lat/lng/radius from saved map defaults on mount. We do NOT pan the
  // map to the saved search center here: the landing mode is My Sightings, which
  // fits to all of the user's sightings. Panning to the saved center would win
  // the async race against that fit and leave the map zoomed in on load. The
  // saved center is applied when the user switches to Hotspots/Targets (below).
  // Hydrate the persisted Use Tier Rings choice on mount (like the other
  // persisted settings): default off, only an explicit true flips it, so a
  // missing or malformed value stays the shipped default.
  useEffect(() => {
    storage.getSetting<boolean>('hotspotTierRings')
      .then(v => { if (v === true) setHotspotTierRings(true) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    storage.getSetting<{ lat: number; lng: number; dist: number }>('map-defaults')
      .then(data => {
        if (data && typeof data.lat === 'number' && typeof data.lng === 'number' && typeof data.dist === 'number') {
          setLat(String(data.lat))
          setLng(String(data.lng))
          setRadius(data.dist)
        }
      })
      .catch(() => {})
  }, [])

  // Load observations + ML export on mount, and again whenever a data file
  // changes (a Settings upload or an iCloud arrival: icloud-sync FR-35).
  const filesEpoch = useFilesEpoch()
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const status = await storage.getFilesStatus()
        if (cancelled) return
        if (!status.ebird) { setPhase({ tag: 'setup-required' }); return }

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
        // A stored-but-unloadable backup is NOT "you have no backup". Same wording
        // and same terminal state as every other observations tab.
        if (!ebird) {
          setPhase({ tag: 'error', message: EBIRD_BACKUP_LOAD_ERROR })
          return
        }

        const observations = ebird.observations

        const mlRows: MLExportRow[] = ml?.rows ?? []
        const mediaMap: Record<string, string> = ml?.mediaMap ?? {}   // catalogId → 'Photo' | 'Audio' | 'Video'
        const hasML = mlRows.length > 0

        if (cancelled) return
        setPhase({ tag: 'ready', observations, mlRows, mediaMap, hasML })
      } catch {
        if (!cancelled) setPhase({ tag: 'error', message: EBIRD_BACKUP_LOAD_ERROR })
      }
    }
    load()
    return () => { cancelled = true }
  }, [filesEpoch])

  // Pre-fetch taxonomy codes for target species once data is loaded
  const fetchTargetCodes = useCallback(async (observations: ObservationEntry[], mlRows: MLExportRow[]) => {
    try {
      const mediaTypesMap = new Map<string, Set<'Photo' | 'Audio' | 'Video'>>()
      for (const row of mlRows) {
        let s = mediaTypesMap.get(row.commonName)
        if (!s) { s = new Set(); mediaTypesMap.set(row.commonName, s) }
        s.add(row.format)
      }
      const targetMap = new Map<string, string>()
      for (const o of observations) {
        if (targetMap.has(o.commonName)) continue
        const types = mediaTypesMap.get(o.commonName)
        const hasAll = types?.has('Photo') && types?.has('Audio') && types?.has('Video')
        if (!hasAll) targetMap.set(o.commonName, o.scientificName)
      }
      if (targetMap.size === 0) return

      const species = withNormalizedParents(targetMap)
      const data = await transport.post<{ codes: Record<string, string> }>('/taxonomy/codes', { species })
      setSpeciesCodeMap(data.codes)
    } catch { /* taxonomy unavailable — gracefully handled at fetch time */ }
  }, [])

  useEffect(() => {
    if (phase.tag !== 'ready') return
    const run = async () => { await fetchTargetCodes(phase.observations, phase.mlRows) }
    run()
  }, [phase, fetchTargetCodes])

  // ── Derived data ──────────────────────────────────────────────────────────────

  const mediaTypes = useMemo((): Map<string, Set<'Photo' | 'Audio' | 'Video'>> => {
    if (phase.tag !== 'ready' || !phase.hasML) return new Map()
    const map = new Map<string, Set<'Photo' | 'Audio' | 'Video'>>()
    for (const row of phase.mlRows) {
      let s = map.get(row.commonName)
      if (!s) { s = new Set(); map.set(row.commonName, s) }
      s.add(row.format)
    }
    return map
  }, [phase])

  const filteredLocations = useMemo((): LocationGroup[] => {
    if (phase.tag !== 'ready') return []
    let obs = phase.observations

    if (speciesFilter)         obs = obs.filter(o => o.commonName === speciesFilter)
    if (dateFrom)              obs = obs.filter(o => o.date >= dateFrom)
    if (dateTo)                obs = obs.filter(o => o.date <= dateTo)
    if (countyFilter)          obs = obs.filter(o => o.county === countyFilter)
    if (breedingFilter !== 'all') {
      const codeSet = breedingFilter === 'possible' ? POSSIBLE_CODES
        : breedingFilter === 'probable' ? PROBABLE_CODES : CONFIRMED_CODES
      obs = obs.filter(o => o.breedingCode !== null && codeSet.has(o.breedingCode))
    }
    if (mediaFilter !== 'any' && phase.hasML) {
      // Match media to the SPECIFIC sighting via its ML catalog numbers (from the
      // eBird backup), not by species — otherwise every sighting of a species you've
      // ever photographed/recorded would match. mediaMap: catalogId → format.
      const mediaMap = phase.mediaMap
      obs = obs.filter(o =>
        matchesMediaFilter(observationMediaFormats(o.catalogIds, mediaMap), mediaFilter)
      )
    }

    const groups = new Map<string, LocationGroup>()
    for (const o of obs) {
      if (o.latitude === null || o.longitude === null) continue
      let g = groups.get(o.locationId)
      if (!g) {
        g = { locId: o.locationId, locName: o.location, lat: o.latitude, lng: o.longitude, count: 0, species: new Set(), lastDate: '' }
        groups.set(o.locationId, g)
      }
      g.count++
      // The life-list form rule: judge the RAW name, then fold it, so two forms
      // of one species count once. Every row still counts as an observation and
      // keeps its pin. Escapees stay (D-01): this is a PLACE's own list.
      if (!isNonCountableForm(o.commonName)) g.species.add(normalizeSpeciesName(o.commonName))
      if (o.date > g.lastDate) g.lastDate = o.date
    }
    return [...groups.values()]
  }, [phase, speciesFilter, dateFrom, dateTo, countyFilter, breedingFilter, mediaFilter])

  // The escapee rule, read PASSIVELY (FR-35): the Map Explorer never initiates a
  // provenance request. Two figures take it: the Species tile just below (D-01,
  // map-explorer-species-count), and the county Completeness NUMERATOR, where the
  // eBird regional list that forms the denominator is left unfiltered and the
  // popup caption says so in words (OQ-03, FR-37).
  const escapeeNames = useProvenanceLookup(phase.tag === 'ready' ? phase.observations : EMPTY_OBSERVATIONS)

  // The Species tile counts as Life Lists does at its defaults: the places'
  // countable, folded names less the escapees, whatever filters are active.
  const stats = useMemo(() => {
    const species = new Set(filteredLocations.flatMap(l => [...l.species].filter(n => !escapeeNames.has(n))))
    const obs = filteredLocations.reduce((s, l) => s + l.count, 0)
    return { locations: filteredLocations.length, species: species.size, obs }
  }, [filteredLocations, escapeeNames])

  const allSpecies = useMemo((): string[] => {
    if (phase.tag !== 'ready') return []
    return [...new Set(phase.observations.map(o => o.commonName))].sort()
  }, [phase])

  // Options for the Species filter picker: each distinct species with the
  // scientific name from its first observation, so typing narrows by common OR
  // scientific name (the shared combobox's contract). The Media Targets view's
  // Target Species list is handed the SAME array, so the code index both rank
  // through (memoized per array identity) is built once.
  const speciesOptions = useMemo((): SpeciesComboboxOption[] => {
    if (phase.tag !== 'ready') return []
    const sci = new Map<string, string>()
    for (const o of phase.observations) {
      if (!sci.has(o.commonName)) sci.set(o.commonName, o.scientificName)
    }
    return allSpecies.map(name => ({ name, sciName: sci.get(name) }))
  }, [phase, allSpecies])

  // Normalized names the user has recorded (⇒ they have a Species Detail entry).
  const recordedNames = useMemo(
    () => phase.tag === 'ready'
      ? new Set(phase.observations.map(o => normalizeSpeciesName(o.commonName)))
      : new Set<string>(),
    [phase],
  )
  const hasEntryFor = useCallback((name: string) => recordedNames.has(normalizeSpeciesName(name)), [recordedNames])

  // Public-hotspot classification for the county popup's top-locations list.
  const { isHotspot } = useHotspotSet()

  const allCounties = useMemo((): string[] => {
    if (phase.tag !== 'ready') return []
    return [...new Set(phase.observations.map(o => o.county).filter((c): c is string => c !== null))].sort()
  }, [phase])

  const targetSpecies = useMemo((): { commonName: string; scientificName: string }[] => {
    if (phase.tag !== 'ready' || !phase.hasML) return []
    const seen = new Map<string, string>()
    for (const o of phase.observations) {
      if (seen.has(o.commonName)) continue
      const types = mediaTypes.get(o.commonName)
      const hasAll = types?.has('Photo') && types?.has('Audio') && types?.has('Video')
      if (!hasAll) seen.set(o.commonName, o.scientificName)
    }
    return [...seen.entries()].map(([commonName, scientificName]) => ({ commonName, scientificName }))
  }, [phase, mediaTypes])

  const visitedLocIds = useMemo((): Set<string> => {
    if (phase.tag !== 'ready') return new Set()
    return new Set(phase.observations.map(o => o.locationId))
  }, [phase])

  const obsLocationsByLocId = useMemo((): Map<string, { lat: number; lng: number; locName: string; count: number; lastDate: string }> => {
    if (phase.tag !== 'ready') return new Map()
    const map = new Map<string, { lat: number; lng: number; locName: string; count: number; lastDate: string }>()
    for (const o of phase.observations) {
      if (o.latitude === null || o.longitude === null) continue
      let e = map.get(o.locationId)
      if (!e) { e = { lat: o.latitude, lng: o.longitude, locName: o.location, count: 0, lastDate: '' }; map.set(o.locationId, e) }
      e.count++
      if (o.date > e.lastDate) e.lastDate = o.date
    }
    return map
  }, [phase])

  const filteredTargetPins = useMemo((): DisplayTargetPin[] => {
    if (!targetPins) return []
    const ALL_TYPES: ('Photo' | 'Audio' | 'Video')[] = ['Photo', 'Audio', 'Video']
    const withMissing = targetPins.map(pin => ({
      ...pin,
      missingTypes: ALL_TYPES.filter(t => !mediaTypes.get(pin.comName)?.has(t)),
    }))
    // Pass 1: recency filter — shared Time Range windows (Day / Week / 30 days)
    let filtered = withMissing
    if (targetViewMode !== 'all') {
      const days = WINDOW_DAYS[targetViewMode]
      filtered = withMissing.filter(pin => isWithinWindow(pin.recentDate, days, SESSION_NOW_MS))
    }
    // Pass 2: type filter — AND logic; empty set means All
    if (targetTypeFilter.size > 0) {
      filtered = filtered.filter(pin =>
        [...targetTypeFilter].every(t => pin.missingTypes.includes(t))
      )
    }
    return filtered
  }, [targetPins, targetViewMode, mediaTypes, targetTypeFilter])

  // Pass 3, the bird-tap focus: only the tapped species, while its link's
  // search is the one on screen. Every reader below reads the displayed array.
  const targetFocus = useMemo(
    () => focusTargets(filteredTargetPins, linkFocus, resultSeq.targets, searchRecords.targets ?? null),
    [filteredTargetPins, linkFocus, resultSeq.targets, searchRecords.targets],
  )
  const displayedTargetPins = targetFocus.pins

  // Targets in view — the keyboard path to the on-map target chips (click-only
  // DOM markers). Scoped to the current viewport via markersInView and recomputed
  // on pan/zoom, capped with a "zoom in" hint — mirroring the sightings/hotspots
  // in-view lists. Sorted nearest-the-search-center first (newest first when no
  // valid center) so the most reachable targets lead the list.
  const targetsInView = useMemo(() => {
    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    const hasCenter = !isNaN(latNum) && !isNaN(lngNum)
    const sorted = hasCenter
      ? [...displayedTargetPins].sort((a, b) =>
          distanceMiles(latNum, lngNum, a.lat, a.lng) - distanceMiles(latNum, lngNum, b.lat, b.lng))
      : [...displayedTargetPins].sort((a, b) => b.recentDate.localeCompare(a.recentDate))
    const res = markersInView(sorted, mapBounds)
    return {
      total: res.total,
      overCap: res.overCap,
      visible: res.visible.map(pin => ({
        pin,
        dist: hasCenter ? distanceMiles(latNum, lngNum, pin.lat, pin.lng) : null,
      })),
    }
  }, [displayedTargetPins, lat, lng, mapBounds])

  // Nearby lifers, narrowed by the Time Range window (client-side, no refetch).
  // A location is kept if it has at least one lifer within the window; the count
  // badge and tier reflect only the in-window lifers.
  const windowedLiferLocations = useMemo((): NearbyLiferLocation[] => {
    if (!liferPins) return []
    if (liferWindow === 'all') return liferPins
    const days = WINDOW_DAYS[liferWindow]
    const out: NearbyLiferLocation[] = []
    for (const loc of liferPins) {
      const lifers = loc.lifers.filter(l => isWithinWindow(l.recentDate, days, SESSION_NOW_MS))
      if (lifers.length === 0) continue
      const mostRecentDate = lifers.reduce((m, l) => (l.recentDate > m ? l.recentDate : m), '')
      out.push({ ...loc, lifers, count: lifers.length, mostRecentDate, tier: recencyTier(mostRecentDate) })
    }
    return out
  }, [liferPins, liferWindow])

  // The bird-tap focus over the windowed locations (see targetFocus above).
  const liferFocus = useMemo(
    () => focusLifers(windowedLiferLocations, linkFocus, resultSeq.lifers, searchRecords.lifers ?? null),
    [windowedLiferLocations, linkFocus, resultSeq.lifers, searchRecords.lifers],
  )
  const displayedLiferLocations = liferFocus.pins

  // Nearby lifers in view — keyboard path to the location pins, scoped to the
  // viewport and recomputed on pan/zoom (already sorted nearest-first by
  // buildNearbyLifers).
  const lifersInView = useMemo(
    () => markersInView(displayedLiferLocations, mapBounds),
    [displayedLiferLocations, mapBounds],
  )

  const totalLifers = useMemo(
    () => displayedLiferLocations.reduce((s, l) => s + l.count, 0),
    [displayedLiferLocations],
  )

  // Ten closest UNVISITED hotspots from the current hotspot search, by distance
  // from the center point. Rendered in the Hotspots sidebar as eBird links.
  const nearestUnvisited = useMemo(() => {
    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    if (isNaN(latNum) || isNaN(lngNum) || !hotspotPins) return []
    return hotspotPins
      .filter((p): p is Extract<HotspotPin, { kind: 'unvisited' }> => p.kind === 'unvisited')
      .map(pin => ({ pin, dist: distanceMiles(latNum, lngNum, pin.lat, pin.lng) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 10)
  }, [hotspotPins, lat, lng])

  // ── In-view marker lists (keyboard path to the GL markers) ─────────────────────
  // The on-map pins/teardrops are GPU GL layers (canvas) and can't be DOM focus
  // targets. These derive a focusable sidebar list of the markers currently in
  // the viewport (mapBounds), so keyboard/screen-reader users reach the same
  // details + pan the map. Scoped to the current view + capped (lib/markersInView,
  // mirroring the atlas viewport-cap), recomputed as the user pans/zooms.

  // Sightings in view, sorted by observation count (densest first) so the most
  // significant locations lead the list.
  const sightingsInView = useMemo(() => {
    const sorted = [...filteredLocations].sort((a, b) => b.count - a.count)
    return markersInView(sorted, mapBounds)
  }, [filteredLocations, mapBounds])

  // Hotspots in view — honor the legend's hidden kinds (a hidden teardrop has no
  // popup, so it shouldn't be a keyboard target either), sorted visited→unvisited
  // →personal then by name for a stable order.
  const hotspotsInView = useMemo(() => {
    if (!hotspotPins) return { visible: [], total: 0, overCap: false }
    const kindOrder: Record<HotspotPin['kind'], number> = { visited: 0, unvisited: 1, personal: 2 }
    const shown = hotspotPins
      .filter(p => !hiddenKinds.has(p.kind))
      .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.locName.localeCompare(b.locName))
    return markersInView(shown, mapBounds)
  }, [hotspotPins, hiddenKinds, mapBounds])

  // Open a sighting's popup from the sidebar: select it (same owner the pin click
  // sets) AND pan so the popup lands in view if the pin was near the edge.
  // Activating the already-selected row TOGGLES the popup closed — the rows carry
  // aria-pressed, and the keyboard path needs a dismissal, because THIS popup
  // (SightingMarkers, closeButton={false} with no replacement) has no close
  // button of its own and MapLibre has no built-in Escape. That is specific to
  // the sighting and hotspot popups: as of the map-popup-keyboard-close fix the
  // atlas, county, Media Targets and Nearby Lifers popups each draw their own
  // close button, so openLiferFromList below is NOT the only dismissal for the
  // popup it opens.
  const openSightingFromList = useCallback((loc: LocationGroup) => {
    if (selectedSightingLocId === loc.locId) { setSelectedSightingLocId(null); return }
    setSelectedSightingLocId(loc.locId)
    setPanTarget({ lat: loc.lat, lng: loc.lng })
  }, [selectedSightingLocId])

  const openHotspotFromList = useCallback((pin: HotspotPin) => {
    if (selectedHotspotLocId === pin.locId) { setSelectedHotspotLocId(null); return }
    setSelectedHotspotLocId(pin.locId)
    setPanTarget({ lat: pin.lat, lng: pin.lng })
  }, [selectedHotspotLocId])

  const openLiferFromList = useCallback((loc: NearbyLiferLocation) => {
    if (selectedLiferLocId === loc.locId) { setSelectedLiferLocId(null); return }
    setSelectedLiferLocId(loc.locId)
    setPanTarget({ lat: loc.lat, lng: loc.lng })
  }, [selectedLiferLocId])

  // Atlas overlay toggle — lazy-loads the block gazetteer on first enable so it
  // never affects initial app load, then just shows/hides the layer.
  const handleToggleAtlas = useCallback(async () => {
    const next = !atlasEnabled
    setAtlasEnabled(next)
    if (!next) setShadeByBreeding(false) // shading is meaningless without the overlay
    if (next && !atlasData && !atlasLoading) {
      setAtlasLoading(true)
      try {
        const mod = await import('../assets/ca-atlas-blocks.json')
        setAtlasData(((mod as { default?: unknown }).default ?? mod) as unknown as AtlasData)
      } catch {
        // Asset failed to load — leave data null; the overlay simply won't draw.
      } finally {
        setAtlasLoading(false)
      }
    }
  }, [atlasEnabled, atlasData, atlasLoading])

  // Map of atlas block code → the user's highest breeding evidence there. Computed
  // once from the loaded backup + gazetteer; drives the "shade by breeding" overlay.
  const breedingByBlock = useMemo(
    () => (atlasData && phase.tag === 'ready' ? buildBreedingByBlock(atlasData, phase.observations) : null),
    [atlasData, phase],
  )

  // County overlay toggle — lazy-loads the boundary geometry on first enable so it
  // stays OFF the entry chunk (NFR-03); subsequent toggles just show/hide the layer.
  const handleToggleCounty = useCallback(async () => {
    const next = !countyLinesEnabled
    setCountyLinesEnabled(next)
    if (!next) setShadeByCounty(false) // shading is meaningless without the overlay
    if (next && !countyData && !countyLoading) {
      setCountyLoading(true)
      try {
        // ONE line, inside the same setCountyLoading/try/catch/finally frame and
        // with the same 'Loading county boundaries…' copy: the shared loader
        // (lib/countyGeometry.ts) memoizes the parse in module scope so a second
        // mount site in the same session issues no second import, and it is
        // reached by `await import()` at every call site so the geometry stays
        // two dynamic hops from any host (FR-02).
        const { loadCountyGeometry } = await import('../lib/countyGeometry')
        setCountyData(await loadCountyGeometry())
      } catch {
        // Asset failed to load — leave data null; the overlay simply won't draw.
      } finally {
        setCountyLoading(false)
      }
    }
  }, [countyLinesEnabled, countyData, countyLoading])

  // Mutual exclusion for the two shade overlays: turning one shade ON clears the
  // other (their ramps fight; rule lives in lib/shadingExclusion.ts so it's unit-
  // testable). Boundary lines stay independent. React batches the paired setters,
  // so there is no intermediate double-render.
  const handleShadeBreeding = useCallback(() => {
    const next = nextShadingState('breeding', { shadeByBreeding, shadeByCounty })
    setShadeByBreeding(next.shadeByBreeding)
    setShadeByCounty(next.shadeByCounty)
  }, [shadeByBreeding, shadeByCounty])

  const handleShadeCounty = useCallback(() => {
    const next = nextShadingState('county', { shadeByBreeding, shadeByCounty })
    setShadeByBreeding(next.shadeByBreeding)
    setShadeByCounty(next.shadeByCounty)
  }, [shadeByBreeding, shadeByCounty])

  // Per-county aggregates (species/records totals + popup top-3), built from the
  // parse-once observations/checklists (NFR-01, no re-parse, memoized). spuh/slash/
  // hybrid are excluded so "distinct species per county" reads as a countable life
  // list; the records metric is the checklist count, matching the Statistics tables.
  const countyAggregates = useMemo(() => {
    if (phase.tag !== 'ready') return null
    const obs = filterObservations(phase.observations, false)
    const checklists = computeChecklists(obs)
    return buildCountyAggregates(obs, checklists)
  }, [phase])

  // Quantile tiers over the active metric's non-zero county values; empty when
  // there are none (drives the honest "nothing to shade" note). Completeness is
  // NOT a quantile metric — it carries its own fixed bands (FR-11), so the
  // quantile computation is skipped entirely while it is selected.
  const countyTiers = useMemo(
    () => computeCountyTiers(
      countyAggregates && countyMetric !== 'completeness' ? nonZeroMetricValues(countyAggregates, countyMetric) : [],
      COUNTY_CLASS_COUNT,
    ),
    [countyAggregates, countyMetric],
  )

  // Local (backup-derived) per-county completeness: countable X + the recent
  // new-in-county list. Works offline and with no eBird key (FR-21/FR-24).
  // `escapeeNames` is read once, above the sidebar stats.
  const countyLocalCompleteness = useMemo(
    () => (phase.tag === 'ready' ? buildCountyCompletenessLocal(phase.observations, escapeeNames) : null),
    [phase, escapeeNames],
  )

  // The Completeness controller — persistent 30-day cache, bounded eager fetch,
  // click-to-fetch, degraded states. Null (and fully inert — zero fetches)
  // unless the Completeness metric is the active county shading.
  const countyCompleteness = useCountyCompleteness({
    active: countyLinesEnabled && shadeByCounty && countyMetric === 'completeness' && phase.tag === 'ready',
    localByCounty: countyLocalCompleteness,
    hasEbirdKey,
  })

  // ── Hotspot color modes (color-coded-hotspots) ───────────────────────────────

  // FR-05/FR-06: the countable-rule personal stats, the one source of a
  // hotspot's species figure: "My species" and the visited popup's "species
  // recorded" both read it, so the two agree. One O(n) pass, memoized.
  const hotspotPersonalStats = useMemo(
    () => (phase.tag === 'ready' ? buildHotspotPersonalStats(phase.observations) : null),
    [phase],
  )

  // The search centre for the activity pass's proximity ordering (FR-19).
  const hotspotSearchCenter = useMemo(() => {
    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    return isNaN(latNum) || isNaN(lngNum) ? null : { lat: latNum, lng: lngNum }
  }, [lat, lng])

  // The mode-3 controller: inert (zero requests in any form) unless Recent
  // activity is the selected mode on the Hotspots view with a result set.
  const activityView = useHotspotActivity({
    active: viewMode === 'hotspots' && hotspotColorMode === 'activity' && (hotspotPins?.length ?? 0) > 0,
    pins: hotspotPins ?? EMPTY_HOTSPOT_PINS,
    mapBounds,
    searchCenter: hotspotSearchCenter,
    hasEbirdKey,
  })

  // FR-20: quantile tiers over the CURRENT result set's nonzero active-mode
  // values — recomputed on result set / mode / window / answered-set changes
  // (progressive arrivals reshape the breaks, honestly).
  const hotspotTiers = useMemo(() => {
    if (hotspotColorMode === 'default' || !hotspotPins) return computeHotspotTiers([])
    const values: number[] = []
    for (const p of hotspotPins) {
      if (p.kind === 'personal') continue
      if (hotspotColorMode === 'activity') {
        const a = activityView.countFor(p.locId)
        if (a) {
          const v = activityWindow === 7 ? a.count7 : a.count30
          if (v > 0) values.push(v)
        }
      } else if (hotspotPersonalStats) {
        const s = hotspotPersonalStats.get(p.locId)
        if (s) {
          const v = hotspotColorMode === 'mySpecies' ? s.species : s.checklists
          if (v > 0) values.push(v)
        }
      }
    }
    return computeHotspotTiers(values)
  }, [hotspotColorMode, hotspotPins, hotspotPersonalStats, activityView, activityWindow])

  // ONE reading source for every surface — the pin fill, the popup, the
  // in-view list, and the legend states all call this (NFR-10: the legend
  // cannot drift from the map because there is nothing separate to drift).
  const hotspotReadingFor = useCallback(
    (pin: HotspotPin): HotspotReading =>
      hotspotReading(pin, hotspotColorMode, activityWindow, hotspotTiers, hotspotPersonalStats, activityView.countFor),
    [hotspotColorMode, activityWindow, hotspotTiers, hotspotPersonalStats, activityView],
  )

  // The layer's cls map (locId → mode sprite key). Null in default mode — the
  // marker layer then takes its shipped path byte-identical (FR-03).
  const hotspotModeCls = useMemo(() => {
    if (hotspotColorMode === 'default' || !hotspotPins) return null
    const m = new Map<string, string>()
    for (const p of hotspotPins) m.set(p.locId, readingSpriteKey(hotspotReadingFor(p), p.kind))
    return m
  }, [hotspotColorMode, hotspotPins, hotspotReadingFor])

  // Which off-ramp states exist in the current result set (legend rows appear
  // only when in effect, FR-24).
  const hotspotStatesInEffect = useMemo(() => {
    const s = { noData: false, zero: false, quiet: false, unanswered: false }
    if (hotspotColorMode === 'default' || !hotspotPins) return s
    for (const p of hotspotPins) {
      const r = hotspotReadingFor(p)
      if (r.state === 'noData') s.noData = true
      else if (r.state === 'zero') s.zero = true
      else if (r.state === 'quiet') s.quiet = true
      else if (r.state === 'unanswered') s.unanswered = true
    }
    return s
  }, [hotspotColorMode, hotspotPins, hotspotReadingFor])

  // The popup's mode line (FR-25) — handed to HotspotMarkers so the popup
  // reads the same hotspotReading as everything else.
  const hotspotPopupExtra = useCallback((pin: HotspotPin) => {
    const line = hotspotPopupModeLine(hotspotReadingFor(pin), hotspotColorMode, formatLoadedTime, pin.kind)
    if (!line) return null
    const swatchBg = line.swatch === 'ramp' ? `var(--sr-hotspot-${line.tier ?? 1})`
      : line.swatch === 'pale' ? 'var(--sr-hotspot-pale)'
      : line.swatch === 'nodata' ? 'var(--sr-hotspot-nodata)'
      : 'var(--sr-hotspot-unanswered)'
    return (
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Rings on: the ramp reading's swatch becomes the round tier badge
              (same shared HOTSPOT_TIER_ARC spec as the sprites and legend
              minis, NFR-10). Rings off, and every non-ramp swatch state in
              both toggle states: the shipped 10px square, unchanged. */}
          {line.swatch === 'ramp' && hotspotTierRings
            ? <HotspotTierBadge tier={line.tier ?? 1} />
            : <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, border: '1px solid var(--sr-map-pin-stroke)', background: swatchBg, flexShrink: 0 }} />}
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--sr-text)' }}>{line.primary}</span>
        </div>
        {line.secondary && <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 3 }}>{line.secondary}</div>}
        {line.cachedLine && <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 3 }}>{line.cachedLine}</div>}
        {/* FR-22 / QA-23: the visited-state line for unvisited pins, muted,
            closing the mode block (the count and its provenance stay
            contiguous above it). */}
        {line.visitedLine && <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 3 }}>{line.visitedLine}</div>}
      </div>
    )
  }, [hotspotReadingFor, hotspotColorMode, hotspotTierRings])

  // Mode selection: activating any color mode auto-reveals the legend (FR-24,
  // the Designer's call — a new scale with a closed legend is a riddle).
  const handleHotspotModeChange = useCallback((m: HotspotColorMode) => {
    setHotspotColorMode(m)
    setHotspotWindowFlipped(false)
    if (m !== 'default') setLegendVisible(true)
  }, [])

  // Use Tier Rings: RENDERING only (the v0.5.59 cosmetic-toggle rule) — a
  // prop-driven sprite re-bake, never a fetch, never mode/tier/activity state,
  // never a marker-layer remount. The write through the seam is best-effort:
  // the in-session value stands even if persistence fails.
  const handleTierRingsChange = useCallback((on: boolean) => {
    setHotspotTierRings(on)
    storage.setSetting('hotspotTierRings', on).catch(() => {})
  }, [])

  const handleActivityWindowChange = useCallback((w: ActivityWindow) => {
    if (w !== activityWindow) setHotspotWindowFlipped(true)
    setActivityWindow(w)
  }, [activityWindow])

  // ── Actions ───────────────────────────────────────────────────────────────────

  // THE RADIUS IS ALWAYS `radius`, ON EVERY ROUTE INTO THESE HANDLERS.
  //
  // `overrideRadius` (all three handlers): FR-11. "Search this area" derives its
  // own radius from the viewport, and that derived value is what goes out — while
  // `radius` goes on holding whatever the user set in the sidebar, because a
  // press deliberately does not touch their setting (see `applyCenter`).
  //
  // So the argument is not a same-tick staleness workaround, and reading `radius`
  // off the closure instead would not be a rare race: the two values genuinely
  // differ on essentially every derived press, so the request would carry the
  // wrong distance every time. Passing it explicitly is what makes the value
  // sent, the value recorded and the value DRAWN provably the same number.
  // Optional: every shipped caller omits it and gets the state value exactly as
  // before (FR-27).
  //
  // `fromViewport` (all three handlers): this search's centre came from the
  // current map viewport, so its results are already framed and the marker layer
  // must not re-frame them. Optional and falsy by default, so every existing
  // caller behaves exactly as before (FR-27) — including the pin drop and drag,
  // whose props are typed `(lat, lng) => void` and which invoke with exactly two
  // arguments, so they cannot reach either of these trailing parameters.
  const handleFindHotspots = useCallback(async (overrideLat?: number, overrideLng?: number, overrideRadius?: number, fromViewport?: boolean) => {
    const latNum = overrideLat ?? parseFloat(lat)
    const lngNum = overrideLng ?? parseFloat(lng)
    if (isNaN(latNum) || isNaN(lngNum)) { setHotspotsError(validationError('Enter a valid latitude and longitude.')); return }
    // Clearing before the fetch is what leaves the top-centre slot to the
    // loading chip alone: the outcome and the chip are then mutually exclusive
    // in time by construction rather than by remembering to check.
    setHotspotsLoading(true); setHotspotsError(null); setSearchOutcome('')
    try {
      // `!== undefined`, never a truthiness check: 0 is not a radius this app
      // can produce, but a truthy test would silently swap a future 0 for the
      // state value, and the guard costs nothing.
      const radiusMi = overrideRadius !== undefined ? overrideRadius : radius
      const distKm = Math.round(radiusMi * 1.60934)
      const data = await transport.get<{ locId: string; locName: string; lat: number; lng: number }[]>('/map/hotspots', {
        lat: String(latNum), lng: String(lngNum), dist: String(distKm),
      })
      const hotspotLocIds = new Set(data.map(h => h.locId))

      const pins: HotspotPin[] = data.map(h => {
        if (visitedLocIds.has(h.locId)) {
          const loc = obsLocationsByLocId.get(h.locId)
          return { kind: 'visited' as const, locId: h.locId, locName: h.locName, lat: h.lat, lng: h.lng, speciesCount: hotspotPersonalStats?.get(h.locId)?.species ?? 0, lastVisit: loc?.lastDate ?? '' }
        }
        return { kind: 'unvisited' as const, locId: h.locId, locName: h.locName, lat: h.lat, lng: h.lng }
      })

      // Add personal locations within radius.
      // The only place in the three handlers where the radius is read for
      // something other than distKm, and it must read `radiusMi` rather than
      // `radius`: on a derived press those two differ and STAY different, since
      // a press no longer moves the sidebar's Radius control. Using the state
      // value here would filter the personal pins against the sidebar's circle
      // while eBird was asked about the derived one, so the map would show
      // personal locations from a circle nothing was ever searched over. Same
      // circle, one variable.
      for (const [locId, loc] of obsLocationsByLocId.entries()) {
        if (hotspotLocIds.has(locId)) continue
        if (distanceMiles(latNum, lngNum, loc.lat, loc.lng) <= radiusMi) {
          pins.push({ kind: 'personal', locId, locName: loc.locName, lat: loc.lat, lng: loc.lng, obsCount: loc.count, lastVisit: loc.lastDate })
        }
      }

      setHiddenKinds(new Set())
      setHotspotPins(pins); setLegendVisible(true)
      // FR-15 collapses to a three-site invariant because every route to a
      // search funnels through one of these handlers. The write is the last
      // statement of the success path — never in `finally`, which runs on
      // failure too (FR-16), and never before the `await`. The values written
      // are the handler's own locals, captured before the await, so panning
      // mid-flight cannot change what gets recorded (FR-23). Keyed by the
      // HANDLER, never by `viewMode`: at the view-mode-change call site the new
      // mode's handler runs while `viewMode` still holds the OLD value, so a
      // viewMode-keyed write would file the search under the view just left.
      setSearchRecords(prev => ({ ...prev, hotspots: { lat: latNum, lng: lngNum, radiusMi } }))
      // Same batch as setHotspotPins above, so the remounted marker layer reads
      // this on its first render. Written UNCONDITIONALLY (not only when true):
      // a sidebar search after a viewport-derived one must get its framing back.
      setFramedByViewport(prev => ({ ...prev, hotspots: fromViewport === true }))
      // Counts what the SEARCH returned (personal locations included — every pin
      // here is displayed, since setHiddenKinds was just reset).
      setSearchOutcome(searchOutcomeMessage('hotspots', pins.length))
    } catch (err) {
      const e = classifyOverlayError(err, 'Failed to fetch hotspots.')
      setHotspotsError(e)            // unchanged sidebar rendering path (FR-22)
      setSearchOutcome({ text: e.message, kind: 'error' })
    } finally {
      setHotspotsLoading(false)
    }
  }, [lat, lng, radius, visitedLocIds, obsLocationsByLocId, hotspotPersonalStats])

  const handleFindSightings = useCallback(async (overrideLat?: number, overrideLng?: number, overrideRadius?: number, fromViewport?: boolean) => {
    // Any new search starts clean: no bird focus, and a new search number.
    setLinkFocus(null)
    const seq = ++searchSeq.current
    setTargetTypeFilter(new Set())
    const latNum = overrideLat ?? parseFloat(lat)
    const lngNum = overrideLng ?? parseFloat(lng)
    if (isNaN(latNum) || isNaN(lngNum)) { setTargetsError(validationError('Enter a valid latitude and longitude.')); return }

    const useManual = phase.tag === 'ready' && !phase.hasML
    const names = useManual ? [...manualTargets] : targetSpecies.map(t => t.commonName)
    if (names.length === 0) { setTargetsError(validationError('No target species to search for.')); return }

    let codes = names.map(n => speciesCodeMap[n]).filter(Boolean).join(',')
    if (!codes) {
      // Fetch codes on demand if pre-fetch hasn't resolved yet
      try {
        const sciMap = new Map(
          (phase.tag === 'ready' ? [...phase.observations] : []).map(o => [o.commonName, o.scientificName]),
        )
        const species = withNormalizedParents(names.map(n => [n, sciMap.get(n) ?? '']))
        const d = await transport.post<{ codes: Record<string, string> }>('/taxonomy/codes', { species })
        setSpeciesCodeMap(prev => ({ ...prev, ...d.codes }))
        codes = names.map(n => d.codes[n]).filter(Boolean).join(',')
      } catch (err) {
        setTargetsError(classifyOverlayError(err, 'Could not load eBird taxonomy.'))
        return
      }
    }
    if (!codes) { setTargetsError(validationError('No eBird species codes found for the selected species.')); return }

    setTargetsLoading(true); setTargetsError(null); setSearchOutcome('')
    try {
      const radiusMi = overrideRadius !== undefined ? overrideRadius : radius
      const distKm = Math.round(radiusMi * 1.60934)
      const pins = await transport.get<TargetPin[]>('/map/recent-obs', {
        lat: String(latNum), lng: String(lngNum), dist: String(distKm), codes,
      })
      setTargetPins(pins)
      setResultSeq(prev => ({ ...prev, targets: seq }))
      setSearchRecords(prev => ({ ...prev, targets: { lat: latNum, lng: lngNum, radiusMi } }))
      setFramedByViewport(prev => ({ ...prev, targets: fromViewport === true }))
      // What the SEARCH returned, deliberately not a post-filter count. The
      // persistent Time Range and media-type filters can hide rows the search
      // returned, but computing a filtered count here would couple this handler
      // to four filter states and would go stale the instant a filter changed
      // with no new search. The sentence is about the search, not the filter row.
      setSearchOutcome(searchOutcomeMessage('targets', pins.length))
    } catch (err) {
      const e = classifyOverlayError(err, 'Failed to fetch recent sightings.')
      setTargetsError(e)
      setSearchOutcome({ text: e.message, kind: 'error' })
    } finally {
      setTargetsLoading(false)
    }
  }, [lat, lng, radius, phase, targetSpecies, speciesCodeMap, manualTargets])

  const handleFindLifers = useCallback(async (overrideLat?: number, overrideLng?: number, overrideRadius?: number, fromViewport?: boolean) => {
    // Any new search starts clean: no bird focus, and a new search number.
    setLinkFocus(null)
    const seq = ++searchSeq.current
    const latNum = overrideLat ?? parseFloat(lat)
    const lngNum = overrideLng ?? parseFloat(lng)
    if (isNaN(latNum) || isNaN(lngNum)) { setLifersError(validationError('Enter a valid latitude and longitude.')); return }
    if (phase.tag !== 'ready') { setLifersError(validationError('Load your eBird backup in Settings to find nearby lifers.')); return }
    setLifersLoading(true); setLifersError(null); setSearchOutcome('')
    try {
      const radiusMi = overrideRadius !== undefined ? overrideRadius : radius
      const distKm = Math.round(radiusMi * 1.60934)
      // No `codes` param ⇒ the route returns all species in the radius; we then
      // subtract the user's life list and group by location client-side.
      const records = await transport.get<TargetPin[]>('/map/recent-obs', {
        lat: String(latNum), lng: String(lngNum), dist: String(distKm),
      })
      const locations = buildNearbyLifers(records, recordedNames, latNum, lngNum)
      setLiferPins(locations)
      setResultSeq(prev => ({ ...prev, lifers: seq }))
      // recent-obs records already carry eBird speciesCode, so favicons need no
      // extra taxonomy call — merge name → code from the records.
      if (records.length > 0) {
        setSpeciesCodeMap(prev => {
          const next = { ...prev }
          for (const r of records) if (r.speciesCode && !next[r.comName]) next[r.comName] = r.speciesCode
          return next
        })
      }
      setSearchRecords(prev => ({ ...prev, lifers: { lat: latNum, lng: lngNum, radiusMi } }))
      setFramedByViewport(prev => ({ ...prev, lifers: fromViewport === true }))
      // LOCATIONS, not records — the noun this view's sentence names, and what
      // the view actually plots.
      setSearchOutcome(searchOutcomeMessage('lifers', locations.length))
    } catch (err) {
      const e = classifyOverlayError(err, 'Failed to fetch nearby lifers.')
      setLifersError(e)
      setSearchOutcome({ text: e.message, kind: 'error' })
    } finally {
      setLifersLoading(false)
    }
  }, [lat, lng, radius, phase, recordedNames])

  const handleUseMyLocation = useCallback(async () => {
    setGeoError('')
    setIsLocating(true)
    const wasEmpty = !lat && !lng
    try {
      const loc = await getCurrentLocation()
      setLat(loc.lat.toFixed(5))
      setLng(loc.lng.toFixed(5))
      setDetectedLocation({ lat: loc.lat, lng: loc.lng })
      setPanTarget({ lat: loc.lat, lng: loc.lng })
      if (wasEmpty) {
        if (viewMode === 'hotspots') handleFindHotspots(loc.lat, loc.lng)
        else if (viewMode === 'targets') handleFindSightings(loc.lat, loc.lng)
        else if (viewMode === 'lifers') handleFindLifers(loc.lat, loc.lng)
      }
    } catch (err) {
      setGeoError(describeLocationError(err as LocationError))
    } finally {
      setIsLocating(false)
    }
  }, [lat, lng, viewMode, handleFindHotspots, handleFindSightings, handleFindLifers, setPanTarget, setDetectedLocation])

  // ── Widget tap-through (ios-lifer-widgets FR-36 to FR-38) ───────────────────
  // A link request is a parsed, allowlisted value (lib/links/deepLink.ts), so
  // nothing here came from the URL except enum values from a fixed table.
  //
  // Step 1, once per link id and whatever the phase: the view, its Time Range,
  // the media chips and the session radius. They are applied even when the
  // search cannot run, so the view is left as the link described it (FR-38).
  // The radius is SESSION state, the same setter the sidebar's Radius control
  // uses; the saved `map-defaults.dist` is not written.
  //
  // Step 2 waits for the files and the key status (FR-37: on a cold start the
  // link lands before the backup has loaded), then marks the link applied and
  // either stops at the view's own setup message or key notice (FR-38), or
  // runs "Use my location" and that view's search UNCONDITIONALLY, unlike
  // `handleUseMyLocation`, which searches only when no center was set (FR-36).
  // A link carrying the Default Location marker (widget-measure-from-choice)
  // searches from the saved Default Location instead, with no location read.
  // The chips are set again AFTER `handleFindSightings` is called, because its
  // first statement clears them; React batches the two and the link's wins.
  //
  // Every state change is deferred to a microtask (the SpeciesDetail
  // requested-species pattern), so nothing is set synchronously in the effect.
  const viewedLinkRef = useRef<number | null>(null)
  const appliedLinkRef = useRef<number | null>(null)
  useEffect(() => {
    const link = linkRequest
    if (!link || appliedLinkRef.current === link.id) return
    const chips = link.view === 'targets' ? LINK_MEDIA_CHIPS[link.media] : null
    if (viewedLinkRef.current !== link.id) {
      viewedLinkRef.current = link.id
      queueMicrotask(() => {
        setViewMode(link.view)
        setLinkFocus(null)
        // The landing starts now, whatever is still loading; any previous
        // outcome leaves the top-centre slot the chip shares with it.
        setLinkLanding({
          id: link.id, view: link.view, bird: link.bird, fromPoint: link.point !== undefined || link.fromDefault === true,
        })
        setSearchOutcome('')
        setGeoError('')
        setRetainSearchBtn(false)
        if (link.view === 'lifers') setLiferWindow(link.window)
        else setTargetViewMode(link.window)
        // An alert link (ios-alerts, schema.md 5.4) carries the check's own
        // radius; a widget link applies the widget's fixed 25. Session state
        // either way: `map-defaults` is never written here (FR-31).
        setRadius(link.radiusMi ?? WIDGET_RADIUS_MI)
        if (chips) setTargetTypeFilter(new Set(chips))
      })
    }
    if (phase.tag === 'loading-saved' || hasEbirdKey === null) return
    appliedLinkRef.current = link.id
    queueMicrotask(() => onLinkRequestApplied?.(link.id))
    // Ends this link's landing, and never a newer link's.
    const endLanding = () => setLinkLanding(prev => (prev && prev.id === link.id ? null : prev))
    if (phase.tag !== 'ready' || hasEbirdKey === false) {
      // The view's own setup message or key notice takes over.
      queueMicrotask(endLanding)
      return
    }
    const findLifers = handleFindLifers
    const findSightings = handleFindSightings
    // THE ALERT BRANCH (ios-alerts, schema.md 5.4, FR-31 / FR-37): an alert
    // link searches from the check's point with the check's radius, so no
    // location is read at all. The saved Default Location and Radius stay as
    // they were. `show=all` centers on the sighting with every lifer shown (the
    // notification tap); `show=one` is the widget bird tap's shape, that species
    // alone beside Show all (an inbox row).
    if (link.point && link.radiusMi !== undefined && link.view === 'lifers') {
      const point = link.point
      const radiusMi = link.radiusMi
      queueMicrotask(async () => {
        try {
          setLat(point.lat.toFixed(5))
          setLng(point.lng.toFixed(5))
          setDetectedLocation(null)
          setPanTarget({ lat: point.lat, lng: point.lng })
          const search = findLifers(point.lat, point.lng, radiusMi)
          if (link.bird) {
            setLinkFocus({
              speciesCode: link.bird.speciesCode, locId: link.bird.locId, searchId: searchSeq.current,
              mode: link.show === 'one' ? 'only' : 'center', radiusMi,
            })
          }
          await search
        } finally {
          endLanding()
        }
      })
      return
    }
    queueMicrotask(async () => {
      try {
        // THE DEFAULT LOCATION BRANCH (widget-measure-from-choice): the
        // widget's list was measured from the saved Default Location (chosen,
        // or as My location's fallback), so the search runs from that saved
        // point and reads no location, and the listed bird is on the map. Read
        // through the hand-over's own shape rule, so the map's point is the
        // widget's point. None saved, or a read that fails: the link lands as
        // a link without the marker always has, from here. Without the marker
        // nothing is awaited here, so that path is unchanged to the tick.
        const saved = link.fromDefault
          ? await storage.getSetting<unknown>('map-defaults').then(readDefaultLocation, () => null)
          : null
        if (!saved) setIsLocating(true)
        // Bounded here, because the iOS location plugin ignores its own
        // timeout option (lib/location.ts): without this a fix that never
        // comes would leave the landing up forever. Past the bound the landing
        // ends in the existing timeout message and a late fix is ignored.
        const loc = saved ?? await boundedLocation(getCurrentLocation(), LANDING_LOCATION_BOUND_MS)
        setLat(loc.lat.toFixed(5))
        setLng(loc.lng.toFixed(5))
        // No device dot when nothing asked where the phone was.
        setDetectedLocation(saved ? null : { lat: loc.lat, lng: loc.lng })
        setPanTarget({ lat: loc.lat, lng: loc.lng })
        const search = link.view === 'lifers'
          ? findLifers(loc.lat, loc.lng, WIDGET_RADIUS_MI)
          : findSightings(loc.lat, loc.lng, WIDGET_RADIUS_MI)
        if (link.view === 'targets') setTargetTypeFilter(new Set(chips))
        // A bird tap (Stage 8): focus the species for exactly the search just
        // started. The handler's own synchronous prefix cleared the old focus
        // and took the next search number, and this runs after it in the same
        // batch, so this focus wins and a later search cannot inherit it.
        if (link.bird) {
          setLinkFocus({ speciesCode: link.bird.speciesCode, locId: link.bird.locId, searchId: searchSeq.current })
        }
        setIsLocating(false)
        // The handlers settle on success and failure alike (their own
        // try/catch), so the landing ends when the results, the focused bird,
        // the species-absent line or the failure message are on the map.
        await search
      } catch (err) {
        setGeoError(describeLocationError(err as LocationError))
      } finally {
        setIsLocating(false)
        endLanding()
      }
    })
  }, [linkRequest, phase.tag, hasEbirdKey, handleFindLifers, handleFindSightings, onLinkRequestApplied, setPanTarget])

  // The landing's one announcement, EFFECT-OWNED: set once per link, in a
  // polite live region that is always mounted, and emptied when the landing
  // ends. The chip itself is aria-hidden while it shows the landing, so the
  // phases it covers are never re-announced.
  const landingName = linkLanding?.bird ? nameForCode(linkLanding.bird.speciesCode, speciesCodeMap) : null
  const landingLine = linkLanding ? landingText(linkLanding.view, landingName, linkLanding.bird !== undefined, linkLanding.fromPoint === true) : ''
  const [landingAnnouncement, setLandingAnnouncement] = useState('')
  const announcedLandingRef = useRef<number | null>(null)
  useEffect(() => {
    if (!linkLanding) {
      if (announcedLandingRef.current !== null) {
        announcedLandingRef.current = null
        queueMicrotask(() => setLandingAnnouncement(''))
      }
      return
    }
    if (announcedLandingRef.current === linkLanding.id) return
    announcedLandingRef.current = linkLanding.id
    const line = landingLine
    queueMicrotask(() => setLandingAnnouncement(line))
  }, [linkLanding, landingLine])

  // The bird-tap landing, once per focused search (ios-lifer-widgets Stage 8).
  // When the focused search's results arrive: select the listed sighting (its
  // popup opens) and center the map on it, AFTER the markers' own fit (a
  // parent's effect runs after its children's, and the pan is a further commit
  // on top); or, when the species is not in the results, clear the focus so the
  // view shows everything and say so in the statement line. Deferred to a
  // microtask like the link effect above, so nothing is set synchronously here.
  const settledFocusRef = useRef<number | null>(null)
  useEffect(() => {
    if (!linkFocus || settledFocusRef.current === linkFocus.searchId) return
    const isLifers = linkFocus.searchId === resultSeq.lifers
    const result = isLifers ? liferFocus : linkFocus.searchId === resultSeq.targets ? targetFocus : null
    if (!result || result.kind === 'none') return
    settledFocusRef.current = linkFocus.searchId
    if (result.kind === 'focused' || result.kind === 'centered') {
      const t = result.target
      queueMicrotask(() => {
        if (isLifers) setSelectedLiferLocId(t.locId)
        else setSelectedTargetLocId(t.locId)
        setPanTarget({ lat: t.lat, lng: t.lng })
      })
    } else {
      const name = nameForCode(linkFocus.speciesCode, speciesCodeMap)
      queueMicrotask(() => {
        setLinkFocus(null)
        setSearchOutcome(focusAbsentStatement(name, isLifers ? 'lifers' : 'targets', linkFocus.radiusMi))
      })
    }
  }, [linkFocus, resultSeq, liferFocus, targetFocus, speciesCodeMap, setPanTarget])

  // "Only {name} · Show all": clears the species filter and closes the popup,
  // keeping the search; the markers re-fit to every result on their own (their
  // key follows the displayed count). No request.
  const activeFocus = viewMode === 'lifers' ? liferFocus : viewMode === 'targets' ? targetFocus : null
  const showAllFromFocus = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const hadFocus = document.activeElement === e.currentTarget
    const cluster = e.currentTarget.closest('.sr-map-fab-cluster')
    setLinkFocus(null)
    setSelectedLiferLocId(null)
    setSelectedTargetLocId(null)
    // The pill leaves with its job done; keep a keyboard user in the cluster
    // rather than on <body>.
    if (hadFocus && cluster) {
      window.setTimeout(() => {
        const next = cluster.querySelector<HTMLElement>('button:not([aria-disabled="true"])')
        next?.focus()
      }, 0)
    }
  }, [])

  // Set the shared search center from a dropped/dragged map pin (right-click or
  // long-press), then re-run the active view's search — the "drop a pin to see
  // what's there" path. Session-only: it updates the in-session center, never the
  // saved default (map-defaults), exactly like "Use my location".
  //
  // `radiusMi` (FR-10, FR-11): "Search this area" derives a radius as well as a
  // centre. The CENTRE is adopted into the sidebar's coordinate boxes below; the
  // RADIUS is FORWARDED TO THE HANDLER AND NOWHERE ELSE.
  //
  // THIS FUNCTION MUST NEVER CALL setRadius. The user was asked whether a press
  // should also move their Radius setting and chose to keep it: the sidebar's
  // Radius control belongs to the user, and only that control writes it. So the
  // radius a press SENDS and the radius the sidebar SHOWS are allowed to differ,
  // deliberately — the drawn searched-area circle (FR-17) is what tells the user
  // the size that was actually used, and the sidebar goes on saying what they
  // set. A `setRadius` call here would silently overwrite their setting on every
  // press; MapExplorerSearchThisArea.test.tsx pins its absence structurally.
  //
  // Forwarding it explicitly is now load-bearing in a STRONGER way than when the
  // sidebar was adopting it. Before, the two agreed after the write and the
  // argument only bridged a same-tick staleness. Now they genuinely differ, so a
  // handler reading `radius` off its own closure would send the wrong distance on
  // every single press rather than on a first one — see the handlers' comment.
  //
  // OPTIONAL, and `!== undefined` rather than a truthiness test at the point of
  // use inside each handler. Every shipped caller omits it and gets the state
  // radius exactly as before: the pin drop and drag (`onDrop={applyCenter}` /
  // `onMove={applyCenter}`) are typed `(lat: number, lng: number) => void` and
  // invoke with exactly two arguments (useMapLongPressDrop.ts, MapControls.tsx),
  // so they cannot reach either trailing parameter and keep their results fit —
  // the shipped behaviour. Only the "Search this area" press passes both.
  //
  // `fromViewport` is forwarded, not interpreted.
  const applyCenter = useCallback((latNum: number, lngNum: number, radiusMi?: number, fromViewport?: boolean) => {
    setLat(latNum.toFixed(5))
    setLng(lngNum.toFixed(5))
    if (viewMode === 'hotspots') {
      if (!hotspotsLoading && hasEbirdKey !== false) handleFindHotspots(latNum, lngNum, radiusMi, fromViewport)
    } else if (viewMode === 'targets') {
      if (!targetsLoading && hasEbirdKey !== false && phase.tag === 'ready') handleFindSightings(latNum, lngNum, radiusMi, fromViewport)
    } else if (viewMode === 'lifers') {
      if (!lifersLoading && hasEbirdKey !== false && phase.tag === 'ready') handleFindLifers(latNum, lngNum, radiusMi, fromViewport)
    }
  }, [viewMode, hotspotsLoading, targetsLoading, lifersLoading, hasEbirdKey, phase, handleFindHotspots, handleFindSightings, handleFindLifers])

  // ── Render ────────────────────────────────────────────────────────────────────

  // The loading phase used to be an early `return` of a bare centred spinner.
  // It is folded into the one tree below instead, so the load-failure live region
  // sits at a FIXED position in the map area across every phase this tab can be
  // in and React reconciles it to the same DOM node -- a region that is created
  // along with its message does not announce (DECISIONS.md v0.5.83), and
  // `loading-saved -> error` is exactly how a first-load failure arrives here.
  // The mode bar and the sidebar stay gated off while loading, and the spinner is
  // centred in a map area that fills the tab, so the loading view renders exactly
  // as it did before; `mapMounted` is false during loading, so every control that
  // presupposes a map (the FAB cluster's contents, the search-area button) stays
  // absent as it was under the early return.
  const isLoadingSaved = phase.tag === 'loading-saved'
  const isSetupRequired = phase.tag === 'setup-required'
  const loadErrorMessage = phase.tag === 'error' ? phase.message : null
  // The two branches below that replace <SnowMap> — with <SetupRequired> when no
  // backup is stored, with the load-failure panel when one is stored but unusable.
  // The location FAB is gated on this and on nothing else: "is there a map", never
  // "is there data" (FR-02), so it stays absent for both, for the same reason: no
  // MapEffects is mounted to consume a panTarget either way.
  const mapMounted = !isLoadingSaved && !((isSetupRequired || loadErrorMessage !== null) && viewMode === 'sightings')

  // THE PHONE-TIER STILL (map-scroll-on-phones D-14). The panel's phone-tier
  // floor is 300px on every platform, which keeps the page from scrolling under
  // the live map at every measured size at 100% text. Where the window still
  // cannot hold the panel (it is on that floor: a small phone at large text),
  // the map is a still with the same opener the other maps use, INSIDE the
  // panel's fixed height, and opening it is the tab's own fullscreen through
  // `onToggleFullscreen`. So "the page never scrolls under a live map on the
  // phone tier" holds at every text size. The reading is the panel's own height
  // against its own floor (lib/mapPanelChrome.ts), which nothing the still adds
  // can move. The panel is App's element, this component's parent, so it is
  // taken from the root's callback ref as STATE (ui.md v1.0.17).
  const [explorerPanel, setExplorerPanel] = useState<HTMLElement | null>(null)
  const explorerRootRef = useCallback((node: HTMLDivElement | null) => {
    setExplorerPanel(node?.parentElement ?? null)
  }, [])
  const panelOnFloor = usePanelOnFloor(explorerPanel, isPhoneWidth && !isFullscreen)
  const explorerStill = panelOnFloor && mapMounted && !sidebarOpen && !!onToggleFullscreen
  const [stillOpener, setStillOpener] = useState<HTMLButtonElement | null>(null)
  const openedFromStill = useRef(false)
  const openFromStill = useCallback(() => {
    if (isFullscreen || !onToggleFullscreen) return
    openedFromStill.current = true
    onToggleFullscreen()
  }, [isFullscreen, onToggleFullscreen])
  const stillOpenerHost = useMemo(
    () => ({ stillTier: explorerStill, open: openFromStill, registerOpener: setStillOpener }),
    [explorerStill, openFromStill],
  )
  // Focus follows the round trip, after each commit, and only on a CHANGE of
  // `isFullscreen`: opened from the still, it lands on the fullscreen exit (the
  // opener has just left the layout); back from fullscreen onto the still, it
  // returns to the opener, read back, with the page's offset left where it is.
  // Leaving the tab collapses fullscreen too; the opener is then in a hidden
  // panel and refuses focus, so nothing moves. The opener MOUNTS in the exit
  // commit (it is not rendered while fullscreen), so its registration arrives a
  // render later: the request is held until it does, and dropped if the still
  // does not come back.
  const shownFullscreen = useRef(!!isFullscreen)
  const focusOpenerPending = useRef(false)
  useEffect(() => {
    const now = !!isFullscreen
    if (shownFullscreen.current !== now) {
      shownFullscreen.current = now
      if (now) {
        focusOpenerPending.current = false
        if (openedFromStill.current) fullscreenButtonRef.current?.focus()
        openedFromStill.current = false
        return
      }
      focusOpenerPending.current = true
    }
    if (!focusOpenerPending.current) return
    if (!explorerStill) { focusOpenerPending.current = false; return }
    if (!stillOpener?.isConnected) return
    focusOpenerPending.current = false
    stillOpener.focus({ preventScroll: true })
  }, [isFullscreen, explorerStill, stillOpener])
  // One name on all four views: the promise is identical everywhere. On the three
  // centre views the same press MAY also run a search, but only when both
  // coordinate fields were empty — a condition the user cannot see, so a name
  // promising a search would be a lie whenever they are already filled.
  // Both strings are pairwise distinct from the share pin's ("Drop a pin at the
  // map center" / "Move the pin to the map center") and the fullscreen toggle's
  // ("Enter fullscreen" / "Exit fullscreen") — FR-07.
  const locateLabel = isLocating ? 'Finding your location' : 'Center the map on my location'

  const CenterPointControl = (
    <div style={{ marginBottom: 16 }}>
      {/* Absent on Android under location branch B (FR-56): the place search
          below is then the way to move the map, and nothing names location. */}
      {showLocationControls() && <Button
        onClick={handleUseMyLocation}
        disabled={isLocating}
        style={{
          display: 'flex', alignItems: 'center', gap: 7,
          width: '100%', height: 34, padding: '0 12px',
          background: isLocating ? 'var(--sr-surface-subtle)' : 'none',
          border: '1.5px solid var(--sr-border)',
          borderRadius: 6, fontSize: '0.78125rem', fontWeight: 500,
          fontFamily: 'inherit',
          color: isLocating ? 'var(--sr-text-muted)' : 'var(--sr-text)',
          cursor: isLocating ? 'default' : 'pointer',
          marginBottom: 8, boxSizing: 'border-box',
        }}
      >
        {isLocating
          ? <Loader2 size={13} strokeWidth={2} className="spin" style={{ color: 'var(--sr-accent)', flexShrink: 0 }} />
          : <LocateFixed size={13} strokeWidth={2} style={{ color: 'var(--sr-accent)', flexShrink: 0 }} />
        }
        {isLocating ? 'Locating…' : 'Use my location'}
      </Button>}
      {/* Visible text only — no role="alert". The on-map .sr-map-geo-error region
          is the app's single announcer for this value (FR-15): on a desktop
          centre view this block and that region are both on screen at once, and
          two live regions carrying the same string would read it twice. The
          duplicate VISIBLE copy is accepted and deliberate; FR-15 constrains
          announcements, not copies. */}
      {geoError && <div style={{ fontSize: '0.6875rem', color: 'var(--sr-error)', marginBottom: 6 }}>{geoError}</div>}
      <div style={{ display: 'flex', gap: 6 }}>
        <input className="sr-input-16" type="number" placeholder="Latitude" aria-label="Latitude" value={lat} onChange={e => { setLat(e.target.value); setDetectedLocation(null) }}
          style={{ flex: 1, height: 34, padding: '0 8px', border: '1.5px solid var(--sr-border)', borderRadius: 6, fontSize: '0.75rem', fontFamily: 'inherit', color: 'var(--sr-text)', background: 'var(--sr-surface)', minWidth: 0 }} />
        <input className="sr-input-16" type="number" placeholder="Longitude" aria-label="Longitude" value={lng} onChange={e => { setLng(e.target.value); setDetectedLocation(null) }}
          style={{ flex: 1, height: 34, padding: '0 8px', border: '1.5px solid var(--sr-border)', borderRadius: 6, fontSize: '0.75rem', fontFamily: 'inherit', color: 'var(--sr-text)', background: 'var(--sr-surface)', minWidth: 0 }} />
      </div>
      <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
        Tip: right-click the map (or long-press on touch) to drop the center here, then drag the pin to fine-tune.
      </div>
    </div>
  )

  const RadiusControl = (
    <div style={{ marginBottom: 16 }}>
      <SidebarLabel>Radius</SidebarLabel>
      {/* Derived from RUNGS rather than a second literal copy of the same
          ladder. Two copies in two files is the drift hazard VIEWPORT_PAD_FRAC's
          own comment was written about, and a drift HERE would desynchronize
          what "Search this area" snaps to from what this control can display —
          exactly the disagreement FR-10 forbids. Renders byte-identically: same
          four options, same labels, same order, pinned by a component test. */}
      <SegControl
        options={RUNGS.map(r => ({ value: String(r), label: `${r} mi` }))}
        value={String(radius)}
        onChange={v => setRadius(Number(v))}
      />
    </div>
  )

  // ── Sidebar content per mode ──────────────────────────────────────────────────

  // Shared atlas overlay controls (atlas blocks + shade-by-breeding + textures +
  // legend). Rendered in all three mode sidebars; the map layer itself already
  // renders in every mode. State is shared across modes.
  const atlasOverlayControls = (
    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
      <SidebarLabel>Map Overlays</SidebarLabel>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>California atlas blocks</span>
        <Button
          type="button"
          role="switch"
          aria-checked={atlasEnabled}
          aria-label="Show California atlas blocks"
          onClick={handleToggleAtlas}
          style={{
            width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
            background: atlasEnabled ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
            position: 'relative', cursor: 'pointer', transition: 'background 0.15s',
          }}
        >
          <span style={{
            position: 'absolute', top: 2, left: atlasEnabled ? 22 : 2, width: 20, height: 20,
            borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
          }} />
        </Button>
      </div>
      <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
        {atlasLoading
          ? 'Loading atlas blocks…'
          : 'California Breeding Bird Atlas blocks. Shown for the current map area.'}
      </div>

      {/* Shade-by-breeding toggle — only when the atlas overlay is on */}
      {atlasEnabled && (() => {
        const backupReady = phase.tag === 'ready'
        return (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, opacity: backupReady ? 1 : 0.55 }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>Shade by My Highest Breeding Code</span>
              <Button
                type="button"
                role="switch"
                aria-checked={shadeByBreeding}
                aria-label="Shade atlas blocks by my highest breeding code"
                title="Only one shading shows at a time: turning this on switches off county shading."
                disabled={!backupReady}
                onClick={() => backupReady && handleShadeBreeding()}
                style={{
                  width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
                  background: shadeByBreeding ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
                  position: 'relative', cursor: backupReady ? 'pointer' : 'not-allowed', transition: 'background 0.15s',
                }}
              >
                <span style={{
                  position: 'absolute', top: 2, left: shadeByBreeding ? 22 : 2, width: 20, height: 20,
                  borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
                }} />
              </Button>
            </div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
              {backupReady
                ? "Based only on breeding codes you've personally entered."
                : 'Load your eBird backup in Settings to use this.'}
              {backupReady && shadeByCounty && ' Turning this on switches off county shading.'}
            </div>
            {shadeByBreeding && backupReady && (
              <>
                {/* Use Textures — per-tier hatch patterns; off by default (colorblind aid) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>Use Textures</span>
                  <Button
                    type="button"
                    role="switch"
                    aria-checked={useTextures}
                    aria-label="Use textures on shaded atlas blocks"
                    onClick={() => setUseTextures(v => !v)}
                    style={{
                      width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
                      background: useTextures ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
                      position: 'relative', cursor: 'pointer', transition: 'background 0.15s',
                    }}
                  >
                    <span style={{
                      position: 'absolute', top: 2, left: useTextures ? 22 : 2, width: 20, height: 20,
                      borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
                    }} />
                  </Button>
                </div>
                <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
                  Adds a distinct hatch per level so blocks are distinguishable without color.
                </div>

                <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {([
                    { tier: 4, label: 'Confirmed (nest / young)' },
                    { tier: 3, label: 'Confirmed (nest building)' },
                    { tier: 2, label: 'Probable' },
                    { tier: 1, label: 'Possible' },
                  ] as const).map(row => (
                    <div key={row.tier} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem' }}>
                      {useTextures
                        ? <TierHatchSwatch tier={row.tier} />
                        : (
                          <svg width="24" height="14" style={{ flexShrink: 0, border: '1px solid var(--sr-border-medium)', borderRadius: 3 }}>
                            <rect width="24" height="14" className={`sr-atlas-fill-${row.tier}`} />
                          </svg>
                        )}
                      <span style={{ color: 'var(--sr-text-muted)' }}>{row.label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )
      })()}

      {/* ── County Lines & Shading ─────────────────────────────────────────── */}
      <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>County lines</span>
          <Button
            type="button"
            role="switch"
            aria-checked={countyLinesEnabled}
            aria-label="Show US county lines"
            onClick={handleToggleCounty}
            style={{
              width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
              background: countyLinesEnabled ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
              position: 'relative', cursor: 'pointer', transition: 'background 0.15s',
            }}
          >
            <span style={{
              position: 'absolute', top: 2, left: countyLinesEnabled ? 22 : 2, width: 20, height: 20,
              borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
            }} />
          </Button>
        </div>
        <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4, display: 'flex', alignItems: 'center', gap: 7 }}>
          {countyLoading && <Loader2 size={13} className="spin" aria-hidden="true" />}
          {countyLoading ? 'Loading county boundaries…' : 'US county boundaries, shown for the current map area.'}
        </div>

        {countyLinesEnabled && (() => {
          const backupReady = phase.tag === 'ready'
          return (
            <div style={{ marginTop: 12 }}>
              {/* Shade counties (D-401 rename — the toggle now governs three
                  metrics) — disabled without a loaded backup (FR-04) */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, opacity: backupReady ? 1 : 0.55 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>Shade counties</span>
                <Button
                  type="button"
                  role="switch"
                  aria-checked={shadeByCounty}
                  aria-label="Shade counties by the selected metric"
                  title="Only one shading shows at a time: turning this on switches off atlas shading."
                  aria-disabled={!backupReady}
                  disabled={!backupReady}
                  onClick={() => backupReady && handleShadeCounty()}
                  style={{
                    width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
                    background: shadeByCounty ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
                    position: 'relative', cursor: backupReady ? 'pointer' : 'not-allowed', transition: 'background 0.15s',
                  }}
                >
                  <span style={{
                    position: 'absolute', top: 2, left: shadeByCounty ? 22 : 2, width: 20, height: 20,
                    borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
                  }} />
                </Button>
              </div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
                {backupReady
                  ? (countyMetric === 'completeness' && shadeByCounty
                      ? 'Tints each county by how complete your county list is: your backup measured against everything reported on eBird.'
                      : 'Tints each county by your own count there, drawn only from your loaded backup.')
                  : 'Load your eBird backup in Settings to use this.'}
                {backupReady && shadeByBreeding && ' Turning this on switches off atlas shading.'}
              </div>

              {shadeByCounty && backupReady && (
                <>
                  <div style={{ marginTop: 10 }}>
                    <SegControl
                      ariaLabel="Choropleth metric"
                      options={[
                        { value: 'species', label: 'Species' },
                        { value: 'records', label: 'Checklists' },
                        { value: 'completeness', label: 'Completeness' },
                      ]}
                      value={countyMetric}
                      onChange={v => setCountyMetric(v as CountyShadeMetric)}
                    />
                  </div>

                  {/* Point-of-use disclosure (FR-34): only while Completeness is
                      selected — this is the one county metric that needs network
                      + the user's eBird key. */}
                  {countyMetric === 'completeness' && (
                    <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', marginTop: 10, fontSize: '0.6875rem', color: 'var(--sr-text-muted)', lineHeight: 1.45 }}>
                      <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                      <span>
                        Unlike Species and Checklists, Completeness needs a network connection and your
                        eBird API key. Counties you've fetched are cached for 30 days.
                      </span>
                    </div>
                  )}
                  {countyMetric === 'completeness' && hasEbirdKey === false && (
                    <OfflineMessage kind="no-key" message={EBIRD_NO_KEY_MESSAGE} compact style={{ marginTop: 10 }} />
                  )}

                  {/* Use Textures — per-tier crosshatch density; off by default (colorblind aid) */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--sr-text)' }}>Use Textures</span>
                    <Button
                      type="button"
                      role="switch"
                      aria-checked={useCountyTextures}
                      aria-label="Use textures on shaded counties"
                      onClick={() => setUseCountyTextures(v => !v)}
                      style={{
                        width: 44, height: 24, borderRadius: 12, border: 'none', flexShrink: 0,
                        background: useCountyTextures ? 'var(--sr-accent)' : 'var(--sr-border-medium)',
                        position: 'relative', cursor: 'pointer', transition: 'background 0.15s',
                      }}
                    >
                      <span style={{
                        position: 'absolute', top: 2, left: useCountyTextures ? 22 : 2, width: 20, height: 20,
                        borderRadius: '50%', background: 'var(--sr-switch-thumb)', transition: 'left 0.15s',
                      }} />
                    </Button>
                  </div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
                    Adds a distinct hatch density per level so counties are distinguishable without color.
                  </div>

                  {countyMetric === 'completeness' ? (
                    // FR-27: fixed 0–100% band legend — the quantile legend below
                    // is untouched for Species/Checklists (FR-06).
                    <CountyCompletenessLegend useTextures={useCountyTextures} />
                  ) : countyTiers.legend.length === 0 ? (
                    <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start', marginTop: 12, fontSize: '0.75rem', color: 'var(--sr-text-muted)', lineHeight: 1.5 }}>
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                      <span>No recorded counties to shade. Add records or load a backup with county data to see the choropleth.</span>
                    </div>
                  ) : (
                    <div style={{ marginTop: 12 }} aria-live="polite">
                      <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sr-text-muted)', marginBottom: 8 }}>
                        {COUNTY_METRIC_META[countyMetric].title}
                      </div>
                      {countyTiers.legend.map((row, i) => {
                        const isLast = i === countyTiers.legend.length - 1
                        const range = isLast ? `${row.min.toLocaleString()}+` : row.min === row.max ? `${row.min.toLocaleString()}` : `${row.min.toLocaleString()}–${row.max.toLocaleString()}`
                        return (
                          <div key={row.tier} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                            {useCountyTextures
                              ? <CountyDensitySwatch tier={row.tier as CountyTier} />
                              : <span aria-hidden="true" style={{ width: 26, height: 15, borderRadius: 3, flexShrink: 0, border: '1px solid var(--sr-border-medium)', background: `var(--sr-county-${row.tier})` }} />}
                            <span style={{ fontSize: '0.75rem', color: 'var(--sr-text)' }}>
                              {range}{i === 0 && <span style={{ color: 'var(--sr-text-muted)' }}> {COUNTY_METRIC_META[countyMetric].unit}</span>}
                            </span>
                          </div>
                        )
                      })}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8, marginBottom: 6 }}>
                        <span aria-hidden="true" style={{ width: 26, height: 15, borderRadius: 3, flexShrink: 0, border: '1px dashed var(--sr-border-medium)', background: 'transparent' }} />
                        <span style={{ fontSize: '0.75rem', color: 'var(--sr-text)' }}>
                          No records <span style={{ color: 'var(--sr-text-muted)' }}>(outline only)</span>
                        </span>
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.45 }}>
                        Ranges are quantiles of <em>your</em> non-zero counties, so the breaks shift with your data.
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })()}
      </div>
    </div>
  )

  const sightingsSidebar = (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {/* Collapsible filter panel */}
        <div>
          <Button
            onClick={() => { setFilterOpen(o => !o); setPanelSettled(false) }}
            aria-expanded={filterOpen}
            aria-controls="sr-map-filter-panel"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '12px 16px',
              background: 'none', border: 'none',
              borderBottom: `1px solid var(--sr-border)`,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <span style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--sr-text-muted)' }}>Filters</span>
            <ChevronDown size={14} style={{ color: 'var(--sr-text-muted)', transform: filterOpen ? 'none' : 'rotate(-90deg)', transition: 'transform 0.2s', flexShrink: 0 }} />
          </Button>
          {/* Animated with grid-template-rows 0fr/1fr (no hard max-height cap), so
              added filters can never overflow a clamp and become unreachable. The
              collapsed content is `inert` — clipped-to-zero controls would
              otherwise remain invisible tab stops.

              The inner clip exists ONLY for that open/close animation, so it
              applies only then (improve: searchable-species-pickers): once the
              grid-rows transition finishes with the panel open, the wrapper
              releases to overflow visible so the Species picker's absolutely
              positioned listbox paints past the panel's bottom edge and stays
              reachable in the sidebar / phone-sheet scrollport. transitionend is
              gated to this element AND the grid-template-rows property, because
              the event bubbles: the combobox's own border-color / chevron
              transitions inside the panel must never release the clip early.
              Closing re-clips instantly (panelSettled clears on every toggle) so
              the collapse animation still clips. The listbox can only open while
              the panel is open (collapsed content is inert), so the release
              window covers every reachable case; under reduced motion the
              transition still runs (the global rule shortens durations, it does
              not remove transitions), so transitionend still fires. */}
          <div
            id="sr-map-filter-panel"
            onTransitionEnd={e => {
              if (e.target === e.currentTarget && e.propertyName === 'grid-template-rows' && filterOpen) setPanelSettled(true)
            }}
            style={{ display: 'grid', gridTemplateRows: filterOpen ? '1fr' : '0fr', transition: 'grid-template-rows 0.25s ease', borderBottom: filterOpen ? '1px solid var(--sr-border)' : 'none' }}
          >
            <div inert={!filterOpen} style={{ overflow: filterOpen && panelSettled ? 'visible' : 'hidden', minHeight: 0 }}>
            <div style={{ padding: '10px 16px 14px' }}>
              {/* Species — the shared type-to-find picker at the panel register
                  (size="panel" maps onto SELECT_STYLE's 34px numbers), replacing
                  the scroll-only native select. The "All species" clearing row
                  keeps the filter clearable, and .sr-input-16 rides the
                  className prop onto the <input> itself (the iOS no-zoom guard
                  is inert anywhere else). */}
              <div style={{ marginBottom: 12 }}>
                <SidebarLabel ctlRem="0.8125rem">Species</SidebarLabel>
                <SpeciesCombobox
                  options={speciesOptions}
                  value={speciesFilter || null}
                  onChange={n => setSpeciesFilter(n ?? '')}
                  allLabel="All species"
                  placeholder="All species"
                  ariaLabel="Species"
                  size="panel"
                  className="sr-input-16"
                />
                {/* Pins on the map beside a Species tile of 0 (a slash, spuh,
                    hybrid or escapee picked just above) is right but reads as a
                    fault, so say why. Nothing is drawn when no sighting matches.
                    It scrolls with the filters: in the pinned stats footer it
                    took the scrolling area's height on a small phone with large
                    text (D-02). */}
                {stats.obs > 0 && stats.species === 0 && (
                  <p style={{ margin: '6px 0 0', fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
                    {NO_COUNTED_SIGHTING_NOTE}
                  </p>
                )}
              </div>
              {/* Date range */}
              <div style={{ marginBottom: 12 }}>
                <SidebarLabel ctlRem="0.75rem">Date Range</SidebarLabel>
                {/* The shared pair at this panel's 34px register: side by side on
                    desktop as before; on a phone the joined From / To pair, with
                    the words inside and the accent tint when set
                    (county-date-filter-mobile). */}
                <DateRangeFields
                  register="map-sidebar"
                  from={dateFrom}
                  to={dateTo}
                  onFrom={setDateFrom}
                  onTo={setDateTo}
                />
              </div>
              {/* County */}
              {allCounties.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <SidebarLabel ctlRem="0.8125rem">County</SidebarLabel>
                  <select className="sr-input-16" aria-label="County" value={countyFilter} onChange={e => setCountyFilter(e.target.value)} style={SELECT_STYLE}>
                    <option value="">All counties</option>
                    {allCounties.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              {/* Breeding Code */}
              <div style={{ marginBottom: 12 }}>
                <SidebarLabel>Breeding Code</SidebarLabel>
                <SegControl
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'possible', label: 'Possible' },
                    { value: 'probable', label: 'Probable' },
                    { value: 'confirmed', label: 'Confirmed' },
                  ]}
                  value={breedingFilter}
                  onChange={v => setBreedingFilter(v as BreedingFilter)}
                />
              </div>
              {/* Media (only when ML export stored) */}
              {phase.tag === 'ready' && phase.hasML && (
                <div>
                  <SidebarLabel ctlRem="0.8125rem">Media</SidebarLabel>
                  <select className="sr-input-16" aria-label="Media" value={mediaFilter} onChange={e => setMediaFilter(e.target.value as MediaFilter)} style={SELECT_STYLE}>
                    <option value="any">Any</option>
                    <option value="photo">Has Photo</option>
                    <option value="audio">Has Audio</option>
                    <option value="video">Has Video</option>
                    <option value="none">No Media</option>
                  </select>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>

        {/* Map View control */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--sr-border)' }}>
          <SidebarLabel>Map View</SidebarLabel>
          <SegControl
            options={[{ value: 'pins', label: 'Pins' }, { value: 'heatmap', label: 'Heatmap' }]}
            value={displayMode}
            onChange={v => setDisplayMode(v as DisplayMode)}
          />
          {/* Point Size — shrink or hide the sighting points so a shaded
              breeding/county choropleth reads through. Pins mode only (there are
              no points to size in Heatmap). Session-only, composes with the
              shade auto-dim. */}
          {displayMode === 'pins' && (
            <div style={{ marginTop: 12 }}>
              <SidebarLabel>Point Size</SidebarLabel>
              <SegControl
                ariaLabel="Point size"
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'small', label: 'Small' },
                  { value: 'off', label: 'Off' },
                ]}
                value={pointSize}
                onChange={v => setPointSize(v as PointSize)}
              />
            </div>
          )}
          {displayMode === 'heatmap' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <SidebarLabel>Heatmap Intensity</SidebarLabel>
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
        </div>
        {/* Map overlay controls (atlas + county) — above the long in-view list so
            the controls stay near the Map View control, matching the hotspots and
            lifers sidebars. */}
        <div style={{ padding: '0 16px 14px' }}>
          {atlasOverlayControls}
        </div>

        {/* In-view sightings — the longest section, so it sits LAST in the scroll
            area, just above the pinned stats bar. Keyboard-accessible path to the
            GL sighting pins; each row opens the same popup a pin click shows and
            pans the map. */}
        <div style={{ padding: '0 16px 14px' }}>
          <InViewMarkerList
            heading="Sightings in view"
            instructions="Select a location to open its details on the map. Updates as you pan or zoom."
            items={sightingsInView.visible}
            total={sightingsInView.total}
            overCap={sightingsInView.overCap}
            selectedId={selectedSightingLocId}
            getId={l => l.locId}
            getPrimary={l => l.locName}
            getSecondary={l => `${l.count.toLocaleString()} observation${l.count !== 1 ? 's' : ''} · ${l.species.size} species`}
            getDotColor={() => 'var(--sr-map-visited)'}
            onActivate={openSightingFromList}
            collapsed={!!inviewCollapsed['sightings']}
            onToggleCollapsed={() => toggleInview('sightings')}
            panelId="sr-inview-sightings"
          />
        </div>
      </div>

      {/* Stats bar — pinned to sidebar bottom */}
      <div style={{ display: 'flex', borderTop: '1px solid var(--sr-border)', padding: '12px 16px', flexShrink: 0 }}>
        {[
          { label: 'Locations', value: stats.locations.toLocaleString() },
          { label: 'Species',   value: stats.species.toLocaleString() },
          { label: 'Obs',       value: stats.obs >= 1000 ? `${(stats.obs / 1000).toFixed(1)}k` : stats.obs.toLocaleString() },
        ].map((s, i) => (
          <div key={s.label} style={{ flex: 1, textAlign: 'center', borderLeft: i > 0 ? '1px solid var(--sr-border)' : 'none' }}>
            <div style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--sr-accent)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>{s.value}</div>
            <div style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--sr-text-muted)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )

  const hotspotsSidebar = (
    <div style={{ padding: '14px 16px', overflowY: 'auto', flex: 1 }}>
      {hasEbirdKey === false && <KeyNotice onGoToSettings={onGoToSettings} />}
      <AddressSearch onLocate={(aLat, aLng) => {
        setLat(aLat.toFixed(5)); setLng(aLng.toFixed(5))
        handleFindHotspots(aLat, aLng)
      }} />
      {CenterPointControl}
      {RadiusControl}
      <Button
        onClick={() => handleFindHotspots()}
        disabled={hotspotsLoading || hasEbirdKey === false}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          width: '100%', height: 36,
          background: hotspotsLoading || hasEbirdKey === false ? 'var(--sr-text-disabled)' : 'var(--sr-accent)',
          color: 'var(--sr-on-accent)', border: 'none', borderRadius: 6,
          fontSize: '0.8125rem', fontWeight: 500, fontFamily: 'inherit',
          cursor: hotspotsLoading || hasEbirdKey === false ? 'not-allowed' : 'pointer',
          marginBottom: 10,
        }}
      >
        {hotspotsLoading
          ? <><Loader2 size={14} className="spin" /> Finding…</>
          : 'Find Hotspots'}
      </Button>
      {hotspotsError && (
        <OfflineMessage kind={hotspotsError.kind} message={hotspotsError.message} compact style={{ marginBottom: 10 }} />
      )}

      {/* Color pins by (color-coded-hotspots, FR-01/FR-04 — Hotspots view only) */}
      <HotspotModeControl
        mode={hotspotColorMode}
        onModeChange={handleHotspotModeChange}
        window={activityWindow}
        onWindowChange={handleActivityWindowChange}
        status={hotspotPins && hotspotPins.length > 0 ? activityView.status : null}
        windowFlipped={hotspotWindowFlipped}
        onRetry={activityView.retry}
        tierRings={hotspotTierRings}
        onTierRingsChange={handleTierRingsChange}
      />

      {/* Legend — visible after first successful fetch; auto-revealed by a mode
          activation (FR-24). Default shape when no color mode is active; the
          mode legend (classes + states in effect + personal + kind chips)
          while one is. */}
      {legendVisible && hotspotPins && hotspotPins.length > 0 && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
          <SidebarLabel>Legend</SidebarLabel>
          {hotspotColorMode === 'default' ? (
            <>
              <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', fontStyle: 'italic', marginBottom: 8 }}>
                Click a row to hide or show that pin category.
              </div>
              {([
                { label: 'Visited',   kind: 'visited' as const },
                { label: 'Unvisited', kind: 'unvisited' as const },
                { label: 'Personal',  kind: 'personal' as const },
              ] as { label: string; kind: HotspotPin['kind'] }[])
                .filter(row => hotspotPins.some(p => p.kind === row.kind))
                .map(row => {
                  const count = hotspotPins.filter(p => p.kind === row.kind).length
                  const isHidden = hiddenKinds.has(row.kind)
                  return (
                    <Button
                      key={row.label}
                      aria-pressed={!isHidden}
                      onClick={() => setHiddenKinds(prev => {
                        const next = new Set(prev)
                        if (next.has(row.kind)) next.delete(row.kind); else next.add(row.kind)
                        return next
                      })}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8,
                        width: '100%', background: 'none', border: 'none', padding: 0,
                        cursor: 'pointer', opacity: isHidden ? 0.4 : 1, textAlign: 'left',
                      }}
                    >
                      <div dangerouslySetInnerHTML={{ __html: TEARDROP_HTML[row.kind] }} style={{ flexShrink: 0, width: 28, height: 40 }} />
                      <div>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--sr-text)' }}>{row.label}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', marginLeft: 6 }}>{count}</span>
                      </div>
                    </Button>
                  )
                })}
            </>
          ) : (() => {
            const model = hotspotLegendModel(hotspotColorMode, activityWindow, hotspotTiers, hotspotStatesInEffect)
            const stateMini: Record<string, HotspotModeMiniVariant> = { noData: 'nodata', zero: 'hollow', quiet: 'hollow', unanswered: 'unanswered' }
            return (
              <>
                <div style={{ fontSize: '0.75rem', marginBottom: 8, lineHeight: 1.4 }}>
                  <span style={{ fontWeight: 700, color: 'var(--sr-text)' }}>{model.title}</span>
                  <span style={{ color: 'var(--sr-text-muted)' }}> · {model.subtitle}</span>
                </div>
                {model.classes.map(row => (
                  <div key={row.tier} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <HotspotModeMiniPin variant="ramp" tier={row.tier} rings={hotspotTierRings} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--sr-text)', fontVariantNumeric: 'tabular-nums' }}>
                      {row.min === row.max ? row.min.toLocaleString() : `${row.min.toLocaleString()}–${row.max.toLocaleString()}`}
                    </span>
                  </div>
                ))}
                {model.states.map(s => (
                  <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <HotspotModeMiniPin variant={stateMini[s.key]} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--sr-text)' }}>{s.label}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                  <HotspotModeMiniPin variant="personal" />
                  <span style={{ fontSize: '0.75rem', color: 'var(--sr-text)' }}>Personal location</span>
                </div>
                {/* The kind hide/show filters keep working under a mode (FR-23);
                    color no longer encodes kind, so the glyph carries it. */}
                <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', fontStyle: 'italic', margin: '10px 0 8px' }}>
                  Show or hide kinds. Glyphs carry the kind while a mode is active.
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {([
                    { label: 'Visited',   glyph: '✓',  kind: 'visited' as const },
                    { label: 'Unvisited', glyph: '••', kind: 'unvisited' as const },
                    { label: 'Personal',  glyph: '★',  kind: 'personal' as const },
                  ] as { label: string; glyph: string; kind: HotspotPin['kind'] }[])
                    .filter(row => hotspotPins.some(p => p.kind === row.kind))
                    .map(row => {
                      const count = hotspotPins.filter(p => p.kind === row.kind).length
                      const isHidden = hiddenKinds.has(row.kind)
                      return (
                        <Button
                          key={row.label}
                          type="button"
                          className="sr-hotspot-kind-chip sr-touch-target"
                          aria-pressed={!isHidden}
                          onClick={() => setHiddenKinds(prev => {
                            const next = new Set(prev)
                            if (next.has(row.kind)) next.delete(row.kind); else next.add(row.kind)
                            return next
                          })}
                        >
                          <span aria-hidden="true">{row.glyph}</span>
                          {row.label}
                          <span style={{ color: 'var(--sr-text-muted)', fontWeight: 400 }}>{count}</span>
                        </Button>
                      )
                    })}
                </div>
              </>
            )
          })()}
        </div>
      )}

      {atlasOverlayControls}

      {nearestUnvisited.length > 0 && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
          <SidebarLabel>Nearest Unvisited Hotspots</SidebarLabel>
          {nearestUnvisited.map(({ pin, dist }) => (
            <div
              key={pin.locId}
              className="sr-nearest-unvisited-row"
              style={{
                display: 'flex', alignItems: 'center', gap: 6, width: '100%',
                padding: '5px 8px', marginBottom: 2, borderRadius: 6,
              }}
            >
              <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: 'var(--sr-map-unvisited)', flexShrink: 0 }} aria-hidden="true" />
              {/* Row opens the on-map popup + pans (keyboard path to the teardrop);
                  the trailing ↗ still links out to eBird. */}
              <Button
                type="button"
                onClick={() => openHotspotFromList(pin)}
                aria-pressed={selectedHotspotLocId === pin.locId}
                className="sr-nearest-unvisited-name"
                style={{
                  flex: 1, minWidth: 0, display: 'flex', alignItems: 'center',
                  fontSize: '0.78125rem', color: 'var(--sr-text)', overflow: 'hidden',
                  background: 'none', border: 'none', padding: 0, textAlign: 'left',
                  fontFamily: 'inherit', cursor: 'pointer',
                }}
                title="Show on map"
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pin.locName}</span>
              </Button>
              {/* The trailing ↗ links to the eBird hotspot page. This list is, by
                  type, only unvisited hotspots — all public — so isHotspot is true;
                  the shared HotspotLink still shape-validates the id (no styled 404). */}
              <HotspotLink
                locId={pin.locId}
                name={pin.locName}
                isHotspot
                compact
                title="Open on eBird (opens in a new tab)"
                className="sr-map-icon-btn-touch"
                style={{ flexShrink: 0, width: 26, height: 26, justifyContent: 'center' }}
              />
              <span style={{ fontSize: '0.71875rem', color: 'var(--sr-text-muted)', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{dist.toFixed(1)} mi</span>
            </div>
          ))}
        </div>
      )}

      {/* In-view hotspots — the longest section, so it sits LAST in the panel
          (below Nearest Unvisited), matching the other view sidebars. Keyboard-
          accessible path to the GL teardrops; each row opens the same popup a
          teardrop click shows and pans the map. */}
      {hotspotPins && hotspotPins.length > 0 && (
        <InViewMarkerList
          heading="Hotspots in view"
          instructions="Select a hotspot to open its details on the map. Updates as you pan or zoom."
          items={hotspotsInView.visible}
          total={hotspotsInView.total}
          overCap={hotspotsInView.overCap}
          selectedId={selectedHotspotLocId}
          getId={p => p.locId}
          getPrimary={p => p.locName}
          getSecondary={p => p.kind === 'visited' ? `Visited · ${p.speciesCount} species`
            : p.kind === 'personal' ? `Personal location · ${p.obsCount} observation${p.obsCount !== 1 ? 's' : ''}`
            : 'Unvisited hotspot'}
          getDotColor={p => `var(--sr-map-${p.kind})`}
          getDotLabel={p => p.kind === 'visited' ? 'Visited' : p.kind === 'personal' ? 'Personal location' : 'Unvisited'}
          /* While a color mode is active the rows carry the state-matched dot
             and the right-aligned value column (FR-26 — the keyboard/no-color
             reading path); with the default selected both props are absent and
             the list renders exactly as shipped. */
          getLeading={hotspotColorMode !== 'default' ? (p => {
            const v = miniVariantFor(hotspotReadingFor(p))
            const r = hotspotReadingFor(p)
            return v ? <HotspotModeDot variant={v} tier={r.state === 'ramp' ? r.tier : undefined} /> : null
          }) : undefined}
          getTrailing={hotspotColorMode !== 'default' ? (p => {
            const v = hotspotListValue(hotspotReadingFor(p))
            return v ? (
              <span style={{ flexShrink: 0, fontSize: '0.71875rem', fontVariantNumeric: 'tabular-nums', color: v.muted ? 'var(--sr-text-muted)' : 'var(--sr-text)', fontWeight: v.muted ? 400 : 600 }}>
                {v.text}
              </span>
            ) : null
          }) : undefined}
          onActivate={openHotspotFromList}
          collapsed={!!inviewCollapsed['hotspots']}
          onToggleCollapsed={() => toggleInview('hotspots')}
          panelId="sr-inview-hotspots"
        />
      )}
    </div>
  )

  const targetsHasML = phase.tag === 'ready' && phase.hasML
  const targetsNoML  = phase.tag === 'ready' && !phase.hasML
  const targetsFetchDisabled =
    targetsLoading ||
    hasEbirdKey === false ||
    (targetsHasML && targetSpecies.length === 0) ||
    (targetsNoML && manualTargets.size === 0)

  const targetsSidebar = (
    <div style={{ padding: '14px 16px', overflowY: 'auto', flex: 1 }}>
      {hasEbirdKey === false && <KeyNotice onGoToSettings={onGoToSettings} />}
      <AddressSearch onLocate={(aLat, aLng) => {
        setLat(aLat.toFixed(5)); setLng(aLng.toFixed(5))
        handleFindSightings(aLat, aLng)
      }} />
      {CenterPointControl}
      {RadiusControl}

      {/* Target species — auto-derived when ML export present */}
      {targetsHasML && (
        <div style={{ marginBottom: 16 }}>
          <SidebarLabel>Target Species</SidebarLabel>
          {targetSpecies.length === 0 ? (
            <div style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', lineHeight: 1.5 }}>
              You already have media for every species in your eBird backup.
            </div>
          ) : (
            <div style={{ padding: '10px 12px', background: 'var(--sr-surface-subtle)', borderRadius: 8, border: '1px solid var(--sr-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--sr-map-target)', flexShrink: 0 }} />
                <Button
                  onClick={onNavigateToMediaList}
                  style={{
                    fontSize: '0.875rem', fontWeight: 700, color: 'var(--sr-accent)',
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    fontFamily: 'inherit', textDecoration: 'underline',
                    textDecorationColor: 'rgba(45,134,83,0.4)',
                  }}
                >
                  {targetSpecies.length} target species
                </Button>
              </div>
              <div style={{ fontSize: '0.71875rem', color: 'var(--sr-text-muted)', marginLeft: 15 }}>from ML export · missing ≥1 media type</div>
            </div>
          )}
        </div>
      )}

      {/* Manual species select — when no ML export */}
      {targetsNoML && (
        <div style={{ marginBottom: 16 }}>
          <SidebarLabel ctlRem="0.75rem">Target Species</SidebarLabel>
          <div style={{ fontSize: '0.71875rem', color: 'var(--sr-text-muted)', marginBottom: 8, lineHeight: 1.45 }}>
            Upload an ML export in Settings to auto-derive targets, or select species manually.
          </div>
          {/* The search box and its list live in TargetSpeciesList, which ranks
              through the shared species matcher (code matches first, scientific
              names too) over the same `speciesOptions` array the My Sightings
              picker is handed, so this file still wires no code search itself. */}
          <TargetSpeciesList
            rows={speciesOptions}
            query={targetSearch}
            onQueryChange={setTargetSearch}
            selected={manualTargets}
            onToggle={toggleManualTarget}
          />
          {manualTargets.size > 0 && (
            <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 5 }}>{manualTargets.size} selected</div>
          )}
        </div>
      )}

      <Button
        onClick={() => handleFindSightings()}
        disabled={targetsFetchDisabled}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          width: '100%', height: 36,
          background: 'var(--sr-accent)', color: 'var(--sr-on-accent)',
          border: 'none', borderRadius: 6,
          fontSize: '0.8125rem', fontWeight: 500, fontFamily: 'inherit',
          cursor: targetsFetchDisabled ? 'not-allowed' : 'pointer',
          opacity: targetsFetchDisabled ? 0.5 : 1,
          marginBottom: 10,
        }}
      >
        {targetsLoading
          ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Finding…</>
          : 'Find Recent Sightings'}
      </Button>
      {targetsError && (
        <OfflineMessage kind={targetsError.kind} message={targetsError.message} compact />
      )}

      {/* Recency toggle + nearest-10 — shown once pins are loaded */}
      {targetPins !== null && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
          {/* Filter by type */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
              <SidebarLabel>Filter by Type</SidebarLabel>
              <span style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)' }}>{displayedTargetPins.length} species</span>
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              <Button
                onClick={() => { setTargetTypeFilter(new Set()); setLinkFocus(null) }}
                style={{
                  display: 'inline-flex', alignItems: 'center', padding: '3px 9px',
                  borderRadius: 20, fontSize: '0.71875rem', fontWeight: 500,
                  cursor: 'pointer', fontFamily: 'inherit',
                  background: targetTypeFilter.size === 0 ? 'var(--sr-is-target-bg)' : 'var(--sr-surface-subtle)',
                  border: `1.5px solid ${targetTypeFilter.size === 0 ? 'var(--sr-is-target-border)' : 'var(--sr-border)'}`,
                  color: targetTypeFilter.size === 0 ? 'var(--sr-is-target-text)' : 'var(--sr-text-muted)',
                }}
              >
                All
              </Button>
              {(['Photo', 'Audio', 'Video'] as const).map(type => {
                const isActive = targetTypeFilter.has(type)
                return (
                  <Button
                    key={type}
                    onClick={() => { setLinkFocus(null); setTargetTypeFilter(prev => {
                      const next = new Set(prev)
                      if (next.has(type)) next.delete(type); else next.add(type)
                      return next
                    }) }}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px',
                      borderRadius: 20, fontSize: '0.71875rem', fontWeight: 500,
                      cursor: 'pointer', fontFamily: 'inherit',
                      background: isActive ? 'var(--sr-is-target-bg)' : 'var(--sr-surface-subtle)',
                      border: `1.5px solid ${isActive ? 'var(--sr-is-target-border)' : 'var(--sr-border)'}`,
                      color: isActive ? 'var(--sr-is-target-text)' : 'var(--sr-text-muted)',
                    }}
                  >
                    <span style={{ display: 'inline-flex' }} dangerouslySetInnerHTML={{ __html: MEDIA_ICONS[type] }} />
                    {type}
                  </Button>
                )
              })}
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <SidebarLabel>Time Range</SidebarLabel>
            <SegControl
              options={TIME_WINDOW_OPTS}
              value={targetViewMode}
              onChange={v => { setTargetViewMode(v as TimeWindow); setSelectedTargetLocId(null); setLinkFocus(null) }}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <SidebarLabel>Marker Style</SidebarLabel>
            <SegControl
              ariaLabel="Target marker style"
              options={[{ value: 'labels', label: 'Labels' }, { value: 'dots', label: 'Dots' }]}
              value={targetMarkerMode}
              onChange={v => setTargetMarkerMode(v as MarkerMode)}
            />
          </div>
          {atlasOverlayControls}
          {displayedTargetPins.length > 0 && (
            <div>
              <Button type="button" onClick={() => toggleInview('targets')} aria-expanded={!inviewCollapsed['targets']} aria-controls="sr-inview-targets"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', padding: 0, marginBottom: inviewCollapsed['targets'] ? 0 : 6, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--sr-text-muted)' }}>Targets in View ({targetsInView.total.toLocaleString()})</span>
                <ChevronDown size={14} style={{ color: 'var(--sr-text-muted)', transform: inviewCollapsed['targets'] ? 'rotate(-90deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
              </Button>
              <div id="sr-inview-targets" style={{ display: 'grid', gridTemplateRows: inviewCollapsed['targets'] ? '0fr' : '1fr', transition: 'grid-template-rows 0.2s ease' }}>
                <div inert={!!inviewCollapsed['targets']} style={{ overflow: 'hidden', minHeight: 0 }}>
              <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginBottom: 8, lineHeight: 1.4 }}>
                Select a target to open its details on the map. Updates as you pan or zoom.
              </div>
              {targetsInView.visible.length === 0 ? (
                <div style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
                  None in the current map view. Pan or zoom to bring targets into view.
                </div>
              ) : (
                <ul role="list" aria-label="Targets in view" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {targetsInView.visible.map(({ pin, dist }) => {
                    const key = `${pin.speciesCode}-${pin.locId}`
                    const tier = recencyTier(pin.recentDate)
                    const { bg } = tierColors(tier)
                    const isSelected = selectedTargetLocId === pin.locId
                    return (
                      <li role="listitem" key={key}>
                        <div
                          style={{
                            display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                            padding: '6px 8px', marginBottom: 2, borderRadius: 6,
                            background: isSelected ? 'var(--sr-accent-bg)' : 'transparent',
                            border: `1px solid ${isSelected ? 'var(--sr-accent-border)' : 'transparent'}`,
                          }}
                        >
                          {/* The faded "old" dot gets a strong border so the tier isn't
                              conveyed by a low-contrast fill alone. */}
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: bg, border: `1px solid ${tier === 'old' ? 'var(--sr-accent-strong)' : 'transparent'}`, flexShrink: 0 }}>
                            <span className="sr-only">
                              {tier === 'fresh' ? 'Recent (≤7 days)' : tier === 'mid' ? 'Seen 8–15 days ago' : 'Seen 16–30 days ago'}
                            </span>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <BirdName commonName={pin.comName} taxonCode={speciesCodeMap[pin.comName]} hasEntry={hasEntryFor(pin.comName)} onOpenSpecies={onOpenSpecies} size="sm" />
                            {pin.missingTypes.length > 0 && (
                              <span className="sr-only">Missing {pin.missingTypes.map(t => t.toLowerCase()).join(', ')}</span>
                            )}
                            <div style={{ fontSize: '0.625rem', color: 'var(--sr-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pin.locName}</div>
                          </div>
                          <div style={{ flexShrink: 0, textAlign: 'right' }}>
                            <div style={{ fontSize: '0.625rem', color: 'var(--sr-text-muted)', whiteSpace: 'nowrap' }}>{formatDate(pin.recentDate)}</div>
                            {dist !== null && (
                              <div style={{ fontSize: '0.625rem', color: 'var(--sr-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{dist.toFixed(1)} mi</div>
                            )}
                          </div>
                          <Button
                            onClick={() => {
                              if (isSelected) { setSelectedTargetLocId(null); return }
                              setSelectedTargetLocId(pin.locId)
                              setPanTarget({ lat: pin.lat, lng: pin.lng })
                            }}
                            aria-pressed={isSelected}
                            title="Show on map"
                            aria-label={`Show ${pin.comName} on the map`}
                            className="sr-map-icon-btn-touch"
                            style={{
                              flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 26, height: 26, borderRadius: 6, cursor: 'pointer',
                              background: 'transparent', border: '1px solid var(--sr-border)', color: 'var(--sr-text-muted)',
                            }}
                          >
                            <Crosshair size={13} strokeWidth={2.2} />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
              {targetsInView.overCap && (
                <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginTop: 6, lineHeight: 1.4 }}>
                  Showing the first {MARKER_LIST_CAP} of {targetsInView.total.toLocaleString()} in view. Zoom in to narrow the list.
                </div>
              )}
                </div>
              </div>
            </div>
          )}
          {displayedTargetPins.length === 0 && (
            <div style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
              No targets match this filter.
            </div>
          )}
        </div>
      )}
    </div>
  )

  const lifersSidebar = (
    <div style={{ padding: '14px 16px', overflowY: 'auto', flex: 1 }}>
      {hasEbirdKey === false && <KeyNotice onGoToSettings={onGoToSettings} />}
      <AddressSearch onLocate={(aLat, aLng) => {
        setLat(aLat.toFixed(5)); setLng(aLng.toFixed(5))
        handleFindLifers(aLat, aLng)
      }} />
      {CenterPointControl}
      {RadiusControl}
      <Button
        onClick={() => handleFindLifers()}
        disabled={lifersLoading || hasEbirdKey === false || phase.tag !== 'ready'}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          width: '100%', height: 36,
          background: lifersLoading || hasEbirdKey === false || phase.tag !== 'ready' ? 'var(--sr-text-disabled)' : 'var(--sr-accent)',
          color: 'var(--sr-on-accent)', border: 'none', borderRadius: 6,
          fontSize: '0.8125rem', fontWeight: 500, fontFamily: 'inherit',
          cursor: lifersLoading || hasEbirdKey === false || phase.tag !== 'ready' ? 'not-allowed' : 'pointer',
          marginBottom: 10,
        }}
      >
        {lifersLoading
          ? <><Loader2 size={14} className="spin" /> Finding…</>
          : 'Find Nearby Lifers'}
      </Button>
      {phase.tag !== 'ready' && (
        <div style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)', lineHeight: 1.5, marginBottom: 10 }}>
          Load your eBird backup in Settings to identify which nearby species are lifers for you.
        </div>
      )}
      {lifersError && (
        <OfflineMessage kind={lifersError.kind} message={lifersError.message} compact style={{ marginBottom: 10 }} />
      )}

      {liferPins !== null && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--sr-border)' }}>
          <div style={{ marginBottom: 12 }}>
            <SidebarLabel>Time Range</SidebarLabel>
            <SegControl
              options={TIME_WINDOW_OPTS}
              value={liferWindow}
              onChange={v => { setLiferWindow(v as TimeWindow); setSelectedLiferLocId(null); setLinkFocus(null) }}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <SidebarLabel>Marker Style</SidebarLabel>
            <SegControl
              ariaLabel="Lifer marker style"
              options={[{ value: 'labels', label: 'Labels' }, { value: 'dots', label: 'Dots' }]}
              value={liferMarkerMode}
              onChange={v => setLiferMarkerMode(v as MarkerMode)}
            />
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--sr-text-muted)', marginBottom: 12 }}>
            {displayedLiferLocations.length.toLocaleString()} spot{displayedLiferLocations.length !== 1 ? 's' : ''} · {totalLifers.toLocaleString()} lifer{totalLifers !== 1 ? 's' : ''}
          </div>
          {atlasOverlayControls}
          {displayedLiferLocations.length > 0 ? (
            <InViewMarkerList
              heading="Nearby lifers in view"
              instructions="Select a spot to open its details on the map. Updates as you pan or zoom."
              items={lifersInView.visible}
              total={lifersInView.total}
              overCap={lifersInView.overCap}
              selectedId={selectedLiferLocId}
              getId={l => l.locId}
              getPrimary={l => l.locName}
              getSecondary={l => `${l.count} lifer${l.count !== 1 ? 's' : ''} · ${l.lifers.map(s => s.comName).join(', ')}`}
              getDotColor={l => tierColors(l.tier).bg}
              getDotLabel={l => l.tier === 'fresh' ? 'Seen in last 7 days' : l.tier === 'mid' ? 'Seen 8–15 days ago' : 'Seen 16–30 days ago'}
              onActivate={openLiferFromList}
              collapsed={!!inviewCollapsed['lifers']}
              onToggleCollapsed={() => toggleInview('lifers')}
              panelId="sr-inview-lifers"
            />
          ) : (
            <div style={{ fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
              No nearby lifers in this time range.
            </div>
          )}
        </div>
      )}
    </div>
  )

  // Center pin (the three search views only): a draggable marker at the current
  // center, set by right-click / long-press and dragged to fine-tune. It replaces
  // the detected-location dot while shown so the two never overlap.
  const isCenterView = viewMode === 'hotspots' || viewMode === 'targets' || viewMode === 'lifers'
  const centerLatNum = parseFloat(lat)
  const centerLngNum = parseFloat(lng)
  const hasValidCenter = !Number.isNaN(centerLatNum) && !Number.isNaN(centerLngNum)
  const centerPinShown = isCenterView && hasValidCenter
  // Clearing a coordinate field unmounts the popup — it is gated on
  // `centerShareShown` just below — WITHOUT routing through closeCenterShare.
  // Without this line the open flag would stay set with nothing on screen, and
  // the popup would spring back on its own the next time a centre arrived, by
  // any route: retyping, the place-name search, Use my location, or a
  // right-click drop. The drop is the sharpest, because applyCenter's own
  // comment above promises a drop-to-search stays visually identical to today.
  //
  // This is the missing half of the FR-18 adjustment up in the share block, not
  // a new mechanism: `centerPinShown` has two factors, that one covers
  // isCenterView and this one covers hasValidCenter. Same React "adjust state
  // during render" shape (a bare setState, never an effect — an effect here is
  // a cascading render), and deliberately routed AROUND closeCenterShare: that
  // arms the focus-restore ref, which would throw focus out of the field being
  // edited and onto the FAB mid-backspace.
  //
  // No tracking state, unlike the view-mode adjustment, because the two axes
  // ask different questions. Hotspots → Media Targets leaves the popup
  // perfectly showable, so only the CHANGE is a signal and the previous value
  // has to be remembered; no valid centre makes the popup unshowable outright,
  // so this is a standing invariant and comparing against the flag itself is
  // the whole test. It is self-terminating either way: the update falsifies
  // its own condition, so the adjustment render runs once.
  if (!hasValidCenter && centerShareOpen) setCenterShareOpen(false)
  // FR-18 — a view-mode change clears the share state in BOTH directions.
  // Sightings → a center view unmounts <SharePin> (structural); a center view →
  // sightings needs this, since centerShareOpen lives up here.
  const centerShareShown = centerPinShown && centerShareOpen
  // The centre-share FAB's three designed states.
  //
  // The `hasValidCenter` gate on aria-expanded below is still load-bearing, but
  // for the reason the uniform-map-fabs decision recorded rather than the latch:
  // a control that discloses nothing claims no expanded state AT ALL, so the
  // attribute is absent, not "false". (The latch it was also written against is
  // closed at the source by the adjustment above, so the two flags now agree in
  // every state — but absent-vs-false is a rendering difference the gate alone
  // decides, and dropping it still fails the suite.) `centerShareShown` reads
  // the intent directly rather than leaving it to the reader to notice that the
  // two flags happen to agree under the gate.
  const centerShareLabel = !hasValidCenter
    ? 'Set a search center to copy its location'
    : centerShareShown
      ? 'Close the location popup'
      : 'Copy the search center location'

  // ── "Search this area" — the render gate (FR-01) ──────────────────────────
  const centerViewMode = isCenterView ? (viewMode as CenterViewMode) : null
  const activeRecord = centerViewMode ? searchRecords[centerViewMode] ?? null : null
  const activeLoading = viewMode === 'hotspots' ? hotspotsLoading
    : viewMode === 'targets' ? targetsLoading
      : viewMode === 'lifers' ? lifersLoading : false
  // Reproduces applyCenter's per-view precondition, NOT the stricter
  // targetsFetchDisabled the view-mode switch uses, so the press behaves exactly
  // like a pin drop. The pre-existing discrepancy between the two is deliberately
  // left alone (the PRD puts reconciling it out of scope).
  const activeRunnable = viewMode === 'hotspots'
    ? hasEbirdKey !== false
    : (viewMode === 'targets' || viewMode === 'lifers')
      ? (hasEbirdKey !== false && phase.tag === 'ready')
      : false
  // FR-13 as shipped: a press would SEND something different from the record
  // (a different rung, or a centre moved past the tolerance) AND the viewport is
  // not already inside the recorded circle. Both conjuncts earn their place —
  // see shouldOfferSearchArea for why neither alone is the question the user is
  // asking, and in particular why the first is what stops a CAPPED search
  // offering the control forever on a map nobody has moved.
  const searchMoved = shouldOfferSearchArea(pendingSearch, activeRecord, mapBounds)
  // All six conditions, in the PRD's order. The control appears only when it
  // would do something different from the last search, and never fires on its
  // own — panning and zooming issue no request at all.
  //
  // `searchAreaFits` is the seventh, added by the Stage-5 rework and NOT a
  // seventh FR-01 condition in spirit: the other six ask whether a search would
  // do anything, this one asks whether the control has anywhere to be. It is
  // true on every map area of ordinary height. See useSearchControlFit.
  const showSearchArea =
    isCenterView && mapMounted && !sidebarOpen && activeRunnable && !activeLoading && searchMoved
    && searchAreaFits
  // FR-24. Note this re-asserts the three SCOPE conditions: `retainSearchBtn`
  // overrides only the moved and in-flight conditions, the two the press itself
  // flips, and never the view, the map, or the overlay. Without that a retained
  // ghost could survive onto a view where the control has no meaning.
  //
  // `searchAreaFits` is re-asserted here for the same reason the three SCOPE
  // conditions are. The retained box is `aria-disabled`, not `disabled`, so it
  // is still a hit target: left ungated it would put an unpressable control
  // back over the layers switcher and reopen exactly the defect the gate above
  // closes. It cannot cost a focused user their place, because the gate's
  // inputs (the map area's height, the disc line, the switcher) do not move
  // when the control is pressed — only a resize, a rotation or a text-scale
  // change can flip it, and each of those relayouts the page anyway.
  const showRetained = !showSearchArea && retainSearchBtn
    && isCenterView && mapMounted && !sidebarOpen && searchAreaFits

  // ── Layout ────────────────────────────────────────────────────────────────────

  return (
    <div ref={explorerRootRef} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
      {/* Mode bar — flexWrap so the four pills drop to a second/third line on a
          narrow phone (or at a large in-app text size) instead of forcing the
          whole panel into horizontal overflow. */}
      {!isLoadingSaved && (
      <div role="group" aria-label="Map view mode" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 16px', borderBottom: '1px solid var(--sr-border)', background: 'var(--sr-surface)', flexShrink: 0 }}>
        {MAP_VIEW_MODE_ORDER.map(({ mode, label }) => {
          const icon =
            mode === 'sightings'
              ? <MapPin size={14} strokeWidth={2.5} />
              : mode === 'hotspots'
                ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/></svg>
                : mode === 'lifers'
                  ? <Binoculars size={14} strokeWidth={2.5} />
                  : <Camera size={14} strokeWidth={2.5} />

          return (
            <Button
              key={mode}
              aria-pressed={viewMode === mode}
              onClick={() => {
                setViewMode(mode)
                // A view switch clears a bird-tap focus (ios-lifer-widgets Stage 8).
                if (mode !== viewMode) { setLinkFocus(null); setLinkLanding(null) }
                // FR-17 — the failure does not survive a view change. At the one
                // setViewMode call site rather than a useEffect mirror on
                // viewMode: that would be a setState-in-effect and an extra
                // render, the shape this repo already rejected for the shading
                // exclusion (nextShadingState).
                setGeoError('')
                // Same posture, same reason: a view switch can unmount the
                // "Search this area" button without ever firing its blur, and a
                // stale flag would show a phantom disabled control on the view
                // the user just moved to. Reset site 2 of 3.
                setRetainSearchBtn(false)
                if (mode === 'hotspots' || mode === 'targets' || mode === 'lifers') {
                  const latNum = parseFloat(lat)
                  const lngNum = parseFloat(lng)
                  if (!isNaN(latNum) && !isNaN(lngNum)) {
                    setDefaultCenter({ lat: latNum, lng: lngNum, zoom: radiusToZoom(radius) })
                    if (mode === 'hotspots' && !hotspotsLoading && hasEbirdKey !== false) {
                      handleFindHotspots(latNum, lngNum)
                    } else if (mode === 'targets' && !targetsFetchDisabled && phase.tag === 'ready') {
                      handleFindSightings(latNum, lngNum)
                    } else if (mode === 'lifers' && !lifersLoading && hasEbirdKey !== false && phase.tag === 'ready') {
                      handleFindLifers(latNum, lngNum)
                    }
                  }
                }
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 20,
                background: viewMode === mode ? 'var(--sr-accent-bg)' : 'var(--sr-surface-subtle)',
                border: `1.5px solid ${viewMode === mode ? 'var(--sr-accent-border)' : 'transparent'}`,
                color: viewMode === mode ? 'var(--sr-accent)' : 'var(--sr-text-muted)',
                fontWeight: viewMode === mode ? 600 : 400,
                fontSize: '0.8125rem', fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {icon}
              {label}
            </Button>
          )
        })}
      </div>
      )}

      {/* Content: sidebar + map. On iOS builds ONLY, fullscreen adds
          sr-map-ios-fullscreen (globals.css): the sidebar becomes the
          phone-tier overlay and the Filters FAB appears at ANY width — the
          user-approved mobile-app design-review rule. Desktop/web fullscreen
          keeps the sidebar visible beside the map, unchanged. */}
      <div className={mapContentClass(mobileFullscreen)} style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Backdrop — mobile only, shown when sidebar open */}
        {sidebarOpen && (
          <div
            className="sr-map-backdrop"
            onClick={closeSidebar}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        {!isLoadingSaved && (
        <div
          ref={sidebarRef}
          className={`sr-map-sidebar-overlay${sidebarOpen ? '' : ' sr-map-sidebar-hidden'}`}
          /* Width lives in the .sr-map-sidebar-overlay class (globals.css), NOT
             inline: an inline width (specificity 1,0,0) beats the ≤640 media
             query, so the phone overlay's min(282px, 90vw) was dead CSS. The
             base class rule carries the same clamp(240px, 28vw, 300px) for the
             641–1024 tablet band; only the ≤640 tier overrides it. Keep just
             flexShrink/border/background inline (non-layout). */
          style={{ flexShrink: 0, borderRight: '1px solid var(--sr-border)', background: 'var(--sr-surface)' }}
        >
          {/* Mobile-only header with close button */}
          <div className="sr-map-sidebar-close">
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--sr-text)' }}>Map Filters</span>
            <Button
              onClick={closeSidebar}
              aria-label="Close filters"
              className="sr-map-icon-btn-touch"
              style={{
                width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'var(--sr-surface-subtle)', border: 'none', borderRadius: '50%',
                cursor: 'pointer', color: 'var(--sr-text-muted)',
              }}
            >
              <X size={14} />
            </Button>
          </div>
          {viewMode === 'sightings' && sightingsSidebar}
          {viewMode === 'hotspots' && hotspotsSidebar}
          {viewMode === 'targets'  && targetsSidebar}
          {viewMode === 'lifers'   && lifersSidebar}
        </div>
        )}

        {/* Map area. The ref is the CONTAINER half of the OI-01 fit measurement
            (useSearchControlFit) — the box the control row must stay inside,
            and the subtree the layers switcher is looked up in. */}
        <div ref={mapAreaRef} className={explorerStill ? 'sr-mx-area--still' : undefined} style={{ flex: 1, position: 'relative' }}>
          {/* Loading chip over the canvas while a search is in flight — the
              sidebar button already shows "Finding…", but on mobile (sidebar
              closed) the map itself gave no signal. */}
          {linkLanding ? (
            /* A widget-link landing (see `linkLanding`): the same chip, shown
               from the moment the link arrives, through the data load, the
               location fix and the fetch. aria-hidden because the landing is
               announced ONCE by the region below; this node is visual only. */
            <div className="sr-map-loading-chip sr-map-landing-chip" aria-hidden="true" style={{ maxWidth: 'calc(100% - 24px)', whiteSpace: 'normal', textAlign: 'center' }}>
              <Loader2 size={13} className="spin" aria-hidden="true" style={{ flexShrink: 0 }} />
              {landingLine}
            </div>
          ) : ((viewMode === 'hotspots' && hotspotsLoading) || (viewMode === 'targets' && targetsLoading) || (viewMode === 'lifers' && lifersLoading)) && (
            /* Bound + allow wrap (overriding the class's nowrap) so the centered
               chip stays compact on a narrow phone and doesn't reach across to
               touch the top-right layers switcher. */
            <div className="sr-map-loading-chip" role="status" style={{ maxWidth: 'calc(100% - 24px)', whiteSpace: 'normal', textAlign: 'center' }}>
              <Loader2 size={13} className="spin" aria-hidden="true" style={{ flexShrink: 0 }} />
              {viewMode === 'hotspots' ? 'Finding hotspots…' : viewMode === 'targets' ? 'Finding sightings…' : 'Finding nearby lifers…'}
            </div>
          )}
          {/* The landing's polite announcer: ALWAYS mounted (a live region
              inserted with its text often fails to announce), visually hidden,
              and filled once per link by the effect above. */}
          <div className="sr-only" role="status" aria-live="polite" data-testid="link-landing-announcer">{landingAnnouncement}</div>
          {/* The search-outcome live region (FR-25) — the top-centre statement
              slot's second occupant, sharing the anchor with the loading chip
              above and mutually exclusive with it in time (each handler clears
              the outcome before its fetch).

              Rendered ALWAYS, never hidden while idle — `display: none` removes
              an element from the ACCESSIBILITY TREE, which is the documented way
              to make a live region fail to announce, and a stylesheet guard
              rejects any rule that would. Only its CHILD changes, keyed by
              outcome.seq, because React bails out reconciling identical text and
              aria-live fires on mutation: two searches of two different areas
              that both find 3 hotspots are exactly that case, and here it is
              reachable in a few presses. NOTHING else may render inside the
              container, so its textContent is exactly the sentence read aloud.

              A failure re-tokenizes THIS node rather than opening a second card
              somewhere else: on a phone the sidebar is off screen, so the
              message must be visible, and when it is visible the visible node
              and the announced node must be the same node. */}
          <div className="sr-map-search-status" role="status" aria-live="polite">
            {outcome.text ? (
              <span
                key={outcome.seq}
                className={outcome.kind === 'error'
                  ? 'sr-map-search-status-msg sr-map-search-status-msg--error'
                  : 'sr-map-search-status-msg'}
              >
                {outcome.kind === 'error' ? <AlertCircle size={14} aria-hidden="true" /> : null}
                {outcome.text}
              </span>
            ) : null}
          </div>
          {/* Floating map controls, hidden while the mobile sidebar overlay is
              open. Fullscreen toggle shows on all widths; the Filters button is
              mobile-only (CSS). They sit in a flex cluster so they never overlap
              regardless of the Filters label width, and the cluster wraps so a
              fourth control cannot push one off the left edge of a phone. */}
          {/* The cluster wrapper is mounted unconditionally so the live region
              below survives every state (including the phone Filters overlay,
              where the sidebar's own "Use my location" can still produce a
              failure and is now the one control that can). Its INTERACTIVE
              contents stay gated on !sidebarOpen exactly as shipped, so the
              overlay still hides every FAB (FR-12) and SharePin still sees a
              null host and renders no button. Empty, the cluster is a 0x0
              pointer-events:none box. */}
          <div ref={fabClusterRef} className="sr-map-fab-cluster">
            {/* The location-failure message: its own full-width row at the TOP
                of this bottom-anchored cluster, so a message extends the cluster
                UPWARD and every button's position is byte-identical with and
                without one — the retry button never moves under the user's
                finger. (The schema's top-centre chip was measured unusable: at
                320px and 200% text scale the free band under the layer switcher
                is 96px and the longest describeLocationError() string renders
                227px tall.)

                The region is rendered ALWAYS, never hidden while idle — the
                SharePopup.tsx contract. It must be in the accessibility tree
                before its content changes, and `display: none` would remove it
                from that tree, so no `:empty` collapse rule may be added for it
                (globals.css says why at length; a stylesheet guard rejects one).
                Only its CHILD changes, keyed by geo.seq, because React bails out
                reconciling identical text and aria-live fires on mutation.
                NOTHING else may render inside the container, so that its
                textContent is exactly the message read aloud — hence
                `{geoError ? <span/> : null}` and nothing else. */}
            <div className="sr-map-geo-error" role="status" aria-live="polite">
              {geoError ? (
                <span key={geo.seq} className="sr-map-geo-error-msg">
                  <AlertCircle size={14} aria-hidden="true" />
                  {geoError}
                </span>
              ) : null}
            </div>
            {/* `!isLoadingSaved` joins the shipped `!sidebarOpen` gate rather than
                replacing it. The loading phase used to be an early return, so no
                FAB existed then; now that the tree renders while loading, two of
                these are NOT covered by `mapMounted` (the fullscreen button gates
                on `onToggleFullscreen`, and the Filters pill on nothing at all)
                and would appear over an empty map area on a phone. The cluster
                WRAPPER above stays unconditional, per the v0.5.83 contract that
                keeps its live region in the accessibility tree. */}
            {!sidebarOpen && !isLoadingSaved && (
              <>
              {/* "Search this area" — the fragment's FIRST child, which is what
                  satisfies FR-04 BY POSITION: there is no duplicated
                  `!sidebarOpen` condition to write and none that can drift from
                  the one the shipped discs already use. DOM order equals visual
                  order equals tab order, with no CSS `order` anywhere.

                  It sits AFTER .sr-map-geo-error (rendered above, outside this
                  fragment) and BEFORE the discs. Deliberate: the cluster is
                  bottom-anchored, so a row below the location-failure row keeps
                  an offset from the bottom that is invariant to whether a
                  location failure is on screen — the same property the geo-error
                  row's own comment protects, and the one that matters most here,
                  since a failed search's retry IS this control. */}
              {(showSearchArea || showRetained) && centerViewMode && (
                <div ref={searchAreaRowRef} className="sr-map-search-area-row">
                  <Button
                    type="button"
                    className="sr-map-search-area-btn sr-touch-target"
                    /* aria-disabled, NEVER the `disabled` attribute: disabling a
                       focused button drops focus to <body>, which is the exact
                       failure FR-24 exists to prevent. */
                    aria-disabled={showRetained}
                    aria-label={showRetained
                      ? searchAreaSearchedLabel(centerViewMode)
                      : SEARCH_AREA_LABEL[centerViewMode]}
                    onClick={e => {
                      // The no-op in the retained state.
                      if (!showSearchArea || !pendingSearch) return
                      // Read in an EVENT HANDLER, never in render. It
                      // distinguishes the keyboard case (the control holds
                      // focus, so removing it would drop focus off the map) from
                      // the WKWebView pointer case (it never took focus, and
                      // FR-24 permits removing it immediately).
                      if (document.activeElement === e.currentTarget) setRetainSearchBtn(true)
                      // Centre AND radius, both derived and both SENT (FR-11).
                      // The centre is also adopted into the sidebar's
                      // coordinate boxes (FR-10); the radius is NOT — the user
                      // asked to keep their Radius setting, so the sent radius
                      // and the sidebar's may differ and the drawn circle is
                      // what reports the size actually searched. Passing the
                      // radius rather than letting the handler read state is
                      // what makes the value sent and the value drawn the same
                      // number.
                      //
                      // The fourth argument is what stops the results fit from
                      // moving the map out from under the record this press is
                      // about to write. See HotspotMarkers' `autoFit`.
                      applyCenter(pendingSearch.lat, pendingSearch.lng, pendingSearch.radiusMi, true)
                    }}
                    onBlur={() => setRetainSearchBtn(false)}
                  >
                    <Search size={14} strokeWidth={2.2} aria-hidden="true" />
                    {SEARCH_AREA_TEXT}
                  </Button>
                </div>
              )}
              {/* The bird-tap focus pill (ios-lifer-widgets Stage 8): "Only
                  {name} · Show all", the cluster's action row in the Search
                  this area register. It sits BELOW that row, so when Search
                  this area appears the cluster grows upward and this row does
                  not move. The name is the matched eBird record's, never the
                  link's. The whole pill is the action. */}
              {activeFocus?.kind === 'focused' && (viewMode === 'lifers' || viewMode === 'targets') && (
                <div className="sr-map-search-area-row sr-map-focus-row">
                  <Button
                    type="button"
                    className="sr-map-search-area-btn sr-map-focus-btn sr-touch-target"
                    aria-label={focusPillLabel(activeFocus.name, viewMode)}
                    onClick={showAllFromFocus}
                  >
                    <span className="sr-map-focus-name">{focusPillText(activeFocus.name).only}</span>
                    <span className="sr-map-focus-action">{'\u00b7 '}{focusPillText(activeFocus.name).action}</span>
                  </Button>
                </div>
              )}
              {/* Pin Share's drop button portals in here, so it is the FIRST item
                  of this row (Pin, Fullscreen, Filters), no new corner is claimed
                  and the .sr-ios-app safe-area handling is inherited. The slot is
                  display:contents, so the button is a direct flex item and the
                  DOM order matches the visual order. The two shipped controls
                  below are untouched. */}
              <div className="sr-map-fab-slot" ref={setFabSlot} />
              {/* The centre-share FAB takes the share slot's place on the three
                  centre views, where SharePin is not mounted (right-click and
                  long-press already belong to the search centre there). The two
                  are mutually exclusive by construction, so the row has exactly
                  one share-family disc on every view and the slot's DOM position
                  is the same position either way.

                  It creates NO pin. It is a second route to the popup the
                  EXISTING search-centre pin already opens — v0.5.80's "resolved
                  by extension, not competition" extended, not reversed — which
                  is why it reads the one `centerShareOpen` state the pin sets
                  and why the popup below is untouched.

                  A direct child rather than a second display:contents slot or a
                  portal: `centerShareOpen` lives right here in MapExplorer, so
                  there is no <SnowMap> boundary to cross (the locate button's
                  own recorded reasoning, applied again). DOM order is visual
                  order is tab order, with no CSS `order` anywhere. */}
              {isCenterView && (
                <Button
                  type="button"
                  ref={centerShareFabRef}
                  /* Button's inherited tab stop keeps this disc reachable in
                     WebKit's default mode on the shipped Mac and iOS apps. */
                  className="sr-map-fab sr-map-fab--std sr-map-center-share-btn"
                  /* aria-EXPANDED, not aria-pressed: the share button's pressed
                     state means "this map is holding a pin", a property of the
                     map. This button holds nothing; it discloses a popup. The
                     green is the same green because the app has one active
                     convention, but the carrier and the meaning differ, and the
                     two buttons can never be on screen at once. */
                  aria-expanded={hasValidCenter ? centerShareShown : undefined}
                  /* aria-disabled, NOT disabled, and present rather than absent:
                     the locate button's focus-preserving precedent, and a
                     control that vanishes on some views at some times would
                     rebuild the ragged row this change exists to fix. Reachable
                     means a keyboard user can read the name that says how to
                     enable it. Pressing it must NOT set a centre — that would
                     re-run the view's search. */
                  aria-disabled={!hasValidCenter}
                  aria-label={centerShareLabel}
                  title={centerShareLabel}
                  onClick={e => {
                    if (!hasValidCenter) return
                    // Focus returns to this button either way: it is the opener
                    // when it opens, and re-pointing the ref at itself on a close
                    // keeps focus on the control just pressed instead of jumping
                    // to the pin that happened to open the popup earlier.
                    centerShareOpenerRef.current = e.currentTarget
                    if (centerShareShown) { closeCenterShare(); return }
                    // Pan first if the centre is off screen, or the popup opens
                    // where the user cannot see it and the press looks dead. A
                    // camera move only: it does not touch lat/lng, does not move
                    // the pin and does not re-run the search. Reuses the shipped
                    // panTarget -> MapEffects flyTo so there stays one answer to
                    // "how does this map travel".
                    if (pointNeedsPan(centerLatNum, centerLngNum, mapBounds)) {
                      setPanTarget({ lat: centerLatNum, lng: centerLngNum })
                    }
                    setCenterShareOpen(true)
                  }}
                >
                  {/* The teardrop CenterPin draws: the button is a picture of
                      the pin whose popup it opens. */}
                  <MapPin size={17} strokeWidth={2.2} aria-hidden />
                </Button>
              )}
              {/* Location FAB — a direct child in DOM position after the share
                  slot, NOT a second display:contents slot: nothing here has to
                  cross the <SnowMap> boundary the way SharePin's portaled button
                  does. Direct child means DOM order = visual order = tab order
                  for free, and no shipped control moves (FR-10). No CSS `order`
                  anywhere; that would desynchronize tab order from reading order.

                  Absent in the single branch where <SetupRequired> replaces the
                  map: a press there would detect, arm panTarget, and do nothing
                  observable (no MapEffects is mounted to consume it), teaching
                  the user the control is unreliable, and it could raise an OS
                  location prompt for no benefit. The gate is "is there a map",
                  not "is there data" — on the three centre views the map and the
                  button both render with isSetupRequired true (FR-02). */}
              {mapMounted && showLocationControls() && (
                <Button
                  type="button"
                  /* The same inherited WebKit-safe tab stop as the disc above. */
                  className="sr-map-fab sr-map-fab--std sr-map-locate-btn"
                  /* aria-disabled, NOT disabled: disabling a focused button drops
                     focus to <body> in most browsers, which would break FR-06 for
                     the button the user just pressed. The re-entrancy guard
                     therefore lives here rather than in handleUseMyLocation,
                     which must stay textually unchanged (QA-03). */
                  aria-disabled={isLocating}
                  aria-label={locateLabel}
                  title={locateLabel}
                  onClick={() => { if (isLocating) return; void handleUseMyLocation() }}
                >
                  {isLocating
                    ? <Loader2 size={17} strokeWidth={2.2} className="spin" aria-hidden />
                    : <LocateFixed size={17} strokeWidth={2.2} aria-hidden />}
                </Button>
              )}
              {onToggleFullscreen && (
                <Button
                  ref={fullscreenButtonRef}
                  className="sr-map-fab sr-map-fab--std sr-map-fullscreen-btn"
                  onClick={onToggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  aria-pressed={!!isFullscreen}
                >
                  {/* size/strokeWidth match the rest of the family (17 / 2.2).
                      The px size= is the no-CSS fallback only — .sr-map-fab svg
                      sizes the glyph in rem so it tracks the box at 200% text
                      scale, which a px attribute cannot do. */}
                  {isFullscreen
                    ? <Minimize2 size={17} strokeWidth={2.2} />
                    : <Maximize2 size={17} strokeWidth={2.2} />}
                </Button>
              )}
              {/* .sr-touch-target raises the pill's fixed 36px box toward the
                  ~44px posture in the ≤640 tier only, so it reads as part of the
                  row now that all three discs are 2.75rem there. min-height beats
                  the class's own `height: 36px` in the used-value computation, so
                  the box grows instead of clipping; desktop is untouched. */}
              <Button
                ref={filtersButtonRef}
                className="sr-map-filters-btn sr-touch-target"
                /* Reset site 3 of 3: opening Filters unmounts the "Search this
                   area" button the same way a view switch does, with no blur. */
                onClick={() => { setRetainSearchBtn(false); setSidebarOpen(true) }}
                aria-label="Open map filters"
              >
                <Filter size={14} strokeWidth={2.5} />
                Filters
              </Button>
              </>
            )}
          </div>
          {/* The load-failure live region, mounted OUTSIDE the branch below and
              therefore present in EVERY phase this tab can be in — loading, the
              map, setup-required and the failure itself. It used to be the
              `role="alert"` on the error branch of that very ternary, which
              created the region at the instant its text existed: the
              insert-with-first-message trap (DECISIONS.md v0.5.83,
              `.claude/rules/ui.md`). This tab needs the always-mounted form more
              than most — its load effect does not reset the phase on a files-epoch
              reload, so a backup that stops being readable goes ready → error in
              one commit with no loading phase between. Idle it carries no styles
              and no content, so it computes to zero height above the map and
              shifts nothing. Keep it a SIBLING of the branch, never inside it. */}
          <TabLoadErrorAlert
            message={viewMode === 'sightings' ? loadErrorMessage : null}
            onGoToSettings={onGoToSettings}
          />
          {isLoadingSaved ? (
            /* height:100% rather than flex:1 — the map area is a block box, so
               only an explicit height gives the centring something to resolve
               against. With the mode bar and sidebar gated off it fills the tab,
               so this renders exactly the centred spinner the early return did. */
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Loader2 size={22} className="spin" style={{ color: 'var(--sr-accent)' }} />
            </div>
          ) : isSetupRequired && viewMode === 'sightings' ? (
            <SetupRequired
              title="eBird Backup Required"
              body="Map Explorer needs your eBird backup to show your sightings on the map. Hotspot and Media Targets modes also benefit from a backup for visited classification."
              steps={EBIRD_BACKUP_STEPS}
              onGoToSettings={onGoToSettings}
            />
          ) : loadErrorMessage !== null && viewMode === 'sightings' ? null : (
            // The still's two boxes (D-14): the outer one names it and takes the
            // press, the inner one is inert and takes no pointer. Two, not one,
            // because an inert element leaves the accessibility tree itself, so
            // the name cannot sit on it; and not the map area, whose live
            // regions (the search outcome, the landing announcer, the load
            // failure) must stay in the tree. Both are 100% high and carry no
            // other style, so above the tier the map lays out as at HEAD.
            <div
              className={explorerStill ? 'sr-mx-still-host sr-map-still' : 'sr-mx-still-host'}
              role={explorerStill ? 'img' : undefined}
              aria-label={explorerStill ? STILL_NAMES.explorer : undefined}
              onClick={explorerStill ? openFromStill : undefined}
            >
            <div className="sr-map-still-body" inert={explorerStill}>
            <SnowMap
              initialViewState={{ longitude: -100, latitude: 45, zoom: 4 }}
              style={{ height: '100%', width: '100%' }}
              switcher
            >
              <StillCredits still={explorerStill} />
              <MapEffects
                panTarget={panTarget}
                onPanDone={handlePanDone}
                defaultCenter={defaultCenter}
                onDefaultDone={handleDefaultCenterDone}
              />
              <BoundsTracker onBounds={handleBounds} />
              {/* Mute the basemap (grey the land fills / desaturate raster bases)
                  while a county or atlas shading ramp is active, so the ramp pops. */}
              <BasemapDesaturation active={shadeByCounty || shadeByBreeding} />
              {atlasEnabled && (
                <AtlasLayer
                  data={atlasData}
                  shade={shadeByBreeding}
                  breedingByBlock={breedingByBlock}
                  useTextures={useTextures}
                />
              )}
              {countyLinesEnabled && (
                <CountyLayer
                  data={countyData}
                  shade={shadeByCounty}
                  aggregates={countyAggregates}
                  tiers={countyTiers}
                  metric={countyMetric}
                  completeness={countyMetric === 'completeness' ? countyCompleteness : null}
                  useTextures={useCountyTextures}
                  onOpenSpecies={onOpenSpecies}
                  hasEntryFor={hasEntryFor}
                  taxonCodeFor={name => speciesCodeMap[name]}
                  isPublicHotspot={isHotspot}
                />
              )}
              {detectedLocation && !centerPinShown && <DetectedLocationPin position={detectedLocation} />}
              {isCenterView && (
                <>
                  {/* The searched area, drawn from the RECORD and never from the
                      live viewport, so panning moves the map under a stationary
                      circle. Per-view falls out of the lookup above, and
                      isCenterView already excludes My Sightings; records are not
                      cleared on a view switch, so switching back restores that
                      view's circle. Inert by construction — see the component. */}
                  {/* `rampActive` is the SAME expression BasemapDesaturation
                      takes above, so the two map effects that respond to a
                      shading ramp can never disagree about whether one is on.
                      It backs the scrim off to where it cannot push a county or
                      atlas tier past its neighbour (OI-02). */}
                  {activeRecord && (
                    <SearchedAreaLayer
                      record={activeRecord}
                      rampActive={shadeByCounty || shadeByBreeding}
                    />
                  )}
                  {/* Untouched: this IS the drop-to-search path (QA-54 asks a
                      reviewer to confirm it is literally the same code as before). */}
                  <CenterPinDropper onDrop={applyCenter} />
                  {centerPinShown && (
                    <CenterPin
                      lat={centerLatNum}
                      lng={centerLngNum}
                      onMove={applyCenter}
                      onActivate={() => {
                        // Record the pin as the opener so focus comes back here
                        // and not to the FAB, which opens the same popup.
                        centerShareOpenerRef.current = centerPinButtonRef.current
                        setCenterShareOpen(true)
                      }}
                      buttonRef={centerPinButtonRef}
                    />
                  )}
                  {/* On a center drag `applyCenter` updates lat/lng and this popup
                      reads the same values, so an open popup follows the pin and
                      its next copy carries the new coordinates. No extra wiring. */}
                  {centerShareShown && (
                    <SharePopup
                      lat={centerLatNum}
                      lng={centerLngNum}
                      compact={false}
                      offset={32}
                      onClose={closeCenterShare}
                    />
                  )}
                </>
              )}
              {viewMode === 'sightings' && !isSetupRequired && (
                <SharePin compact={false} buttonHost={fabSlot} />
              )}
              {viewMode === 'sightings' && !isSetupRequired && (
                <SightingMarkers locations={filteredLocations} displayMode={displayMode} pointSize={pointSize} heatIntensity={heatIntensity} shadingFillId={atlasEnabled && shadeByBreeding ? 'sr-atlas-fill' : countyLinesEnabled && shadeByCounty ? 'sr-county-fill' : undefined} sel={selectedSightingLocId} onSelect={setSelectedSightingLocId} />
              )}
              {viewMode === 'hotspots' && hotspotPins && (
                /* modeCls + popupExtra are PROPS — never in the key (a mode or
                   window switch is a cosmetic in-place re-render: no remount,
                   no re-fit, no popup dismissal — NFR-04). */
                <HotspotMarkers key={hotspotPins.length} pins={hotspotPins} hiddenKinds={hiddenKinds} sel={selectedHotspotLocId} onSelect={setSelectedHotspotLocId} autoFit={framedByViewport.hotspots !== true} modeCls={hotspotModeCls} popupExtra={hotspotColorMode !== 'default' ? hotspotPopupExtra : undefined} tierRings={hotspotTierRings} />
              )}
              {viewMode === 'targets' && targetPins && (
                <TargetMarkers key={`${targetPins.length}-${targetViewMode}`} pins={displayedTargetPins} speciesCodeMap={speciesCodeMap} hasEntryFor={hasEntryFor} onOpenSpecies={onOpenSpecies} sel={selectedTargetLocId} onSelect={setSelectedTargetLocId} markerMode={targetMarkerMode} autoFit={framedByViewport.targets !== true} />
              )}
              {viewMode === 'lifers' && liferPins && (
                <NearbyLiferMarkers key={`${displayedLiferLocations.length}-${liferWindow}`} pins={displayedLiferLocations} speciesCodeMap={speciesCodeMap} onOpenSpecies={onOpenSpecies} sel={selectedLiferLocId} onSelect={setSelectedLiferLocId} markerMode={liferMarkerMode} autoFit={framedByViewport.lifers !== true} />
              )}
            </SnowMap>
            </div>
            </div>
          )}
        </div>
      </div>
      {/* The opener, inside the panel's fixed height (D-14): rendered only while
          the map is a still. Its helper line is for assistive tech only here,
          where every pixel of the panel is map. */}
      <FsOpenRow fs={stillOpenerHost} label={OPEN_MAP_LABEL} note={OPEN_MAP_NOTE} noteHidden />
    </div>
  )
}

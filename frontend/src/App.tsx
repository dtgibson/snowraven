import { Button } from './components/ui/Button'
import { Link } from './components/ui/Link'
import { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo, useSyncExternalStore, lazy, Suspense, createContext, useContext } from 'react'
import { Search, Loader2, ClipboardCopy, Check, AlertCircle } from 'lucide-react'
import { transport, TransportError } from './lib/transport'
import { classifyLiveError, OFFLINE_MESSAGE, NO_KEY_MESSAGE, type LiveErrorKind } from './lib/offlineMessage'
import { isOfflineError } from './lib/offlineDetect'
import { OfflineMessage, StalenessCue } from './components/OfflineMessage'
import { storage } from './lib/storage'
import { isTauri } from './lib/platform'
import { showICloudSync } from './lib/platformGates'
import { notifyFilesChanged } from './lib/filesChanged'
import { useFilesEpoch } from './lib/useFilesEpoch'
import { useTabScrollReset } from './lib/useTabScrollReset'
import { notifyKeysChanged } from './lib/keysChanged'
import { useKeysEpoch } from './lib/useKeysEpoch'
import { widgetsSupported } from './lib/widgets/widgetHandover'
import { alertsSupported } from './lib/alerts/alertsState'
import { useAlertsInboxHost } from './lib/alerts/alertsInboxHost'
import { AlertsInboxBell } from './components/AlertsInboxEntry'
import { clearPendingLink, getPendingLink, subscribePendingLink } from './lib/links/linkRequest'
import { compactChrome } from './lib/platformGates'
import { copyText } from './lib/clipboard'
import { extractChecklistId, isValidChecklistId } from './lib/checklistId'
import { buildCombined } from './lib/tideFormatter'
import { tideTooFarNotice, tideOverrideLabel } from './lib/tideNotice'
import type { TideResponse } from './lib/tide'
import type { KeyStatus } from './lib/keyStatus'
import { readStoredScale, persistTextScale, applyScaleToDom, hydrateStoredScale } from './lib/textScale'
import type { TextScale } from './lib/textScale'
import { applyTheme, hydrateStoredTheme, subscribeSystemThemeChanges } from './lib/theme'
import { setDateFormatPref, asDateFormatPref } from './lib/formatDate'
import type { DateFormatPref } from './lib/formatDate'
import { formatObsDate } from './lib/compareChecklists'
import { LifeList } from './components/LifeList'
import { BreedingCodeList } from './components/BreedingCodeList'
import { NamedBirds } from './components/NamedBirds'
import { Settings } from './components/Settings'
import { SetupFlowHost } from './components/setup/SetupFlowHost'
import type { SetupMode } from './lib/setup/setupSteps'
import { markSetupSeen, readSetupLaunch } from './lib/setup/setupLaunch'
import { RUN_SETUP_AGAIN_ID } from './lib/setup/setupShellCopy'
import { TabNav, type NavItem } from './components/TabNav'
import { TAB_ICONS } from './lib/tabIcons'
import { useIsPhone } from './lib/useIsPhone'
import type { ContentReserve } from './lib/navDensity'
import { RavenGlyph } from './components/RavenGlyph'
import { OutboundLink } from './components/OutboundLink'
import { EditCommentLink, SnowRavenMiniLink } from './components/WeatherTabLinks'
// Footer update affordance — renders null on iOS/iPadOS (FR-14, mobile-app).
import { UpdateFooter, type UpdateStatus } from './components/UpdateFooter'
import { WeatherForecastPanel } from './components/WeatherForecastPanel'
import { WeatherBacklog } from './components/WeatherBacklog'
import { loadEbirdObservations } from './lib/observationsCache'
import { buildChecklistRows } from './lib/checklistsTab'
import { resolveBacklogRows, BACKLOG_SUPERSEDED, type ResolvedBacklogRows } from './lib/weatherBacklogLoad'
import { useEmbeddedMediaPreference } from './lib/useEmbeddedMediaPreference'
import { useMapPanelChrome } from './lib/mapPanelChrome'
import { usePaletteHotkey } from './lib/usePaletteHotkey'
// Already on the entry graph through NamedBirdRow (mapFullscreenEntrySafe.test.ts):
// the tab-showing input of the embedded maps' fullscreen (decisions.md E-09).
import { MapTabShowingProvider } from './lib/useMapFullscreen'
import { restoreOpenerFocus, type PaletteOpener } from './lib/paletteFocus'
import { releaseLaunch } from './lib/launch'

// Lazy chunks. The map (maplibre-gl ~270 KB gz), stats (recharts ~112 KB gz), Species
// Detail, and Help are kept out of the entry bundle so first paint is light. Named
// import thunks so the same loaders can be idle-prefetched (see the effect below) —
// returning users get instant tab opens without paying the weight on first paint.
const importMapExplorer = () => import('./components/MapExplorer')
const importSpeciesDetail = () => import('./components/SpeciesDetail')
const importBirdingStats = () => import('./components/BirdingStats')
const importHelpDocs = () => import('./components/HelpDocs')
// List Comparer and Checklists are also lazy: they don't pull maplibre/recharts,
// so this only trims their own code out of the entry chunk (smaller first paint).
const importListComparer = () => import('./components/ListComparer')
const importChecklists = () => import('./components/Checklists')
const importCalendar = () => import('./components/Calendar')
// The Targets tab (targets-tab): lazy like the tabs above, so its parser, its
// day cache and its county picker ride their own chunk (entryChunk.test.ts).
const importTargets = () => import('./components/targets/Targets')
// The Life Lists tab (life-lists-tab): lazy, so its derivation, copy and
// provenance reader ride their own chunk (entryChunk.test.ts, NFR-06).
const importLifeLists = () => import('./components/lifeLists/LifeListsTab')
// The Hotspot Reports tab (hotspot-reports): lazy, so its index, its picker,
// its report sections and its copy ride their own chunk, and its map rides a
// second lazy chunk inside it (entryChunk.test.ts, NFR-09). Not warmed at idle,
// the Life Lists precedent.
const importHotspotReports = () => import('./components/hotspotReports/HotspotReportsTab')
// The Family Tree tab (family-rollups-and-tree): lazy, so the family asset, its
// derivation, its copy and its table ride their own chunks (entryChunk.test.ts,
// NFR-06). Not warmed at idle, the Life Lists precedent.
const importFamilyTree = () => import('./components/familyTree/FamilyTreeTab')
// The per-row Named Birds map chunk (maplibre). The component is lazy-rendered
// inside NamedBirdRow; this is just the idle prefetch (same module → same chunk),
// so opening a row stays instant for returning users.
const importSightingsMap = () => import('./components/SightingsMap')
// The command palette. Lazy on the same HelpDocs pattern as the seven above --
// only the chord listener, the hint, the copy and the focus helper ride the
// entry chunk (command-palette NFR-01; entryChunk.test.ts guards both halves).
const importCommandPalette = () => import('./components/CommandPalette')
const MapExplorer = lazy(() => importMapExplorer().then(m => ({ default: m.MapExplorer })))
const SpeciesDetail = lazy(() => importSpeciesDetail().then(m => ({ default: m.SpeciesDetail })))
const BirdingStats = lazy(() => importBirdingStats().then(m => ({ default: m.BirdingStats })))
const HelpDocs = lazy(() => importHelpDocs().then(m => ({ default: m.HelpDocs })))
const ListComparer = lazy(() => importListComparer().then(m => ({ default: m.ListComparer })))
const Checklists = lazy(() => importChecklists().then(m => ({ default: m.Checklists })))
const Calendar = lazy(() => importCalendar().then(m => ({ default: m.Calendar })))
const Targets = lazy(() => importTargets().then(m => ({ default: m.Targets })))
const LifeListsTab = lazy(() => importLifeLists().then(m => ({ default: m.LifeListsTab })))
const HotspotReportsTab = lazy(() => importHotspotReports().then(m => ({ default: m.HotspotReportsTab })))
const FamilyTreeTab = lazy(() => importFamilyTree().then(m => ({ default: m.FamilyTreeTab })))
const CommandPalette = lazy(() => importCommandPalette().then(m => ({ default: m.CommandPalette })))
// The Alerts inbox sheet (ios-alerts design-spec 7.3, the revision after the
// live look). Lazy like Help and the palette, and reachable only on iPhone and
// iPad: the entry controls exist there alone (alertsInboxEntry.ts's gate).
const importAlertsInboxSheet = () => import('./components/AlertsInboxSheet')
const AlertsInboxSheet = lazy(importAlertsInboxSheet)
import {
  type ConfigurableTab,
  type Tab,
  type TabLayoutState,
  type SerializedLayout,
  loadTabLayout,
  saveTabLayout,
  parseLayout,
  serializeLayout,
  visibleTabs,
  DEFAULT_TAB_ORDER,
  TAB_LABELS,
} from './lib/tabLayout'

// Settings-seam key for the tab layout (desktop persistence — localStorage is
// ephemeral in Tauri's WKWebView, so the layout must go through the storage seam).
const TAB_LAYOUT_SETTING = 'tabLayout'

type AppState =
  | { status: 'idle' }
  | { status: 'loading' }
  // replayedAt: ms epoch when this result came from the offline replay store
  // (FR-28/FR-31), else null for a fresh/live result.
  | { status: 'success'; formatted: string; checklistId: string; locName: string; obsDt: string; replayedAt: number | null }
  // errorKind distinguishes the three states (FR-35): offline / no-key / server error.
  | { status: 'error'; message: string; errorKind: LiveErrorKind }

// The tide box's own independent state — a tide failure never touches weather.
type TideState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; formatted: string; body: string; replayedAt: number | null }
  | { status: 'too-far'; station: string; distanceMi: number }
  | { status: 'outside-us'; station: string; distanceMi: number }
  | { status: 'unavailable' }
  | { status: 'error'; errorKind: LiveErrorKind }

// Tabs that mount on first open and then stay mounted, so their state + parsed data
// survive tab switches without re-loading. Everything EXCEPT the always-present
// Weather tab defers its mount — and therefore its startup data work (CSV parses, the
// synchronous breeding-code parse, /taxonomy/codes POSTs, files-status reads) — until
// the tab is first opened, instead of running it all on first paint.
const DEFERRED_TABS: Tab[] = [
  'map-explorer', 'species-detail', 'birding-stats', 'calendar', 'targets',
  'comparer', 'life-list', 'breeding-codes', 'named-birds', 'checklists', 'life-lists', 'hotspot-reports', 'family-tree', 'settings',
]

// Setter for the persistent loading-status region (mounted once in App, OUTSIDE
// every Suspense boundary). A live region must already exist before its text
// changes to be announced reliably (F068) — a status node that MOUNTS together
// with the Suspense fallback (as TabLoading once did) is announced inconsistently.
const TabLoadingAnnouncerContext = createContext<(label: string | null) => void>(() => {})

// Fallback shown while a lazy tab's chunk is being fetched. Visual-only (no
// role=status): on mount it pushes its label to the persistent announcer outside
// the Suspense boundary, and clears it on unmount — so the live region the AT
// observes is never mounted at the same instant as its text (F068).
function TabLoading({ label = 'Loading…' }: { label?: string }) {
  const announce = useContext(TabLoadingAnnouncerContext)
  useEffect(() => {
    announce(label)
    return () => announce(null)
  }, [announce, label])
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', justifyContent: 'center', padding: 48, minHeight: 200 }}>
      <Loader2 size={22} className="spin" style={{ color: 'var(--sr-text-muted)' }} aria-hidden="true" />
      <span style={{ fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>{label}</span>
    </div>
  )
}

export default function App() {
  // Web/Pi: loadTabLayout reads localStorage synchronously, so the saved layout
  // is correct on first paint (no flash). Desktop: localStorage is wiped on every
  // WKWebView relaunch, so this starts at the default and the saved layout is
  // hydrated from the storage seam in the effect below.
  const [tabLayout, setTabLayout] = useState<TabLayoutState>(loadTabLayout)
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const layout = loadTabLayout()
    const first = layout.order.find(t => !layout.hidden.has(t))
    return first ?? 'settings'
  })
  const [input, setInput] = useState('')
  const [state, setState] = useState<AppState>({ status: 'idle' })
  const [copied, setCopied] = useState(false)
  const [tideState, setTideState] = useState<TideState>({ status: 'idle' })
  const [tideCopied, setTideCopied] = useState(false)
  const [bothCopied, setBothCopied] = useState(false)
  const lastLookupId = useRef('')
  // Mobile-only: Map Explorer occupies the full viewport when true.
  const [mapFullscreen, setMapFullscreen] = useState(false)
  // A widget tap (ios-lifer-widgets FR-36/FR-37): a parsed, allowlisted link
  // from lib/links/linkRequest.ts. Each new link id switches to the Map
  // Explorer once, whether or not the saved layout shows it (OQ-03; the layout
  // is not written). ADJUSTED DURING RENDER rather than in an effect, the same
  // shape MapExplorer.tsx uses for its tier adjustments: it is keyed on the id,
  // so it is self-terminating, and the Map Explorer then applies the link and
  // clears it through `onLinkRequestApplied`.
  const pendingLink = useSyncExternalStore(subscribePendingLink, getPendingLink, getPendingLink)
  const [linkTabId, setLinkTabId] = useState<number | null>(null)
  if (pendingLink !== null && pendingLink.id !== linkTabId) {
    setLinkTabId(pendingLink.id)
    setActiveTab('map-explorer')
  }
  // Whichever route changed the tab, it opens at its top.
  useTabScrollReset(activeTab)
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ kind: 'idle' })
  const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null)
  // The data-file epoch (lib/filesChanged.ts): bumped by a Settings upload or
  // clear AND by an iCloud arrival or synced clear, so every prop-threaded tab
  // below re-enters its loading phase either way (icloud-sync FR-35).
  const filesVersion = useFilesEpoch()
  // The API-key epoch (lib/keysChanged.ts): bumped by a Settings save or
  // clear AND by an iCloud key arrival or synced clear, so the missing-key
  // notices below and the prop-threaded Map Explorer re-read the keys either
  // way, without a relaunch (icloud-api-key-sync FR-23/FR-24).
  const keysVersion = useKeysEpoch()
  // Bumped when the date-format preference changes. formatDate() reads the pref
  // from a module-var at render time, so bumping this re-renders the whole tree
  // and every date reflects the new preference immediately (no remount).
  const [dateFormatVersion, setDateFormatVersion] = useState(0)
  const [mediaListFilter, setMediaListFilter] = useState<'is-target' | undefined>(undefined)
  // Weather Backlog (bottom of the Weather tab). Rows are built lazily — only
  // after the user first expands the backlog — so the default Weather tab paint
  // stays free of a backup parse. `undefined` = still building; `null` = no backup
  // STORED (the needs-data guidance); `BACKLOG_LOAD_FAILED` = one is stored and it
  // would not load; an array = built rows. The last two are separate states on one
  // prop because they need opposite copy, and one prop because a flag beside it
  // would admit "failed and ready at once".
  const [backlogRows, setBacklogRows] = useState<ResolvedBacklogRows | undefined>(undefined)
  const [backlogRequested, setBacklogRequested] = useState(false)
  // The Weather card widens for a plan on the wide tier (tide-weather-planner
  // D4-13): the panel reports whether a plan is on screen.
  const [planOnScreen, setPlanOnScreen] = useState(false)
  // Click any bird name → open + select it on the Species Detail tab (single-use).
  const [requestedSpecies, setRequestedSpecies] = useState<string | undefined>(undefined)
  // Documentation overlay — lifted to App so a Help affordance is reachable from
  // every tab (the footer), not only the button inside Settings.
  const [helpOpen, setHelpOpen] = useState(false)
  // Text for the persistent loading-status region rendered once in <main>, outside
  // every Suspense boundary. The TabLoading fallbacks set/clear it via context, so
  // the live region pre-exists its text change and AT announces it reliably (F068).
  const [tabLoadingLabel, setTabLoadingLabel] = useState<string | null>(null)
  // Heavy tabs mount on first open and then stay mounted (preserving their state).
  // Seeded with the initial active tab so a heavy default tab mounts immediately.
  const [mountedTabs, setMountedTabs] = useState<Set<Tab>>(() =>
    DEFERRED_TABS.includes(activeTab) ? new Set([activeTab]) : new Set()
  )
  // The launch decision (first-run-setup-flow schema.md section 2): null =
  // undetermined, true = the setup flow opens (no keys, no files, no marker).
  const [coldStart, setColdStart] = useState<boolean | null>(null)
  // The static launch frame covers only the existing first-destination choices.
  // Web layout is synchronous; native layout and a cold widget URL can resolve
  // alongside first-run detection without waiting for any tab's own data.
  const [layoutSettled, setLayoutSettled] = useState(() => !isTauri())
  const [initialLinkSettled, setInitialLinkSettled] = useState(() => !widgetsSupported())
  // The setup flow, when it shows: a first run from the launch decision, or a
  // re-run from Settings' Run setup again (FR-61). In memory only.
  const [setupMode, setSetupMode] = useState<SetupMode | null>(null)
  const setupClosedFrom = useRef<SetupMode | null>(null)
  // In-app Text Size (rem multiplier on the root). Initial value is read sync from
  // localStorage (web flash-free); desktop hydrates the durable value after mount.
  const [textScale, setTextScaleState] = useState<TextScale>(readStoredScale)
  const {
    disableEmbeddedMedia,
    embedAllowed,
    preferenceError: embeddedMediaPreferenceError,
    preferenceSaving: embeddedMediaPreferenceSaving,
    setDisableEmbeddedMedia,
  } = useEmbeddedMediaPreference()

  // The Map Explorer panel's height is `calc(100dvh - <chrome>)`, and the chrome
  // is measured rather than assumed — the constant it replaces under-counted the
  // real header + tab nav + footer by 45 to 135px at the default text size and by
  // up to 352px at 200%, pushing the map's own buttons below the bottom of the
  // window, and no single number could have been right at both. These two refs
  // are the whole of what the measurement needs: everything above <main>, and
  // everything below it.
  const mainRef = useRef<HTMLElement>(null)
  const footerRef = useRef<HTMLParagraphElement>(null)
  // The phone bottom bar, when one is showing. It is `position: fixed`, so it is
  // NOT in <main>'s sibling flow and neither `above` nor `below` can see it — its
  // measured height has to be added to the chrome explicitly, or the map panel
  // and the footer sit underneath it (nav-rework).
  // STATE, not a ref: the bar mounts and unmounts with the density, and the chrome
  // measurement has to rebuild its ResizeObserver when it does — which a ref's
  // silent mutation would never tell it.
  const [navBarEl, setNavBarEl] = useState<HTMLElement | null>(null)
  useMapPanelChrome(mainRef, footerRef, navBarEl)

  // The app shell, whose width is what the nav's density derivation measures.
  // Deliberately the shell and never the nav's own box: the shell's width is set
  // by the app root and cannot move when the nav changes density, which is what
  // makes the derivation feedback-free.
  // STATE for the same reason navBarEl is: the nav measures this box, and React
  // attaches a PARENT's ref only after its children's layout effects have run, so
  // a ref would read null on the first commit and the nav's ResizeObserver would
  // never attach at all.
  const [shellEl, setShellEl] = useState<HTMLElement | null>(null)
  // Owned here rather than inside the nav because App PLACES the nav by density:
  // a column inside the shell at sidebar/rail density, a fixed bar after it at
  // phone density. Putting the bar first in the DOM and moving it visually would
  // desynchronize tab order from reading order (WCAG 2.4.3).
  const isPhone = useIsPhone()

  const handleFilesSaved = useCallback(() => notifyFilesChanged(), [])

  const navigateToMediaList = useCallback(() => {
    setActiveTab('life-list')
    setMediaListFilter('is-target')
  }, [])

  const resetMediaListFilter = useCallback(() => setMediaListFilter(undefined), [])

  const navigateToSpeciesDetail = useCallback((commonName: string) => {
    setActiveTab('species-detail')
    setRequestedSpecies(commonName)
  }, [])

  const clearRequestedSpecies = useCallback(() => setRequestedSpecies(undefined), [])

  // Open Hotspot Reports on one location (visited-hotspots-in-search FR-29): a
  // single-use request carrying only the Location ID, consumed by the tab once
  // its phase has settled for the current file, then cleared. The species
  // route's shape, line for line; a later choice before consumption replaces it.
  const [requestedLocation, setRequestedLocation] = useState<string | undefined>(undefined)
  const navigateToHotspotReport = useCallback((locationId: string) => {
    setActiveTab('hotspot-reports')
    setRequestedLocation(locationId)
  }, [])
  const clearRequestedLocation = useCallback(() => setRequestedLocation(undefined), [])

  // ── The command palette ────────────────────────────────────────────────────
  //
  // Focus return (FR-12) uses the shipped ModalDialog trigger-getter contract and
  // the `restoreFiltersFocusRef` shape from MapExplorer.tsx: the restore MUST run
  // in an effect on the commit AFTER the close, because the palette unmounts on
  // close and an effect inside it could not run then. The decision itself lives
  // in lib/paletteFocus.ts so it is testable without rendering App.tsx; what is
  // left here is one call. `mainRef.current` is the final fallback -- <main> is
  // always present and never inert -- so focus can never land on <body>.
  const paletteOpenerRef = useRef<PaletteOpener | null>(null)
  const restorePaletteFocusRef = useRef(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const openPalette = useCallback((opener: PaletteOpener | null) => {
    paletteOpenerRef.current = opener
    setPaletteOpen(true)
  }, [])
  const closePalette = useCallback(() => {
    restorePaletteFocusRef.current = true
    setPaletteOpen(false)
  }, [])
  useEffect(() => {
    if (paletteOpen || !restorePaletteFocusRef.current) return
    restorePaletteFocusRef.current = false
    restoreOpenerFocus(paletteOpenerRef.current, mainRef.current)
  }, [paletteOpen])

  // ── The Alerts inbox sheet (ios-alerts design-spec 7.3 and 7.5) ───────────
  //
  // The host owns open/close, "last viewed" and the focus restore after the
  // close commits; see lib/alerts/alertsInboxHost.ts. The palette's row closes
  // the palette through its ONE close path and then opens the sheet: the
  // palette's own restore is cancelled here and its opener becomes the sheet's,
  // so focus goes back to whatever opened the palette when the sheet closes.
  const inboxHost = useAlertsInboxHost(mainRef)
  const { openInbox } = inboxHost
  const openInboxFromPalette = useCallback(() => {
    restorePaletteFocusRef.current = false
    openInbox(paletteOpenerRef.current ?? { trigger: () => null })
  }, [openInbox])

  // The chord, always armed, at `window` in the capture phase. The opener is
  // captured EAGERLY here: the element handed back is `document.activeElement`
  // as of the press, closed over, because a getter that re-read it later would
  // return the palette's own query input.
  usePaletteHotkey({
    open: paletteOpen,
    onOpen: activeElement => openPalette({ trigger: () => activeElement }),
    onClose: closePalette,
  })

  // FR-19, and NOT `setActiveTab` passed raw. `mapFullscreen` is a plain
  // useState that nothing resets on a tab change; instead every App-level path
  // that navigates AWAY from a fullscreen Map Explorer collapses it first
  // (onGoToSettings, onNavigateToMediaList, onOpenSpecies). Until now that
  // convention could not be violated, because while the map is fullscreen the
  // wide nav is inert and the phone bar is not rendered at all. THE PALETTE IS
  // THE FIRST SURFACE THAT CAN: FR-14 requires it to be fully operable in
  // exactly that state, and passing `setActiveTab` raw would leave
  // mapFullscreen true with activeTab elsewhere, silently returning the user to
  // a fullscreen map the next time they open the Map Explorer. It does NOT
  // collapse when the palette selects the Map Explorer itself -- collapsing a
  // map the user is looking at and did not ask to collapse would be a second
  // defect in the other direction.
  const selectTabFromPalette = useCallback((tab: Tab) => {
    if (tab !== 'map-explorer') setMapFullscreen(false)
    setActiveTab(tab)
  }, [])

  // FR-28. Byte-for-byte the wrapper MapExplorer already receives.
  const openSpeciesFromPalette = useCallback((name: string) => {
    setMapFullscreen(false)
    navigateToSpeciesDetail(name)
  }, [navigateToSpeciesDetail])

  // visited-hotspots-in-search FR-26 to FR-28: `openSpeciesFromPalette` with the
  // other tab, the same sequence of state changes, so a fullscreen Map Explorer
  // is collapsed first and an expanded embedded map ends where the species route
  // leaves it. It never reads or writes the hidden set: a hidden Hotspot Reports
  // tab is shown for the visit, as a hidden Species Detail is (FR-27).
  const openLocationFromPalette = useCallback((locationId: string) => {
    setMapFullscreen(false)
    navigateToHotspotReport(locationId)
  }, [navigateToHotspotReport])

  // Persist the layout durably per platform: storage seam on desktop (file-backed,
  // survives relaunch), localStorage on web/Pi (durable there and read synchronously
  // for a flash-free first paint).
  const persistLayout = useCallback((next: TabLayoutState) => {
    if (isTauri()) {
      void storage.setSetting<SerializedLayout>(TAB_LAYOUT_SETTING, serializeLayout(next))
    } else {
      saveTabLayout(next)
    }
  }, [])

  // Desktop only: hydrate the saved layout from the storage seam after mount,
  // since localStorage was cleared on relaunch. Web reads it synchronously above.
  useEffect(() => {
    if (!isTauri()) return
    let cancelled = false
    void storage.getSetting<SerializedLayout>(TAB_LAYOUT_SETTING).then(raw => {
      if (cancelled || !raw) return
      const restored = parseLayout(raw)
      setTabLayout(restored)
      // If the saved layout hides the tab we defaulted to, move to the first visible one.
      setActiveTab(current => {
        if (current === 'settings') return current
        // A widget tap asked for the Map Explorer explicitly (OQ-03): a saved
        // layout that hides it does not move the user off it while that
        // request is still being applied.
        if (current === 'map-explorer' && getPendingLink() !== null) return current
        return restored.hidden.has(current as ConfigurableTab)
          ? (visibleTabs(restored)[0] ?? 'settings')
          : current
      })
    }).catch(() => {
      // Keep the current default layout when the saved setting cannot be read.
    }).finally(() => {
      if (!cancelled) setLayoutSettled(true)
    })
    return () => { cancelled = true }
  }, [])

  // A cold iOS widget URL must be taken before the first shell is exposed.
  // Start this alongside the layout and setup-launch reads, not behind the old
  // after-paint timer. The hand-over writer remains deferred below.
  useEffect(() => {
    if (!widgetsSupported()) return
    let cancelled = false
    void import('./lib/links/linkController')
      .then(m => m.bootLinkController())
      .catch(() => {})
      .finally(() => { if (!cancelled) setInitialLinkSettled(true) })
    return () => { cancelled = true }
  }, [])

  useLayoutEffect(() => {
    if (coldStart !== null && layoutSettled && initialLinkSettled) releaseLaunch()
  }, [coldStart, layoutSettled, initialLinkSettled])

  const handleReorder = useCallback((newOrder: ConfigurableTab[]) => {
    setTabLayout(prev => {
      const next = { ...prev, order: newOrder }
      persistLayout(next)
      return next
    })
  }, [persistLayout])

  const handleToggleVisibility = useCallback((tab: ConfigurableTab) => {
    setTabLayout(prev => {
      const newHidden = new Set(prev.hidden)
      if (newHidden.has(tab)) {
        newHidden.delete(tab)
      } else {
        newHidden.add(tab)
        // FR-08: if hiding the active tab, switch to the next visible one
        setActiveTab(current => {
          if (current === tab) {
            return prev.order.find(t => !newHidden.has(t)) ?? 'settings'
          }
          return current
        })
      }
      const next = { ...prev, hidden: newHidden }
      persistLayout(next)
      return next
    })
  }, [persistLayout])

  const handleRestoreDefaults = useCallback(() => {
    const next: TabLayoutState = { order: [...DEFAULT_TAB_ORDER], hidden: new Set() }
    setTabLayout(next)
    persistLayout(next)
  }, [persistLayout])

  const fetchKeyStatus = useCallback(async () => {
    try {
      const [ebird, openweather] = await Promise.all([
        storage.getApiKey('ebird'),
        storage.getApiKey('openweather'),
      ])
      setKeyStatus({ ebird, openweather })
    } catch {
      // silently fail — notices just won't appear
    }
  }, [])

  // Re-reads on mount and on every key epoch (a save here, or a synced key
  // applied by the iCloud controller); `keysVersion` is the trigger, not an
  // input, so it is read to keep the dependency honest.
  useEffect(() => { void keysVersion; const run = async () => { await fetchKeyStatus() }; run() }, [fetchKeyStatus, keysVersion])

  // Cold-start detection (first-run-setup-flow S-2): the four launch reads
  // settle one by one and feed one pure decision, so a rejected key or
  // file-status read keeps the first-run screen closed (unknown is never
  // empty). Resolves to false fast for returning users (no flash).
  useEffect(() => {
    let cancelled = false
    void readSetupLaunch().then(
      decision => {
        if (cancelled) return
        setColdStart(decision === 'open')
        if (decision === 'open') setSetupMode(m => m ?? 'first-run')
      },
      () => { if (!cancelled) setColdStart(false) },
    )
    return () => { cancelled = true }
  }, [])

  // Every exit (Skip setup, Escape, the closing step's control) closes the
  // flow and writes the marker; a re-run never clears it. Focus then goes to
  // the start of the main content after a first run, or back to Run setup
  // again after a re-run, never to the body (NFR-03).
  const closeSetup = useCallback(() => {
    setSetupMode(m => { setupClosedFrom.current = m; return null })
    void markSetupSeen()
  }, [])
  useEffect(() => {
    if (setupMode !== null || setupClosedFrom.current === null) return
    const from = setupClosedFrom.current
    setupClosedFrom.current = null
    if (from === 'rerun') document.getElementById(RUN_SETUP_AGAIN_ID)?.focus()
    else mainRef.current?.focus()
  }, [setupMode])
  const openSetupRerun = useCallback(() => setSetupMode('rerun'), [])

  // Apply the saved text scale app-wide on load, regardless of the open tab. The
  // index.html script covers web pre-paint; this also hydrates the durable value
  // from the storage seam (desktop, where localStorage is wiped on relaunch).
  useEffect(() => {
    applyScaleToDom(textScale)
    let cancelled = false
    void hydrateStoredScale().then(v => {
      if (cancelled || v === null) return
      setTextScaleState(v)
      applyScaleToDom(v)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleTextScale = useCallback((s: TextScale) => {
    setTextScaleState(s)
    persistTextScale(s)
  }, [])

  // Apply the saved date-format preference app-wide on load (default month-first).
  // formatDate() reads the module-var, so setting it once here makes every date
  // render in the chosen format from the first paint after hydration.
  useEffect(() => {
    let cancelled = false
    void storage.getSetting<DateFormatPref>('dateFormat').then(v => {
      if (cancelled || !v) return
      setDateFormatPref(asDateFormatPref(v))
      setDateFormatVersion(n => n + 1)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  // Settings calls this after persisting + applying a new date-format pref; bump
  // the version to re-render the tree so all dates update immediately.
  const handleDateFormatChange = useCallback(() => {
    setDateFormatVersion(n => n + 1)
  }, [])

  // Honor the saved theme app-wide on load. The index.html anti-flash script covers
  // web pre-paint via localStorage; on desktop localStorage is wiped each relaunch,
  // so hydrate the durable choice from the storage seam and apply it.
  useEffect(() => {
    let cancelled = false
    void hydrateStoredTheme().then(pref => {
      if (!cancelled && pref) applyTheme(pref)
    })
    return () => { cancelled = true }
  }, [])

  // Follow a live OS light/dark flip while the preference is System, on every
  // platform (android-release design-spec section 2; on Android this is also
  // what keeps the status and navigation bar glyphs matching the page).
  useEffect(() => subscribeSystemThemeChanges(), [])

  // iCloud Sync controller (macOS and iOS only). Boots AFTER first paint via a
  // zero-delay timer and a dynamic import, so nothing on the launch path waits
  // on it and nothing iCloud-specific rides the entry chunk (icloud-sync
  // FR-06; entryChunk.test.ts guards the import). On Windows, web and Pi the
  // gate is false and the module is never fetched.
  useEffect(() => {
    if (!showICloudSync()) return
    const t = setTimeout(() => {
      void import('./lib/icloud/icloudSync').then(m => m.bootICloudSync()).catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // iOS widget hand-over writer remains off the launch path. The parked-link
  // check above runs alongside destination selection; this CSV-reading writer
  // still starts after first paint and cannot hold the splash.
  useEffect(() => {
    if (!widgetsSupported()) return
    const t = setTimeout(() => {
      void import('./lib/widgets/widgetHandoverController').then(m => m.startWidgetHandover()).catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // iOS Alerts (ios-alerts, schema.md 6.2): the controller that reads the
  // native alert snapshot and installs the Settings section's actions. After
  // first paint, dynamic-imported, iPhone and iPad only; elsewhere the gate is
  // false and the module is never fetched (entryChunk.test.ts). Booting it
  // reads a snapshot and nothing else: no check, prompt or location read
  // happens until the user turns alerts on (FR-03).
  useEffect(() => {
    if (!alertsSupported()) return
    const t = setTimeout(() => {
      void import('./lib/alerts/alertsController').then(m => m.bootAlertsController()).catch(() => {})
      // Warm the inbox sheet so its first opening needs no fetch.
      void importAlertsInboxSheet().catch(() => {})
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // After first paint, warm the lazy chunks during idle time so opening a heavy tab
  // is instant for returning users — without adding their weight to the first paint.
  useEffect(() => {
    const warm = () => {
      // FIRST IN THE LIST, and that is load-bearing rather than tidy ordering:
      // the palette is the only chunk reachable from a GLOBAL CHORD at any
      // moment, while every other one needs a deliberate tab switch. Its
      // Suspense fallback is `null`, so without this line a cold first Cmd-K
      // renders NOTHING until the chunk lands -- and QA-20 would still pass,
      // because it tests the parse rather than the chunk. First paint is
      // unaffected: `warm` runs after paint, during idle.
      void importCommandPalette().catch(() => {})
      void importMapExplorer().catch(() => {})
      void importSpeciesDetail().catch(() => {})
      void importBirdingStats().catch(() => {})
      void importHelpDocs().catch(() => {})
      void importListComparer().catch(() => {})
      void importChecklists().catch(() => {})
      void importCalendar().catch(() => {})
      void importTargets().catch(() => {})
      // The per-row Named Birds map (maplibre) — warmed so opening a row is instant.
      void importSightingsMap().catch(() => {})
    }
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback
    const cic = (window as unknown as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback
    if (ric) {
      const h = ric(warm, { timeout: 3000 })
      return () => cic?.(h)
    }
    const t = setTimeout(warm, 1500)
    return () => clearTimeout(t)
  }, [])

  // Mark a heavy tab as mounted the first time it becomes active (then it stays mounted).
  useEffect(() => {
    if (DEFERRED_TABS.includes(activeTab)) {
      // The post-commit setState is the deliberate mount trigger: mounting the
      // heavy tab during the same render as the tab switch would block that
      // frame's paint, which is exactly what the deferral exists to avoid.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMountedTabs(prev => (prev.has(activeTab) ? prev : new Set(prev).add(activeTab)))
    }
  }, [activeTab])

  // Lock background scroll while the map is fullscreen (the panel covers everything).
  // Guarded on the active tab so it self-clears if navigation leaves the map tab.
  useEffect(() => {
    if (!(mapFullscreen && activeTab === 'map-explorer')) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [mapFullscreen, activeTab])

  // Reflect the active view in the page title (web/SPA orientation: 2.4.2) and,
  // on desktop, the native window title — Tauri v2 does NOT mirror document.title
  // to the OS window, so set it explicitly behind isTauri()
  // (core:window:allow-set-title). Label sourced the same way the nav does.
  const activeTabLabel = activeTab === 'settings' ? 'Settings' : TAB_LABELS[activeTab]
  useEffect(() => {
    const title = `${activeTabLabel} · SnowRaven`
    document.title = title
    if (isTauri()) {
      void import('@tauri-apps/api/window')
        .then(({ getCurrentWindow }) => getCurrentWindow().setTitle(title))
        .catch(() => {})
    }
  }, [activeTabLabel])

  // Returns the tide block { formatted, body } when a reading resolved, else null.
  // Uses getReplayable so a tide reading loaded online once re-shows offline
  // (FR-29) with a staleness cue; an offline error with no replay falls through
  // to the three-state classification (offline / no-key / server error, FR-35).
  const loadTide = useCallback(async (id: string, force: boolean): Promise<{ formatted: string; body: string } | null> => {
    setTideState({ status: 'loading' })
    try {
      const { data: t, replayedAt } = await transport.getReplayable<TideResponse>(
        `/tide/${encodeURIComponent(id)}`,
        force ? { force: '1' } : undefined,
      )
      if (t.status === 'ok' && t.formatted && t.body) {
        setTideState({ status: 'ok', formatted: t.formatted, body: t.body, replayedAt })
        return { formatted: t.formatted, body: t.body }
      } else if ((t.status === 'too-far' || t.status === 'outside-us') && t.station) {
        setTideState({ status: t.status, station: t.station.name, distanceMi: t.distanceMi ?? 0 })
      } else {
        setTideState({ status: 'unavailable' })
      }
    } catch (err) {
      setTideState({ status: 'error', errorKind: classifyLiveError(err).kind })
    }
    return null
  }, [])

  // Returns the formatted weather string on success, else null. Does NOT
  // auto-copy — handleLookup decides what to copy (weather alone, or combined).
  // getReplayable re-shows a previously-loaded reading offline (FR-28), preferred
  // over an offline error (FR-37); other failures classify three ways (FR-35).
  const loadWeather = useCallback(async (id: string): Promise<string | null> => {
    setState({ status: 'loading' })
    try {
      const { data, replayedAt } = await transport.getReplayable<{ formatted: string; checklist_id: string; loc_name: string; obs_dt: string }>(
        `/weather/${encodeURIComponent(id)}`
      )
      setState({ status: 'success', formatted: data.formatted, checklistId: data.checklist_id, locName: data.loc_name, obsDt: data.obs_dt, replayedAt })
      return data.formatted
    } catch (err) {
      // A DESKTOP service throws a plain Error carrying status/detail, never a
      // TransportError, so the non-TransportError arm is what puts its sentence
      // on screen. Without it the copy fell through to "Something went wrong.
      // Please try again." on Mac/iPhone/iPad while web/Pi showed the real
      // reason -- a vaguer cousin of the false "you're offline" this build
      // exists to remove, on the majority platform. Same expression as
      // MapExplorer / useHotspotActivity / useCountyCompleteness.
      const e = err as { detail?: string }
      const detail = err instanceof TransportError
        ? (err.detail ?? err.message)
        : (e.detail ?? (err instanceof Error ? err.message : undefined))
      const { kind, message } = classifyLiveError(err, { errorDetail: detail })
      setState({ status: 'error', message, errorKind: kind })
      return null
    }
  }, [])

  // State-free per-checklist weather lookup for the Weather Backlog. It makes the
  // SAME /weather/<id> transport call loadWeather makes (same URL shape,
  // encodeURIComponent, replay/offline behavior) but touches NONE of the
  // single-checklist section's UI state, so the backlog can never corrupt the
  // single lookup (NFR-10). It RETHROWS on failure so the backlog's own
  // classifyLiveError can pick the per-row offline/no-key/error state.
  const lookupBacklogWeather = useCallback(async (id: string): Promise<string | null> => {
    const { data } = await transport.getReplayable<{ formatted: string }>(
      `/weather/${encodeURIComponent(id)}`,
    )
    return data.formatted
  }, [])

  // Lazily build the backlog's rows once the user first expands it (onFirstExpand
  // sets backlogRequested), and rebuild when the eBird backup changes
  // (filesVersion). loadEbirdObservations is the parse-once cache, so this does
  // not re-parse a backup another tab already loaded.
  //
  // The decision itself lives in `lib/weatherBacklogLoad.ts`, not here: no test
  // in this repo renders `App.tsx`, so a branch written in this effect would be
  // unguarded. What is left here is one liveness check and one setter.
  //
  // No `.catch`, deliberately, and it is the same reasoning rather than an
  // omission: `resolveBacklogRows` never rejects, so the guard lives one layer
  // down where a test can drive it. That is a property of its shape, not a hope
  // about it -- every call it makes into one of these four functions is inside a
  // `try` there, both liveness checks and the row build included, with no stated
  // exceptions, and its own statements cannot throw. Its docstring owns the claim
  // and names the two ways this build got it wrong before getting it right; if an
  // exception is ever added there, this call site owes a `.catch`. The effect
  // this replaced needed its own `.catch` precisely because it had no such layer.
  useEffect(() => {
    if (!backlogRequested) return
    let alive = true
    void resolveBacklogRows({
      getFilesStatus: () => storage.getFilesStatus(),
      loadObservations: loadEbirdObservations,
      buildRows: observations => buildChecklistRows(observations, null),
      isCurrent: () => alive,
    }).then(next => {
      if (!alive || next === BACKLOG_SUPERSEDED) return
      setBacklogRows(next)
    })
    return () => { alive = false }
  }, [backlogRequested, filesVersion])

  const handleLookup = useCallback(async () => {
    const id = extractChecklistId(input)
    if (!isValidChecklistId(id)) {
      setState({ status: 'error', message: "That doesn't look like a valid eBird checklist ID.", errorKind: 'error' })
      setTideState({ status: 'idle' })
      return
    }
    lastLookupId.current = id
    // Weather and tide run concurrently from one action; each owns its state so
    // one failing never blocks the other.
    const [weather] = await Promise.all([loadWeather(id), loadTide(id, false)])
    // Auto-copy the weather on the clipboard seam (native on desktop, navigator
    // on web). Tide has its own Copy + the "Copy Weather and Tide Together"
    // button; a failed copy just leaves the buttons.
    if (weather && await copyText(weather)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [input, loadWeather, loadTide])

  const handleTideOverride = useCallback(() => {
    if (lastLookupId.current) void loadTide(lastLookupId.current, true)
  }, [loadTide])

  const handleCopy = async () => {
    if (state.status !== 'success') return
    await copyText(state.formatted)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyTide = async () => {
    if (tideState.status !== 'ok') return
    await copyText(tideState.formatted)
    setTideCopied(true)
    setTimeout(() => setTideCopied(false), 2000)
  }

  const handleCopyBoth = async () => {
    if (state.status !== 'success' || tideState.status !== 'ok') return
    await copyText(buildCombined(state.formatted, tideState.body))
    setBothCopied(true)
    setTimeout(() => setBothCopied(false), 2000)
  }

  // Every outcome now PERSISTS until the user acts (WCAG 2.2.1 Timing Adjustable):
  // no content-set time limit erases the answer. The 'idle' Check-For-Updates
  // button is re-rendered alongside each persistent outcome (see the footer), so
  // re-checking stays one click away and keyboard focus is never dropped to body.
  const handleUpdateCheck = useCallback(async () => {
    if (updateStatus.kind === 'checking' || updateStatus.kind === 'downloading') return
    setUpdateStatus({ kind: 'checking' })
    try {
      if (isTauri()) {
        const { checkForUpdate } = await import('./lib/tauri/updateManager')
        const result = await checkForUpdate()
        if (result.status === 'up-to-date') {
          setUpdateStatus({ kind: 'up-to-date', current: result.current })
        } else if (result.status === 'available') {
          setUpdateStatus({ kind: 'available', latest: result.latest })
        } else if (result.status === 'offline') {
          setUpdateStatus({ kind: 'offline' })
        } else {
          setUpdateStatus({ kind: 'error' })
        }
      } else {
        // The backend distinguishes 503 (offline/connection-level) from 502
        // (reachable but errored) from 200 (FR-39). A 404/no-release is a 502 on
        // the backend now, so it never reports "up to date".
        const data = await transport.get<{ current: string; latest: string; up_to_date: boolean }>('/version/check')
        if (data.up_to_date) {
          setUpdateStatus({ kind: 'up-to-date', current: data.current })
        } else {
          setUpdateStatus({ kind: 'available', latest: data.latest })
        }
      }
    } catch (err) {
      // 503 (the backend's connection-level marker) OR a bare connection-level
      // rejection → offline; a 502/other HTTP error → the generic error (FR-39).
      const status = err instanceof TransportError ? err.status : (err as { status?: unknown }).status
      const offline = status === 503 || isOfflineError(err)
      setUpdateStatus({ kind: offline ? 'offline' : 'error' })
    }
  }, [updateStatus.kind])

  const handleInstallUpdate = useCallback(async () => {
    setUpdateStatus({ kind: 'downloading', progress: null })
    try {
      const { downloadAndInstall } = await import('./lib/tauri/updateManager')
      // Throttle live-region churn: only commit a new state when the rounded
      // percent actually changes (and at every step it does, AT announces a
      // single integer rather than chattering dozens of stale sub-percent
      // figures across a multi-megabyte download — finding F025).
      let lastPct = -1
      await downloadAndInstall(({ downloaded, total }) => {
        const progress = total ? downloaded / total : null
        const pct = progress === null ? -1 : Math.round(progress * 100)
        if (pct === lastPct) return
        lastPct = pct
        setUpdateStatus({ kind: 'downloading', progress })
      })
      // downloadAndInstall awaits relaunch() before resolving, so this typically
      // runs as the process is already exiting; it is a best-effort terminal
      // state, not a guaranteed paint.
      setUpdateStatus({ kind: 'ready-to-restart' })
    } catch {
      setUpdateStatus({ kind: 'error' })
    }
  }, [])

  const isLoading = state.status === 'loading'
  const hasError = state.status === 'error'
  const hasResult = state.status === 'success'

  // Navigable destinations in saved order, hidden tabs removed, Settings last.
  // ONE list, rendered by the nav at whichever of its three densities is showing
  // (sidebar, icon rail, or the phone bar's four favourites plus a More sheet).
  // Every icon comes from the single authoritative table in lib/tabIcons.tsx --
  // Settings' included, which used to be inlined here -- so a glyph change
  // reaches every density from one place.
  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = visibleTabs(tabLayout).map(tab => ({
      id: tab,
      label: TAB_LABELS[tab],
      icon: TAB_ICONS[tab],
    }))
    items.push({ id: 'settings', label: 'Settings', icon: TAB_ICONS['settings'] })
    return items
  }, [tabLayout])

  // While the Map Explorer is fullscreen, the app chrome (header, tab nav, footer)
  // stays in the DOM and the tab order BEHIND the fixed overlay — a keyboard user
  // tabbing out of the map would land on fully obscured controls (F023/F065,
  // WCAG 2.4.11). `inert` removes that chrome from focus + AT while the overlay is
  // up. The non-map tabpanels are already display:none (non-focusable), and the
  // map panel itself is the overlay, so those are left alone. (React 19 supports
  // the boolean `inert` prop; supported in both desktop webviews.)
  const chromeInert = mapFullscreen && activeTab === 'map-explorer'

  // What the ACTIVE tab's own in-flow sidebar will take out of the content
  // column, which the nav's threshold subtracts before deciding whether a
  // sidebar still leaves a usable content column. Only the Map Explorer has one
  // (clamp(240px, 28vw, 300px), in flow above the phone tier). Fullscreen takes
  // it out of flow entirely, so it reserves nothing then.
  //
  // The result is that the Map Explorer case is settled by the ARITHMETIC rather
  // than by a rule saying the map always gets the rail: a 2560px monitor keeps
  // both sidebars, a 1024px window does not.
  const navReserve: ContentReserve =
    activeTab === 'map-explorer' && !mapFullscreen ? 'map-sidebar' : 'none'

  return (
    <TabLoadingAnnouncerContext.Provider value={setTabLoadingLabel}>
    <div
      // Carries the date-format version so a pref change is reflected in App's
      // render (and thus re-renders the un-memoized tab tree); formatDate() reads
      // the active pref from its module-var at render time.
      data-date-fmt-version={dateFormatVersion}
      // `.sr-app-root` carries the root's min-height (100dvh, as it was inline),
      // lifted to a class so each app class can subtract the top inset its body
      // pads above the root (globals.css; map-scroll-on-phones D-34).
      className="sr-app-root"
      style={{
        background: 'var(--sr-bg)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-sans)',
        color: 'var(--sr-text)',
      }}
    >
      <Link href="#sr-main" className="sr-skip-link">Skip to main content</Link>

      {/* THE SHELL. At sidebar/rail density this is a ROW: the nav column on the
          leading edge, the content column beside it. At phone density it is a
          single column and the nav is a fixed bar below it instead.

          The nav column is a REAL BOX carrying its own `inert`, replacing the
          `display: contents` wrapper the tab strip used to need. That wrapper had
          no box of its own, so a ResizeObserver on it reported 0x0 and never
          fired — which is why chromeBoxes() in lib/mapPanelChrome.ts descends one
          level through such a child. The descent stays, and its reason is now a
          general one rather than a description of this line. */}
      <div className={isPhone ? 'sr-shell sr-shell--phone' : 'sr-shell'} ref={setShellEl}>
        {!isPhone && (
          <TabNav
            items={navItems}
            activeTab={activeTab}
            onSelect={setActiveTab}
            isPhone={false}
            shell={shellEl}
            reserve={navReserve}
            inert={chromeInert}
            onOpenPalette={openPalette}
          />
        )}

        <div className="sr-content">
          {/* The brand header exists at PHONE density only. On wide windows the
              wordmark, the raven and the tagline live in the nav column instead,
              so <main> starts at the top of the window — roughly 150px of
              vertical space returned to every tab, which is the composition win
              this rework is for. On iOS the phone header keeps its compact
              single-line form (.sr-header-compact, globals.css). */}
          {isPhone && (
            <header inert={chromeInert} className={compactChrome() ? 'sr-header sr-header-compact' : 'sr-header'} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 24px 0', flexShrink: 0 }}>
              <div className="sr-header-brand" style={{ gap: compactChrome() ? 7 : 10, marginBottom: compactChrome() ? 0 : 6 }}>
                <RavenGlyph size={compactChrome() ? 20 : 30} style={{ color: 'var(--sr-accent)' }} />
                <h1 className="sr-header-title" style={{ fontSize: compactChrome() ? '1.125rem' : '1.625rem', fontWeight: 700, letterSpacing: '-0.6px', margin: 0 }}>
                  <span>Snow</span><span style={{ color: 'var(--sr-accent)' }}>Raven</span>
                </h1>
              </div>
              {!compactChrome() && (
                <p style={{ fontSize: '0.875rem', color: 'var(--sr-text-muted)', marginBottom: 28 }}>
                  Self-hosted birding tools and data explorer
                </p>
              )}
              {/* The Alerts inbox bell (ios-alerts design-spec 7.2), inside the
                  header so it inherits `chromeInert` under the fullscreen map.
                  iPhone and iPad only, and absent markup while alerts are off
                  and the inbox is empty. */}
              <AlertsInboxBell />
            </header>
          )}

      <main id="sr-main" ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
      {/* Persistent (always-mounted) polite region for the lazy-tab loading state,
          living OUTSIDE every Suspense boundary so it pre-exists its text change —
          the TabLoading fallbacks push their label here via context (F068). The
          visible spinner inside each fallback is no longer a role=status node. */}
      <span className="sr-only" role="status" aria-live="polite">{tabLoadingLabel ?? ''}</span>
      <div
        role="tabpanel"
        id="panel-weather"
        aria-labelledby="tab-weather"
        aria-label="Weather"
        className="sr-panel"
        style={{
          display: activeTab === 'weather' ? 'flex' : 'none',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '40px 24px 24px',
        }}
      >
        {/* Persistent polite region for clipboard confirmations only. The panel
            itself is no longer a live region (F022) — that re-announced the whole
            weather/tide content on every interaction; the scoped role=alert /
            role=status children below carry their own state changes. */}
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? 'Weather copied to clipboard.'
            : tideCopied ? 'Tide copied to clipboard.'
            : bothCopied ? 'Weather and tide copied to clipboard.'
            : ''}
        </span>
        {/* Persistent (always-mounted) polite region for the tide lifecycle, so
            its state changes are reliably announced — a status node that mounts
            already carrying its text is announced inconsistently (F068). The
            visible tide chips below are plain (no role=status) to avoid a double
            read-out. */}
        <span className="sr-only" role="status" aria-live="polite">
          {tideState.status === 'loading' ? 'Loading tide…'
            : tideState.status === 'unavailable' || tideState.status === 'error' ? 'Tide data unavailable right now.'
            : ''}
        </span>
        {keyStatus && (keyStatus.ebird === null || keyStatus.openweather === null) && (
          <div style={{ width: '100%', maxWidth: 540, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {keyStatus.ebird === null && (
              <div className="sr-action-row sr-action-row-stack" style={{
                padding: '10px 14px', background: 'var(--sr-warning-bg)',
                border: '1px solid var(--sr-warning-subtle)', borderRadius: 8,
                fontSize: '0.8125rem', color: 'var(--sr-warning)',
              }}>
                <span className="sr-min0">eBird API key not configured. Weather lookups require an eBird API key.</span>
                <Button
                  onClick={() => setActiveTab('settings')}
                  style={{
                    background: 'none', border: 'none', minHeight: 24, padding: '0 6px', margin: '0 -6px',
                    fontSize: '0.75rem', fontWeight: 600,
                    color: 'var(--sr-warning)', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', flexShrink: 0,
                  }}
                >
                  Go to Settings →
                </Button>
              </div>
            )}
            {keyStatus.openweather === null && (
              <div className="sr-action-row sr-action-row-stack" style={{
                padding: '10px 14px', background: 'var(--sr-warning-bg)',
                border: '1px solid var(--sr-warning-subtle)', borderRadius: 8,
                fontSize: '0.8125rem', color: 'var(--sr-warning)',
              }}>
                <span className="sr-min0">OpenWeather API key not configured. Weather lookups won't return conditions. If you don't use weather features, you can disable or move this tab in Settings.</span>
                <Button
                  onClick={() => setActiveTab('settings')}
                  style={{
                    background: 'none', border: 'none', minHeight: 24, padding: '0 6px', margin: '0 -6px',
                    fontSize: '0.75rem', fontWeight: 600,
                    color: 'var(--sr-warning)', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', flexShrink: 0,
                  }}
                >
                  Go to Settings →
                </Button>
              </div>
            )}
          </div>
        )}
        <div className={`sr-card sr-weather-card${planOnScreen ? ' sr-weather-card--plan' : ''}`} style={{
          width: '100%',
          background: 'var(--sr-surface)',
          border: '1px solid var(--sr-border)',
          borderRadius: 12,
          padding: 32,
          boxSizing: 'border-box' as const,
          boxShadow: 'var(--sr-card-shadow)',
        }}>
          {/* Everything before the Current / Predict panel keeps its 476px
              measure, centered, while the card is widened for a plan
              (.sr-weather-narrow is inert at 540px). */}
          <div className="sr-weather-narrow">
          {/* :is(button, select, input) does not match <label>, so this one is
              unfloored despite being the most label-like thing on the surface.
              Sentence case, so no --sr-label-ratio: it tracks the 0.875rem input
              beneath it one for one. Today at 200% it renders 28px over a
              clamped 24px control, LARGER than its own control; the pair ends up
              at 28/28 once both halves of this build land. */}
          <label
            htmlFor="checklist-input"
            className="sr-ctl-label"
            style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: 8, ['--sr-ctl-rem' as string]: '0.875rem' } as React.CSSProperties}
          >
            eBird checklist ID or URL
          </label>

          <div className="sr-field-row">
            <input
              id="checklist-input"
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLookup()}
              placeholder="S12345678 or https://ebird.org/checklist/S12345678"
              aria-describedby={hasError ? 'checklist-error' : undefined}
              autoComplete="off"
              spellCheck={false}
              className="sr-input-16"
              style={{
                flex: 1,
                height: 44,
                padding: '0 14px',
                border: `1.5px solid ${hasError ? 'var(--sr-error)' : 'var(--sr-border)'}`,
                borderRadius: 8,
                fontSize: '0.875rem',
                // This control's OWN register, read by the phone-tier
                // .sr-input-16 floor so it is raised to the iOS threshold and
                // never cut down to 0.75rem (28px, not 24px, at 200%).
                ['--sr-ctl-rem' as string]: '0.875rem',
                fontFamily: 'inherit',
                color: 'inherit',
                background: 'var(--sr-surface)',
                minWidth: 0,
              }}
            />
            <Button
              onClick={handleLookup}
              disabled={isLoading}
              style={{
                height: 44,
                padding: '0 18px',
                background: 'var(--sr-accent)',
                color: 'var(--sr-on-accent)',
                border: 'none',
                borderRadius: 8,
                fontSize: '0.875rem',
                fontWeight: 500,
                fontFamily: 'inherit',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                opacity: isLoading ? 0.65 : 1,
              }}
            >
              {isLoading
                ? <Loader2 size={15} className="spin" />
                : <Search size={15} strokeWidth={2.5} />}
              {isLoading ? 'Looking up…' : 'Get weather'}
            </Button>
          </div>

          <p style={{ marginTop: 8, marginBottom: 0, fontSize: '0.75rem', color: 'var(--sr-text-muted)' }}>
            Weather information is automatically copied to the clipboard on a successful lookup. Tidal information will also be shown below if available.
          </p>

          {hasError && state.status === 'error' && (
            <div id="checklist-error" style={{ marginTop: 10 }}>
              <OfflineMessage kind={state.errorKind} message={state.message} />
            </div>
          )}

          {hasResult && (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--sr-border)', margin: '24px 0' }} />
              {/* Replay staleness cue (FR-31): this weather was loaded earlier and
                  re-shown offline, not a fresh reading. */}
              {state.status === 'success' && state.replayedAt !== null && (
                <StalenessCue replayedAt={state.replayedAt} />
              )}
              {/* Edit link on its own line above the checklist info so neither
                  truncates the other. */}
              {state.status === 'success' && (
                <EditCommentLink checklistId={state.checklistId} />
              )}
              <div style={{ marginBottom: 14 }}>
                <span className="sr-wrap-anywhere" style={{
                  fontSize: '0.75rem',
                  color: 'var(--sr-text-muted)',
                  fontFamily: 'ui-monospace, "Cascadia Code", "Fira Code", Consolas, monospace',
                  letterSpacing: '0.01em',
                }}>
                  {state.status === 'success' && `${state.checklistId} / ${state.locName} / ${formatObsDate(state.obsDt)}`}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{
                  fontSize: '0.6875rem',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase' as const,
                  color: 'var(--sr-text-muted)',
                }}>
                  Weather output
                </span>
                <Button
                  onClick={handleCopy}
                  aria-label="Copy weather output to clipboard"
                  className="sr-touch-target"
                  style={{
                    height: 30,
                    padding: '0 12px',
                    background: copied ? 'var(--sr-accent)' : 'var(--sr-accent-bg)',
                    color: copied ? 'var(--sr-on-accent)' : 'var(--sr-accent)',
                    border: `1.5px solid ${copied ? 'var(--sr-accent)' : 'var(--sr-accent-border)'}`,
                    borderRadius: 6,
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  {copied
                    ? <Check size={12} strokeWidth={2.5} />
                    : <ClipboardCopy size={12} strokeWidth={2.5} />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
              <pre
                id="output-pre"
                style={{
                  background: 'var(--sr-surface-subtle)',
                  border: '1px solid var(--sr-border)',
                  borderRadius: 8,
                  padding: '18px 20px',
                  fontFamily: 'ui-monospace, "Cascadia Code", "Fira Code", Consolas, monospace',
                  fontSize: '0.84375rem',
                  lineHeight: 1.75,
                  color: 'inherit',
                  whiteSpace: 'pre',
                  overflowX: 'auto',
                  margin: 0,
                }}
              >
                {state.formatted}
              </pre>
            </>
          )}

          {/* Tide box — independent of weather; fires from the same lookup. */}
          {tideState.status !== 'idle' && (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--sr-border)', margin: '24px 0' }} />
              {tideState.status === 'loading' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>
                  <Loader2 size={14} className="spin" aria-hidden="true" /> Loading tide…
                </div>
              )}
              {tideState.status === 'unavailable' && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--sr-text-muted)' }}>Tide data unavailable right now.</div>
              )}
              {tideState.status === 'error' && (
                <OfflineMessage
                  kind={tideState.errorKind}
                  message={
                    tideState.errorKind === 'offline' ? OFFLINE_MESSAGE
                      : tideState.errorKind === 'no-key' ? NO_KEY_MESSAGE
                      : 'Tide data unavailable right now.'
                  }
                />
              )}
              {(tideState.status === 'too-far' || tideState.status === 'outside-us') && (
                <div className="sr-action-row sr-action-row-stack" style={{ background: 'var(--sr-warning-bg)', border: '1px solid var(--sr-warning-subtle)', color: 'var(--sr-warning)', borderRadius: 8, padding: '13px 15px', fontSize: '0.8125rem', lineHeight: 1.5 }}>
                  <span className="sr-min0" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <AlertCircle size={15} strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                    {tideTooFarNotice(tideState.station, tideState.distanceMi, tideState.status)}
                  </span>
                  <Button
                    onClick={handleTideOverride}
                    aria-label="Show the nearest tide station anyway"
                    className="sr-touch-target"
                    style={{ flexShrink: 0, height: 30, padding: '0 12px', background: 'var(--sr-accent-bg)', color: 'var(--sr-accent)', border: '1.5px solid var(--sr-accent-border)', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    {tideOverrideLabel(tideState.status)}
                  </Button>
                </div>
              )}
              {tideState.status === 'ok' && (
                <>
                  {tideState.replayedAt !== null && (
                    <StalenessCue replayedAt={tideState.replayedAt} />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' as const, color: 'var(--sr-text-muted)' }}>
                      Tide output
                    </span>
                    <Button
                      onClick={handleCopyTide}
                      aria-label="Copy tide output to clipboard"
                      className="sr-touch-target"
                      style={{ height: 30, padding: '0 12px', background: tideCopied ? 'var(--sr-accent)' : 'var(--sr-accent-bg)', color: tideCopied ? 'var(--sr-on-accent)' : 'var(--sr-accent)', border: `1.5px solid ${tideCopied ? 'var(--sr-accent)' : 'var(--sr-accent-border)'}`, borderRadius: 6, fontSize: '0.75rem', fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      {tideCopied ? <Check size={12} strokeWidth={2.5} /> : <ClipboardCopy size={12} strokeWidth={2.5} />}
                      {tideCopied ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>
                  <pre style={{ background: 'var(--sr-surface-subtle)', border: '1px solid var(--sr-border)', borderRadius: 8, padding: '18px 20px', fontFamily: 'ui-monospace, "Cascadia Code", "Fira Code", Consolas, monospace', fontSize: '0.84375rem', lineHeight: 1.75, color: 'inherit', whiteSpace: 'pre', overflowX: 'auto', margin: 0 }}>
                    {tideState.formatted}
                  </pre>
                </>
              )}

              {state.status === 'success' && tideState.status === 'ok' && (
                <Button
                  onClick={handleCopyBoth}
                  aria-label="Copy weather and tide together to clipboard"
                  style={{ marginTop: 18, width: '100%', height: 38, background: bothCopied ? 'var(--sr-accent)' : 'var(--sr-accent-bg)', color: bothCopied ? 'var(--sr-on-accent)' : 'var(--sr-accent)', border: `1.5px solid ${bothCopied ? 'var(--sr-accent)' : 'var(--sr-accent-border)'}`, borderRadius: 8, fontSize: '0.8125rem', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  {bothCopied ? <Check size={14} strokeWidth={2.5} /> : <ClipboardCopy size={14} strokeWidth={2.5} />}
                  {bothCopied ? 'Copied!' : 'Copy Weather and Tide Together'}
                </Button>
              )}
            </>
          )}

          </div>

          {/* Current / Predict — live + forecast weather and tide, bypassing the
              checklist. Self-contained; the map (maplibre) lazy-loads only when
              the user opens Predict, so the first-paint Weather tab stays light. */}
          {/* The Plan location picker is a useMapFullscreen host on the phone
              tier (map-scroll-on-phones D-12), so an expanded picker is tied to
              this tab showing, exactly as the other hosts below are (E-09). */}
          <MapTabShowingProvider value={activeTab === 'weather'}>
            <WeatherForecastPanel onPlanVisible={setPlanOnScreen} />
          </MapTabShowingProvider>
        </div>
        {/* Weather Backlog — a third bottom section: list the user's recent
            checklists that still have no weather block, built from the loaded
            backup. The single-checklist lookup, Current, and Predict above are
            untouched (NFR-10). */}
        <div style={{ width: '100%', maxWidth: 540, marginTop: 14 }}>
          <WeatherBacklog
            rows={backlogRequested ? backlogRows : null}
            lookupWeather={lookupBacklogWeather}
            onCopy={copyText}
            onFirstExpand={() => setBacklogRequested(true)}
            onGoToSettings={() => setActiveTab('settings')}
            onGoToImport={() => setActiveTab('settings')}
          />
        </div>
        <p style={{ width: '100%', maxWidth: 540, margin: '14px 0 0', textAlign: 'center', fontSize: '0.75rem', color: 'var(--sr-text-footer)' }}>
          Also for your browser:{' '}
          <SnowRavenMiniLink />
          , a Chrome/Firefox extension with this same weather and tide lookup.
        </p>
      </div>

      {/* List Comparer tab content */}
      <div
        role="tabpanel"
        id="panel-comparer"
        aria-labelledby="tab-comparer"
        aria-label="List Comparer"
        className="sr-panel"
        style={{
          display: activeTab === 'comparer' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('comparer') && (
          <Suspense fallback={<TabLoading label="Loading list comparer…" />}>
            <ListComparer
              onOpenSpecies={navigateToSpeciesDetail}
              keyStatus={keyStatus}
              onGoToSettings={() => setActiveTab('settings')}
            />
          </Suspense>
        )}
      </div>

      {/* Life List tab content */}
      <div
        role="tabpanel"
        id="panel-life-list"
        aria-labelledby="tab-life-list"
        aria-label="Multimedia"
        className="sr-panel"
        style={{
          display: activeTab === 'life-list' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('life-list') && (
          <LifeList
            onGoToSettings={() => setActiveTab('settings')}
            requestedFilter={mediaListFilter}
            onRequestedFilterConsumed={resetMediaListFilter}
            filesVersion={filesVersion}
            onOpenSpecies={navigateToSpeciesDetail}
          />
        )}
      </div>

      {/* Breeding Codes tab content */}
      <div
        role="tabpanel"
        id="panel-breeding-codes"
        aria-labelledby="tab-breeding-codes"
        aria-label="Breeding Codes"
        className="sr-panel"
        style={{
          display: activeTab === 'breeding-codes' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('breeding-codes') && (
          <BreedingCodeList onGoToSettings={() => setActiveTab('settings')} filesVersion={filesVersion} onOpenSpecies={navigateToSpeciesDetail} />
        )}
      </div>

      {/* Named Birds tab content */}
      <div
        role="tabpanel"
        id="panel-named-birds"
        aria-labelledby="tab-named-birds"
        aria-label="Named Birds"
        className="sr-panel"
        style={{
          display: activeTab === 'named-birds' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('named-birds') && (
          <MapTabShowingProvider value={activeTab === 'named-birds'}>
            <NamedBirds
              onGoToSettings={() => setActiveTab('settings')}
              filesVersion={filesVersion}
              onOpenSpecies={navigateToSpeciesDetail}
              embedAllowed={embedAllowed}
            />
          </MapTabShowingProvider>
        )}
      </div>

      {/* Checklists tab content */}
      <div
        role="tabpanel"
        id="panel-checklists"
        aria-labelledby="tab-checklists"
        aria-label="Checklists"
        className="sr-panel"
        style={{
          display: activeTab === 'checklists' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('checklists') && (
          <Suspense fallback={<TabLoading label="Loading checklists…" />}>
            <Checklists onGoToSettings={() => setActiveTab('settings')} filesVersion={filesVersion} onOpenSpecies={navigateToSpeciesDetail} />
          </Suspense>
        )}
      </div>

      {/* Hotspot Reports tab content. The tab reads the files epoch itself
          (useFilesEpoch), so it takes no filesVersion prop. */}
      <div
        role="tabpanel"
        id="panel-hotspot-reports"
        aria-labelledby="tab-hotspot-reports"
        aria-label="Hotspot Reports"
        className="sr-panel"
        style={{
          display: activeTab === 'hotspot-reports' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('hotspot-reports') && (
          // The report's map is a useMapFullscreen host on the phone tier
          // (map-scroll-on-phones D-13), so it is tied to this tab showing.
          <MapTabShowingProvider value={activeTab === 'hotspot-reports'}>
            <Suspense fallback={<TabLoading label="Loading hotspot reports…" />}>
              <HotspotReportsTab
                onGoToSettings={() => setActiveTab('settings')}
                onOpenSpecies={navigateToSpeciesDetail}
                requestedLocationId={requestedLocation}
                onRequestedLocationConsumed={clearRequestedLocation}
              />
            </Suspense>
          </MapTabShowingProvider>
        )}
      </div>

      {/* Family Tree tab content. The tab reads the files epoch itself
          (useFilesEpoch), so it takes no filesVersion prop. */}
      <div
        role="tabpanel"
        id="panel-family-tree"
        aria-labelledby="tab-family-tree"
        aria-label="Family Tree"
        className="sr-panel"
        style={{
          display: activeTab === 'family-tree' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('family-tree') && (
          // The tree is a useMapFullscreen host (family-rollups-and-tree
          // schema 11.9), so its full screen is tied to this tab showing.
          <MapTabShowingProvider value={activeTab === 'family-tree'}>
            <Suspense fallback={<TabLoading label="Loading the family tree…" />}>
              <FamilyTreeTab
                onGoToSettings={() => setActiveTab('settings')}
                onOpenSpecies={navigateToSpeciesDetail}
                showing={activeTab === 'family-tree'}
              />
            </Suspense>
          </MapTabShowingProvider>
        )}
      </div>

      {/* Life Lists tab content. The tab reads the files epoch itself
          (useFilesEpoch), so it takes no filesVersion prop. */}
      <div
        role="tabpanel"
        id="panel-life-lists"
        aria-labelledby="tab-life-lists"
        aria-label="Life Lists"
        className="sr-panel"
        style={{
          display: activeTab === 'life-lists' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('life-lists') && (
          <Suspense fallback={<TabLoading label="Loading life lists…" />}>
            <LifeListsTab onGoToSettings={() => setActiveTab('settings')} onOpenSpecies={navigateToSpeciesDetail} />
          </Suspense>
        )}
      </div>

      {/* Calendar tab content */}
      <div
        role="tabpanel"
        id="panel-calendar"
        aria-labelledby="tab-calendar"
        aria-label="Calendar"
        className="sr-panel"
        style={{
          display: activeTab === 'calendar' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('calendar') && (
          <Suspense fallback={<TabLoading label="Loading calendar…" />}>
            <Calendar onGoToSettings={() => setActiveTab('settings')} filesVersion={filesVersion} onOpenSpecies={navigateToSpeciesDetail} />
          </Suspense>
        )}
      </div>

      {/* Targets tab content */}
      <div
        role="tabpanel"
        id="panel-targets"
        aria-labelledby="tab-targets"
        aria-label="Targets"
        className="sr-panel"
        style={{
          display: activeTab === 'targets' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('targets') && (
          <Suspense fallback={<TabLoading label="Loading targets…" />}>
            <Targets
              onGoToSettings={() => setActiveTab('settings')}
              filesVersion={filesVersion}
              keysVersion={keysVersion}
              onOpenSpecies={navigateToSpeciesDetail}
            />
          </Suspense>
        )}
      </div>

      {/* Species Detail tab content */}
      <div
        role="tabpanel"
        id="panel-species-detail"
        aria-labelledby="tab-species-detail"
        aria-label="Species Detail"
        className="sr-panel"
        style={{
          display: activeTab === 'species-detail' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('species-detail') && (
          <MapTabShowingProvider value={activeTab === 'species-detail'}>
            <Suspense fallback={<TabLoading label="Loading species detail…" />}>
              <SpeciesDetail
                onGoToSettings={() => setActiveTab('settings')}
                onGoToWeather={() => setActiveTab('weather')}
                filesVersion={filesVersion}
                requestedSpecies={requestedSpecies}
                onRequestedSpeciesConsumed={clearRequestedSpecies}
                embedAllowed={embedAllowed}
              />
            </Suspense>
          </MapTabShowingProvider>
        )}
      </div>

      {/* Map Explorer tab content */}
      <div
        role="tabpanel"
        id="panel-map-explorer"
        aria-labelledby="tab-map-explorer"
        aria-label="Map Explorer"
        className={
          mapFullscreen
            ? // Fullscreen positioning lives in globals.css, NOT inline: an
              // inline `inset: 0` (specificity 1,0,0) can't be overridden, so
              // the iOS safe-area inset that keeps the map view-mode pills
              // clear of the status bar / Dynamic Island had nowhere to hang.
              'sr-map-fullscreen-panel'
            : compactChrome()
            ? // iOS: size the panel to the visible viewport under the compact
              // chrome so the map + FAB cluster are above the fold on open
              // (preview-driven fix; rule in globals.css).
              'sr-map-explorer-panel sr-map-panel-ios'
            : 'sr-map-explorer-panel'
        }
        style={{
          display: activeTab === 'map-explorer' ? 'flex' : 'none',
          flexDirection: 'column',
          overflow: 'hidden',
          ...(mapFullscreen ? { background: 'var(--sr-bg)' } : {}),
        }}
      >
        {mountedTabs.has('map-explorer') && (
          <Suspense fallback={<TabLoading label="Loading map…" />}>
            <MapExplorer
              onGoToSettings={() => { setMapFullscreen(false); setActiveTab('settings') }}
              onNavigateToMediaList={() => { setMapFullscreen(false); navigateToMediaList() }}
              keysVersion={keysVersion}
              isFullscreen={mapFullscreen}
              onToggleFullscreen={() => setMapFullscreen(v => !v)}
              onOpenSpecies={(name) => { setMapFullscreen(false); navigateToSpeciesDetail(name) }}
              linkRequest={pendingLink ?? undefined}
              onLinkRequestApplied={clearPendingLink}
            />
          </Suspense>
        )}
      </div>

      {/* Statistics tab content */}
      <div
        role="tabpanel"
        id="panel-birding-stats"
        aria-labelledby="tab-birding-stats"
        aria-label="Statistics"
        className="sr-panel"
        style={{
          display: activeTab === 'birding-stats' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('birding-stats') && (
          <MapTabShowingProvider value={activeTab === 'birding-stats'}>
            <Suspense fallback={<TabLoading label="Loading charts…" />}>
              <BirdingStats
                onGoToSettings={() => setActiveTab('settings')}
                onGoToWeather={() => setActiveTab('weather')}
                onOpenSpecies={navigateToSpeciesDetail}
              />
            </Suspense>
          </MapTabShowingProvider>
        )}
      </div>

      {/* Settings tab content */}
      <div
        role="tabpanel"
        id="panel-settings"
        aria-labelledby="tab-settings"
        aria-label="Settings"
        className="sr-panel"
        style={{
          display: activeTab === 'settings' ? 'flex' : 'none',
          flexDirection: 'column',
          padding: '40px 24px 24px',
        }}
      >
        {mountedTabs.has('settings') && (
          <Settings
            onKeysSaved={notifyKeysChanged}
            onFilesSaved={handleFilesSaved}
            onDateFormatChange={handleDateFormatChange}
            onOpenHelp={() => setHelpOpen(true)}
            onRunSetup={openSetupRerun}
            textScale={textScale}
            onTextScaleChange={handleTextScale}
            tabOrder={tabLayout.order}
            tabHidden={tabLayout.hidden}
            onReorder={handleReorder}
            onToggleVisibility={handleToggleVisibility}
            onRestoreDefaults={handleRestoreDefaults}
            disableEmbeddedMedia={disableEmbeddedMedia}
            embeddedMediaPreferenceSaving={embeddedMediaPreferenceSaving}
            embeddedMediaPreferenceError={embeddedMediaPreferenceError}
            onDisableEmbeddedMediaChange={setDisableEmbeddedMedia}
          />
        )}
      </div>
      </main>

      {/* Footer */}
      {/* Padding lives in .sr-app-footer (globals.css) so the iOS home-indicator
          safe-area inset can extend the bottom padding (NFR-07, mobile-app). */}
      <p ref={footerRef} inert={chromeInert} role="contentinfo" className="sr-app-footer sr-pad-x-trim" style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--sr-text-footer)', flexShrink: 0 }}>
        <OutboundLink
          href="https://github.com/dtgibson/snowraven"
          style={{ color: 'inherit', textDecoration: 'none' }}
          onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
          onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
        >
          SnowRaven
        </OutboundLink>
        {' · Self-hosted Birding Tools · '}
        <Button
          onClick={() => setHelpOpen(true)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            font: 'inherit',
            color: 'var(--sr-text-footer)',
            cursor: 'pointer',
            textDecoration: 'none',
          }}
          onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
          onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
        >
          Help
        </Button>
        {/* Update affordance (check / install / live region / progress) —
            extracted to UpdateFooter, which renders NOTHING on iOS/iPadOS
            (FR-14, mobile-app): updates flow through TestFlight/App Store. */}
        <UpdateFooter
          updateStatus={updateStatus}
          onCheck={handleUpdateCheck}
          onInstall={handleInstallUpdate}
        />
      </p>
        </div>{/* .sr-content */}

        {/* THE FOOTER STAYS IN THE CONTENT COLUMN, BELOW <main>, and moving it
            into the nav column would break lib/mapPanelChrome.ts's `below` term
            — which is the distance from the bottom of <main> to the bottom of
            the footer, and is only meaningful while the two are siblings. */}
      </div>{/* .sr-shell */}

      {/* At phone density the nav is a FIXED bottom bar of the first four
          favourites plus a More sheet, rendered AFTER the shell so its place in
          the reading and tab order matches where it sits on screen (WCAG 2.4.3).

          NOT RENDERED AT ALL while the fullscreen map is up, where the other
          chrome is merely `inert`. The difference is that this one is `position:
          fixed` at the same z-index as `.sr-map-fullscreen-panel` and comes after
          it in the DOM, so an inert bar would still PAINT over the fullscreen
          map. Removing it also matches the shipped behaviour the fullscreen mode
          already had, where the phone nav is hidden rather than covered. */}
      {isPhone && !chromeInert && (
        <TabNav
          items={navItems}
          activeTab={activeTab}
          onSelect={setActiveTab}
          isPhone
          shell={shellEl}
          reserve={navReserve}
          navBarRef={setNavBarEl}
          onOpenPalette={openPalette}
        />
      )}

      {/* THE COMMAND PALETTE, a sibling of .sr-shell at the App root -- the same
          position as the setup flow and HelpDocs. `chromeInert` is applied to
          exactly three boxes (the non-phone <TabNav> root, the phone <header>
          and the footer <p>), so the palette sits outside all three BY
          CONSTRUCTION and stays fully operable over a fullscreen Map Explorer
          (FR-14) with no inert handling anywhere. */}
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            items={navItems}
            onSelectTab={selectTabFromPalette}
            onOpenSpecies={openSpeciesFromPalette}
            onOpenLocation={openLocationFromPalette}
            onClose={closePalette}
            onOpenInbox={openInboxFromPalette}
          />
        </Suspense>
      )}

      {setupMode !== null && (
        <SetupFlowHost
          mode={setupMode}
          onClose={closeSetup}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      {helpOpen && (
        <Suspense fallback={null}>
          <HelpDocs onClose={() => setHelpOpen(false)} />
        </Suspense>
      )}

      {/* THE ALERTS INBOX, a sibling of .sr-shell at the App root like Help and
          the palette, so it opens over any tab and outside every `chromeInert`
          box. Its root is z-index 1270 (above the fullscreen map, the phone bar
          and the More sheet, below the palette); its Clear confirmation renders
          inside it, above the panel. */}
      {inboxHost.open && (
        <Suspense fallback={null}>
          <AlertsInboxSheet
            viewedAt={inboxHost.open.viewedAt}
            opener={inboxHost.openerEl}
            onClosed={inboxHost.closeInbox}
            onMarkRead={inboxHost.markRead}
          />
        </Suspense>
      )}
    </div>
    </TabLoadingAnnouncerContext.Provider>
  )
}

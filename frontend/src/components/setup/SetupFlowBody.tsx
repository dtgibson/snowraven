// The setup flow's body (first-run-setup-flow schema.md section 3). LAZY: the
// host loads it only when the flow shows. It holds the step list for the run
// (computed once), the step showing, the detour's three members, the run's
// location answer and the two run sets, all in memory and gone with the run.
// It renders the head row, the heading, the step list and the Next line; each
// step's own component arrives through its descriptor's load().
//
// The run token: `live` is true while the body is mounted. Skip, finish and
// any close unmount it, so a result that lands later sets nothing and
// announces nothing (schema.md section 8). The shared import and key save run
// to their end either way and fire their own change signals.

import {
  lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ComponentType, type LazyExoticComponent,
} from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Button } from '../ui/Button'
import { NeedMark } from './NeedMark'
import { SetupLoadBoundary } from './SetupLoadBoundary'
import { isTauri, isMobileApp } from '../../lib/platform'
import { setupPlatformKind, showICloudSync } from '../../lib/platformGates'
import { alertsSupported } from '../../lib/alerts/alertsState'
import { hereWord, SERVER_HERE } from '../../lib/icloud/icloudCopy'
import { saveApiKey, type ApiKeySaveResult } from '../../lib/apiKeySave'
import type { DataFileSlot, NativePickResult } from '../../lib/dataFileImport'
import { describeLocationError, refusedLocationError, type LocationPermissionOutcome } from '../../lib/location'
import type { KeySlot } from '../../lib/storage'
import { useSetupStatus } from '../../lib/setup/useSetupStatus'
import {
  isEssential, SETUP_STEPS, stepMarkItem, stepsFor,
  type FileImportView, type SetupMode, type SetupStepId, type SetupStepProps,
} from '../../lib/setup/setupSteps'
import { itemReading, type SetupStatus } from '../../lib/setup/setupSummary'
import { detourLabels, navigate, NO_DETOUR, type DetourState, type NavAction } from '../../lib/setup/setupDetour'
import {
  BACK, CONTINUE, FILE_SAVED_LEAD, importingAnnounce, LOCATION_OFF_LEAD, locationWaitingLead,
  locationAllowedLead, NEEDED_LOWER, nextBackToText, nextLineText, nextPassOverText, positionText,
  RAIL_FOOT, RAIL_IN_PLACE, RAIL_OPENED_EARLIER, RAIL_RETURN_HERE, railTitle, STEP_NAMES, stepHeading, systemName,
} from '../../lib/setup/setupFlowCopy'
import { KEY_SAVED_ANNOUNCE } from '../../lib/setup/apiKeysStepCopy'
import { LOAD_FAILED_TEXT } from '../../lib/setup/setupShellCopy'

export interface SetupFlowBodyProps {
  mode: SetupMode
  onFinish: () => void
  onClosingMounted: (mounted: boolean) => void
}

// One lazy component per step id, made once at module scope, so a step's
// identity is stable across renders and across runs in one session. lazy()
// starts no load until the component first renders.
const STEP_COMPONENTS = Object.fromEntries(
  SETUP_STEPS.map(s => [s.id, lazy(s.load)]),
) as Record<SetupStepId, LazyExoticComponent<ComponentType<SetupStepProps>>>

type Announcement = { text: string; seq: number } | null

export default function SetupFlowBody({ mode, onFinish, onClosingMounted }: SetupFlowBodyProps) {
  // Computed once when the flow opens and held for the run (schema.md section 3).
  const [steps] = useState(stepsFor)
  const [icloudShown] = useState(showICloudSync)
  const [alertsShown] = useState(alertsSupported)
  const [kind] = useState(setupPlatformKind)
  const [mobile] = useState(isMobileApp)
  const locationShown = useMemo(() => steps.some(s => s.id === 'location'), [steps])

  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState<0 | 1 | -1>(0)
  const [nav, setNav] = useState<DetourState>(NO_DETOUR)
  const [locationRun, setLocationRun] = useState<LocationPermissionOutcome | null>(null)
  const [locationPending, setLocationPending] = useState(false)
  // Bumped by every move and every location answer: the permission is read on
  // arrival at the location and closing steps and after an answer (below).
  const [visit, setVisit] = useState(0)
  const [answers, setAnswers] = useState(0)
  const [imports, setImports] = useState<Partial<Record<DataFileSlot, FileImportView>>>({})
  const [filesInRun, setFilesInRun] = useState<ReadonlySet<DataFileSlot>>(() => new Set())
  const [keysInRun, setKeysInRun] = useState<ReadonlySet<KeySlot>>(() => new Set())
  const [polite, setPolite] = useState<Announcement>(null)
  const [assertive, setAssertive] = useState<Announcement>(null)

  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => { live.current = false }
  }, [])

  const step = steps[index]
  const locationReadKey = step.id === 'location' || step.id === 'closing' ? `${visit}.${answers}` : null
  const reads = useSetupStatus({ alertsShown, locationShown, locationReadKey })
  const importing = useMemo(() => {
    const out: Partial<Record<DataFileSlot, true>> = {}
    for (const slot of ['ebird', 'ml'] as const) if (imports[slot]?.kind === 'running') out[slot] = true
    return out
  }, [imports])
  const status: SetupStatus = {
    ready: reads.ready,
    files: reads.files,
    keys: reads.keys,
    ics: reads.ics,
    icloudShown,
    alerts: reads.alerts,
    location: reads.location,
    locationRun,
    locationPending,
    importing,
  }

  // Latest values for the callbacks a step calls after an await.
  const statusRef = useRef(status)
  const navRef = useRef(nav)
  const indexRef = useRef(index)
  useLayoutEffect(() => {
    statusRef.current = status
    navRef.current = nav
    indexRef.current = index
  })

  const announce = useCallback((text: string, isAssertive = false) => {
    if (!live.current) return
    const set = isAssertive ? setAssertive : setPolite
    set(a => ({ text, seq: (a?.seq ?? 0) + 1 }))
  }, [])
  // Empties the polite region if it still holds `text`: a waiting line is not
  // left there once its answer is in and spoken assertively, or not spoken at
  // all; a newer polite line stays (decision D-43, test-report finding 10).
  const withdraw = useCallback((text: string) => {
    if (!live.current) return
    setPolite(a => (a?.text === text ? null : a))
  }, [])

  const move = useCallback((action: NavAction) => {
    if (!live.current) return
    const r = navigate(action, navRef.current, statusRef.current, steps, indexRef.current)
    navRef.current = r.nav
    indexRef.current = r.index
    setNav(r.nav)
    setIndex(r.index)
    setDir(action === 'back' ? -1 : 1)
    setVisit(v => v + 1)
  }, [steps])
  const goForward = useCallback(() => move('forward'), [move])
  const goBack = useCallback(() => move('back'), [move])
  const goToICloud = useCallback(() => move('detour'), [move])

  // A yes on the detoured iCloud Sync step that turns sync on is that step's
  // answer (schema.md section 3); a yes that does not turn it on records nothing.
  // Adjusted during render, not in an effect, so no commit ever holds the
  // unanswered state while sync reads on; and sticky once set.
  if (step.id === 'icloud' && nav.detourFrom !== null && reads.ics.syncEnabled && !nav.icloudAnsweredOnDetour) {
    setNav({ ...nav, icloudAnsweredOnDetour: true })
  }

  // Focus moves to the heading on open and on every step change (NFR-03).
  const headingRef = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    headingRef.current?.focus()
  }, [index])

  const importFile = useCallback((slot: DataFileSlot, start: () => Promise<NativePickResult>, filename: string | null) => {
    setImports(m => ({ ...m, [slot]: { kind: 'running', filename } }))
    setFilesInRun(s => new Set(s).add(slot))
    const progress = importingAnnounce(mobile, filename)
    announce(progress)
    const drop = () => { setFilesInRun(s => { const n = new Set(s); n.delete(slot); return n }); withdraw(progress) }
    void start().then(result => {
      if (!live.current) return
      if (result.kind === 'saved') {
        setImports(m => ({ ...m, [slot]: { kind: 'saved' } }))
        announce(FILE_SAVED_LEAD[slot])
        return
      }
      drop()
      if (result.kind === 'cancelled') {
        setImports(m => { const n = { ...m }; delete n[slot]; return n })
        return
      }
      setImports(m => ({ ...m, [slot]: { kind: 'refused', line: result.line } }))
      announce(result.line, true)
    }, () => {
      // The shared import resolves for every failure it knows; a rejection
      // would be a defect there. Show the slot as not running.
      if (!live.current) return
      drop()
      setImports(m => { const n = { ...m }; delete n[slot]; return n })
    })
  }, [announce, withdraw, mobile])

  const saveKey = useCallback(async (slot: KeySlot, raw: string): Promise<ApiKeySaveResult> => {
    const result = await saveApiKey(slot, raw)
    if (result.kind === 'saved') {
      if (live.current) {
        setKeysInRun(s => new Set(s).add(slot))
        announce(KEY_SAVED_ANNOUNCE[slot])
      }
    } else if (result.kind === 'not-saved') {
      announce(result.line, true)
    }
    return result
  }, [announce])

  const ipad = reads.ics.platform === 'ipad'
  const locationAsked = useCallback(() => {
    setLocationPending(true)
    const waiting = locationWaitingLead(systemName(kind, ipad))
    announce(waiting)
    let settled = false
    return (outcome: LocationPermissionOutcome) => {
      if (settled || !live.current) return
      settled = true
      setLocationPending(false)
      setLocationRun(outcome)
      setAnswers(a => a + 1)
      if (outcome === 'granted') {
        announce(locationAllowedLead(kind, false))
        return
      }
      withdraw(waiting)
      if (outcome === 'refused') announce(`${LOCATION_OFF_LEAD} ${describeLocationError(refusedLocationError())}`, true)
      else announce(describeLocationError(outcome.failed), true)
    }
  }, [announce, withdraw, kind, ipad])

  const labels = detourLabels(nav, status, steps, index)
  const here = isTauri() ? hereWord(reads.ics.platform) : SERVER_HERE

  const nextLine = labels.nextIndex === null ? null : (
    <p className={'sr-setup-next' + (labels.returnTo !== null ? ' is-detour' : '')}>
      {nextLineText(
        labels.returnTo !== null
          ? nextBackToText(labels.returnTo + 1, STEP_NAMES[steps[labels.returnTo].id])
          : labels.nextPassesOver
            ? nextPassOverText(STEP_NAMES[steps[labels.nextIndex].id])
            : STEP_NAMES[steps[labels.nextIndex].id],
      )}
    </p>
  )

  const mark = stepMarkItem(step)
  const StepComponent = STEP_COMPONENTS[step.id]
  const props: SetupStepProps = {
    mode, status, here, kind, ipad, mobile, imports, filesInRun, keysInRun,
    steps, index, labels, nextLine,
    goForward, goBack, goToICloud, announce,
    onClosingMounted, finish: onFinish,
    importFile, saveKey, locationAsked,
  }

  return (
    <>
      <div className="sr-setup-layout">
        <aside className="sr-setup-rail">
          <p className="sr-setup-rail-title" id="sr-setup-rail-t">{railTitle(here)}</p>
          <ol aria-labelledby="sr-setup-rail-t">
            {steps.map((s, i) => {
              const item = stepMarkItem(s)
              const inPlace = item !== null && status.ready && itemReading(item, status).state === 'in-place'
              return (
                <li key={s.id} aria-current={i === index ? 'step' : undefined}>
                  <span className="n" aria-hidden="true">{i + 1}</span>
                  <span>{STEP_NAMES[s.id]}</span>
                  {item !== null && isEssential(item) && <span className="need">{NEEDED_LOWER}</span>}
                  {inPlace && (
                    <span className="ok">
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      <span className="sr-only">{RAIL_IN_PLACE}</span>
                    </span>
                  )}
                  {labels.returnTo === i && <span className="note">{RAIL_RETURN_HERE}</span>}
                  {s.id === 'icloud' && labels.passOver && i > index && <span className="note">{RAIL_OPENED_EARLIER}</span>}
                </li>
              )
            })}
          </ol>
          <p className="sr-setup-rail-foot">{RAIL_FOOT}</p>
        </aside>
        <div key={index} className={'sr-setup-step' + (dir !== 0 ? ' is-entering' : '')} data-dir={dir}>
          <div className="sr-setup-head">
            {index > 0 && (
              <Button type="button" className="sr-setup-back" onClick={goBack}>
                <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" className="sr-setup-icon" />
                {BACK}
              </Button>
            )}
            <p className="sr-setup-pos" id="sr-setup-pos">
              {positionText(index + 1, steps.length, labels.returnTo !== null ? labels.returnTo + 1 : null)}
            </p>
            {mark !== null && <NeedMark item={mark} id="sr-setup-need" />}
          </div>
          <h1
            ref={headingRef}
            className="sr-setup-h"
            id="sr-setup-h"
            tabIndex={-1}
            aria-describedby={mark !== null ? 'sr-setup-pos sr-setup-need' : 'sr-setup-pos'}
          >
            {stepHeading(step.id, mode)}
          </h1>
          {status.ready && (
            <SetupLoadBoundary fallback={<StepLoadFailed last={labels.nextIndex === null} onForward={goForward} />}>
              <Suspense fallback={null}>
                <StepComponent {...props} />
              </Suspense>
            </SetupLoadBoundary>
          )}
        </div>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {polite && <span key={polite.seq}>{polite.text}</span>}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive">
        {assertive && <span key={assertive.seq}>{assertive.text}</span>}
      </div>
    </>
  )
}

function StepLoadFailed({ last, onForward }: { last: boolean; onForward: () => void }) {
  return (
    <>
      <p className="sr-setup-lede">{LOAD_FAILED_TEXT}</p>
      {!last && (
        <div className="sr-setup-actions">
          <Button type="button" className="sr-setup-btn sr-setup-btn--primary" onClick={onForward}>{CONTINUE}</Button>
        </div>
      )}
    </>
  )
}

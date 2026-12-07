// The setup flow's host (first-run-setup-flow schema.md sections 9 and 10).
// ON THE ENTRY CHUNK: it draws the layer, the band with Documentation and
// Skip setup, the loading and could-not-load states, and owns focus and
// Escape, so the exit exists before anything lazy arrives and stays present if
// the body never does (the maps rule). Everything a step draws is lazy.
//
// It imports only Button, the focus trap, RavenGlyph, one icon, the error
// boundary and the shell copy, so no map, chart or native-plugin code joins
// the entry chunk (NFR-12; entryChunk.test.ts).

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { Button } from '../ui/Button'
import { RavenGlyph } from '../RavenGlyph'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { SetupLoadBoundary } from './SetupLoadBoundary'
import {
  DOCUMENTATION, LOAD_FAILED_HEADING, LOAD_FAILED_TEXT, LOADING_SETUP, SETUP_DIALOG_NAME, SKIP_SETUP, TRY_AGAIN,
} from '../../lib/setup/setupShellCopy'
import type { SetupMode } from '../../lib/setup/setupSteps'

export interface SetupFlowHostProps {
  mode: SetupMode
  /** Closes the flow by any exit: Skip setup, Escape, or the closing step's
   *  finishing control. App writes the marker and moves focus. */
  onClose: () => void
  /** Opens Documentation (the Help overlay) above the flow. */
  onOpenHelp: () => void
}

/** The trap's filter: the hidden file input matches the shared selector and
 *  is never a stop (schema.md section 10). Module scope, so it is stable. */
const notHiddenFileInput = (el: HTMLElement): boolean =>
  !(el instanceof HTMLInputElement && el.type === 'file')

function loadBody() {
  return import('./SetupFlowBody')
}

export function SetupFlowHost({ mode, onClose, onOpenHelp }: SetupFlowHostProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // Each attempt is a fresh lazy component, so Try again calls import() again.
  // A real engine may keep a failed chunk failed for the session; Skip setup
  // is then the way out, and the flow opens again from Settings after a reload.
  const [attempt, setAttempt] = useState(0)
  const [Body, setBody] = useState(() => lazy(loadBody))
  const [closingMounted, setClosingMounted] = useState(false)

  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useFocusTrap(true, rootRef, { containOutsideFocus: true, filter: notHiddenFileInput })

  // One effect arms both, in one synchronous run: the Escape listener, then
  // focus inside the dialog (schema.md section 10). "Focus is inside the
  // dialog" therefore implies "Escape is armed", which the shared harness
  // helper relies on. A body that loaded at once has already focused its
  // heading from a layout effect, which this leaves alone.
  //
  // The launch frame keeps #root inert until App releases it (index.html), and
  // on iPhone and iPad that waits for the widget-link read, so the flow can
  // mount, and its body focus its heading, while focus() inside the subtree
  // does nothing. So while an inert ancestor holds the dialog, its release is
  // watched and the heading is focused again the moment it lifts, unless
  // focus already reached the dialog (verify-setup-flow.mjs, the iPhone leg).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    const root = rootRef.current
    const focusHeading = () => {
      if (root && !root.contains(document.activeElement)) {
        root.querySelector<HTMLElement>('#sr-setup-h')?.focus()
      }
    }
    focusHeading()
    const held = root?.parentElement?.closest<HTMLElement>('[inert]') ?? null
    let watch: MutationObserver | null = null
    if (held) {
      watch = new MutationObserver(() => {
        if (held.hasAttribute('inert')) return
        watch?.disconnect()
        watch = null
        focusHeading()
      })
      watch.observe(held, { attributes: true, attributeFilter: ['inert'] })
    }
    return () => {
      document.removeEventListener('keydown', onKey)
      watch?.disconnect()
    }
  }, [])

  const retry = useCallback(() => {
    setAttempt(n => n + 1)
    setBody(() => lazy(loadBody))
  }, [])

  const onClosingMounted = useCallback((mounted: boolean) => setClosingMounted(mounted), [])

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={SETUP_DIALOG_NAME}
      className="sr-setup-panel"
    >
      <div className="sr-setup-band">
        <div className="sr-setup-brand">
          <RavenGlyph size={22} className="sr-setup-raven" style={{ color: 'var(--sr-accent)' }} />
          <span className="sr-setup-wordmark">Snow<span>Raven</span></span>
        </div>
        <div className="sr-setup-band-actions">
          <Button type="button" className="sr-setup-doc" onClick={onOpenHelp}>
            <BookOpen size={15} strokeWidth={2} aria-hidden="true" />
            {DOCUMENTATION}
          </Button>
          {!closingMounted && (
            <Button type="button" className="sr-btn-quiet sr-setup-skip" onClick={() => onCloseRef.current()}>
              {SKIP_SETUP}
            </Button>
          )}
        </div>
      </div>
      <div className="sr-setup-scroller">
        <SetupLoadBoundary key={attempt} fallback={<LoadFailed onRetry={retry} />}>
          <Suspense fallback={<Loading />}>
            <Body mode={mode} onFinish={() => onCloseRef.current()} onClosingMounted={onClosingMounted} />
          </Suspense>
        </SetupLoadBoundary>
      </div>
    </div>
  )
}

function Loading() {
  return (
    <div className="sr-setup-hoststate">
      <p className="sr-setup-loading" id="sr-setup-h" tabIndex={-1}>
        <span className="sr-setup-dash" aria-hidden="true" />
        {LOADING_SETUP}
      </p>
    </div>
  )
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    // The failed state replaces the loading line, which held focus.
    const root = headingRef.current?.closest('[role="dialog"]')
    if (root && !root.contains(document.activeElement)) headingRef.current?.focus()
    else if (document.activeElement === document.body) headingRef.current?.focus()
  }, [])
  return (
    <div className="sr-setup-hoststate">
      <h1 ref={headingRef} className="sr-setup-h" id="sr-setup-h" tabIndex={-1}>{LOAD_FAILED_HEADING}</h1>
      <p>{LOAD_FAILED_TEXT}</p>
      <div className="sr-setup-actions">
        <Button type="button" className="sr-setup-btn sr-setup-btn--primary" onClick={onRetry}>{TRY_AGAIN}</Button>
      </div>
    </div>
  )
}

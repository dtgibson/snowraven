// Steps 4 and 5, the two API keys (first-run-setup-flow schema.md section 12;
// design-spec.md). One component for both slots, so the field, the save, the
// saved line, the forward labels, the iCloud line and the detour's action
// cannot differ between the keys except in the words the copy gives each.
//
// The key is never shown (FR-60): the field holds only what is typed in this
// visit, cleared after a save; "saved" is the boolean useSetupStatus holds.
// No Sync API keys control here (FR-80): this file names no enable action.

import { useEffect, useRef, useState } from 'react'
import { CircleCheck } from 'lucide-react'
import type { KeySlot } from '../../../lib/storage'
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { detourActionShown, keyLineShown, keyReading } from '../../../lib/setup/setupSummary'
import {
  fieldLabel, fieldPlaceholder, KEY_CARD_LEAD, keyForward, keyLede, keySavedLine, keyWhy, KEYGEN_TEXT, KEYGEN_URL,
  LIMIT_LEAD, openWeatherLimitSentence, OPENWEATHER_TEXT, OPENWEATHER_URL,
} from '../../../lib/setup/apiKeysStepCopy'
import { cannotCheckKey, wayoutKeyText } from '../../../lib/setup/setupFlowCopy'
import { Actions, HowTo, SetupButton, SetupLink, StatusBox, Wayout } from './parts'

export function ApiKeyStep({ slot, p }: { slot: KeySlot; p: SetupStepProps }) {
  const { status, here, kind, nextLine, labels } = p
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const saving = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const reading = keyReading(slot, status)
  const saved = reading.state === 'in-place'
  // With Sync API keys on, a key on its way from iCloud (or a check that could
  // not reach it) shows the sync words Settings shows in the saved line's
  // place, never nothing (schema.md sections 6.4 and 12, FR-39).
  const syncWords = reading.state === 'arriving' || (reading.state === 'not-known' && reading.words) ? reading.words : null
  const forward = keyForward(saved, typed)
  const item = slot === 'ebird' ? 'ebird-key' : 'openweather-key'
  const fieldId = slot === 'ebird' ? 'sr-setup-key-ebird' : 'sr-setup-key-openweather'

  /** The one save both moving controls make (FR-59, FR-82). Reports whether
   *  the step may move: an empty field moves with nothing written, a failed
   *  save keeps the user here with the line and the typed text. */
  async function saveTypedKey(): Promise<boolean> {
    if (typed.trim() === '') return true
    if (saving.current) return false
    saving.current = true
    try {
      const result = await p.saveKey(slot, typed)
      if (!mounted.current) return false
      if (result.kind === 'not-saved') {
        setError(result.line)
        return false
      }
      setTyped('')
      setError(null)
      return true
    } finally {
      saving.current = false
    }
  }

  const onForward = () => { void saveTypedKey().then(ok => { if (ok) p.goForward() }) }
  const onDetour = () => { void saveTypedKey().then(ok => { if (ok) p.goToICloud() }) }

  const how = slot === 'ebird'
    ? [
        <>Sign in to your eBird account at <strong>ebird.org</strong></>,
        <>Go to <SetupLink href={KEYGEN_URL}>{KEYGEN_TEXT}</SetupLink></>,
        <>Copy the key shown on that page and paste it below</>,
      ]
    : [
        <>Create a free account at <SetupLink href={OPENWEATHER_URL}>{OPENWEATHER_TEXT}</SetupLink></>,
        <>Under API keys, copy the default key</>,
        <>Under Billing plans, subscribe to <strong>One Call by Call</strong></>,
        <>Paste the key below</>,
      ]

  const showLine = keyLineShown(slot, status)
  const showAction = detourActionShown(item, status)

  return (
    <>
      <p className="sr-setup-lede">{keyLede(slot, here)}</p>
      <div className="sr-setup-card sr-setup-block">
        <div className="sr-setup-item">
          <p className="sr-setup-item-lead">{KEY_CARD_LEAD[slot]}</p>
          <p className="sr-setup-item-text">{keyWhy(slot, kind === 'ios')}</p>
        </div>
        {slot === 'openweather' && (
          <div className="sr-setup-item">
            <p className="sr-setup-item-lead">{LIMIT_LEAD}</p>
            <p className="sr-setup-item-text" data-openweather-limit="">{openWeatherLimitSentence()}</p>
          </div>
        )}
        <div className="sr-setup-how-wrap">
          <HowTo lines={how} />
        </div>
        {saved && (
          <div className="sr-setup-item">
            <p className="sr-setup-sync">
              <CircleCheck size={13} strokeWidth={2} aria-hidden="true" className="sr-setup-icon" />
              <span>{keySavedLine(here)}</span>
            </p>
          </div>
        )}
        {!saved && syncWords && (
          <div className="sr-setup-item">
            <p className="sr-setup-sync"><span>{syncWords}</span></p>
          </div>
        )}
        {status.keys === null && (
          <div className="sr-setup-item">
            <p className="sr-setup-sync"><span>{cannotCheckKey(here)}</span></p>
          </div>
        )}
        <div className="sr-setup-field">
          <label htmlFor={fieldId}>{fieldLabel(slot, saved)}</label>
          <input
            id={fieldId}
            className="sr-setup-input"
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={fieldPlaceholder(saved)}
            value={typed}
            onChange={e => { setTyped(e.target.value); if (error) setError(null) }}
          />
        </div>
      </div>

      {error && <StatusBox tone="error">{error}</StatusBox>}

      <Actions>
        <SetupButton primary={forward.primary} arrow={forward.primary} onClick={onForward}>{forward.label}</SetupButton>
      </Actions>
      {nextLine}
      {showLine && <Wayout text={wayoutKeyText(labels.laterInSetup)} onGo={showAction ? onDetour : null} />}
    </>
  )
}

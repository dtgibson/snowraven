// Steps 2 and 3, the eBird backup and the Macaulay Library export
// (first-run-setup-flow design-spec.md; schema.md sections 5 and 7). One
// component for both slots. The import goes through the shared path
// (lib/dataFileImport.ts), chosen by activeImportMechanism() as Settings
// chooses, and the body owns the promise, so an import keeps running when the
// user moves on (FR-53). Forward is never disabled (FR-75). With a file in
// place the step offers the replace and no Clear (FR-54).

import { useRef } from 'react'
import { FileCheck, FileQuestion } from 'lucide-react'
import { Button } from '../../ui/Button'
import { activeImportMechanism } from '../../../lib/importMechanism'
import { csvInputAccept } from '../../../lib/uploadGuard'
import { importPickedFile, importViaNativePicker, type DataFileSlot } from '../../../lib/dataFileImport'
import { fileRowButtonLabel } from '../../../lib/fileRowCopy'
import { formatUploadDate } from '../../../lib/formatDate'
import { fromWithTimeText, STATE_LABELS } from '../../../lib/icloud/icloudCopy'
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { detourActionShown, fileLineShown, fileReading } from '../../../lib/setup/setupSummary'
import {
  cannotCheckFile, CONTINUE, FILE_LEDE, FILE_LINK, FILE_SAVED_LEAD, FILE_SAVED_REST, HOW_TO_GET_IT,
  IMPORT_IT_HERE, importingText, ML_NAME_FINE, NO_FILE_SAVED, NOT_NOW, savedOnDate, savedOnTitle,
  saveWhereLine, SLOT_NAME, SLOT_SUBLINE, wayoutFileText,
} from '../../../lib/setup/setupFlowCopy'
import {
  EBIRD_BACKUP_OBTAIN_LINES, EBIRD_BACKUP_STEPS, ML_EXPORT_OBTAIN_LINES, ML_EXPORT_STEPS,
} from '../../setupCopy'
import { Actions, BlockTitle, HowTo, SetupButton, SetupLink, StatusBox, Wayout } from './parts'

export function FileStep({ slot, p }: { slot: DataFileSlot; p: SetupStepProps }) {
  const { status, here, kind, mobile, imports, nextLine, labels } = p
  const inputRef = useRef<HTMLInputElement>(null)
  const info = status.files?.[slot] ?? null
  const reading = fileReading(slot, status)
  const run = imports[slot]
  const running = run?.kind === 'running'
  // The import has said it saved the file and the status re-read (on the files
  // epoch) has not landed yet: for that round trip the step is already "a file
  // is saved" (design-spec section 3), so it offers Continue alone and never a
  // "No file saved" pill beside the green box. The name and date wait for the
  // re-read, the one place they come from.
  const justSaved = run?.kind === 'saved' && !info
  const item = slot === 'ebird' ? 'ebird-backup' : 'ml-export'

  const obtain = slot === 'ebird'
    ? EBIRD_BACKUP_STEPS.slice(0, EBIRD_BACKUP_OBTAIN_LINES)
    : ML_EXPORT_STEPS.slice(0, ML_EXPORT_OBTAIN_LINES)
  const where = saveWhereLine(kind)
  const howLines = where ? [...obtain, where] : obtain

  const pick = () => {
    if (running) return
    if (activeImportMechanism() === 'dialog') {
      p.importFile(slot, () => importViaNativePicker(slot), null)
      return
    }
    inputRef.current?.click()
  }
  const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    p.importFile(slot, () => importPickedFile(slot, file), file.name)
  }

  const view = status.icloudShown && status.ics.syncEnabled ? status.ics.slots[slot] : null
  const importLabel = fileRowButtonLabel(running, !!info, mobile)
  const showLine = fileLineShown(slot, status)
  const showAction = detourActionShown(item, status)

  return (
    <>
      <p className="sr-setup-lede">{FILE_LEDE[slot]}</p>

      <BlockTitle id="sr-setup-how-t">{HOW_TO_GET_IT}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <div className="sr-setup-how-wrap">
          <HowTo lines={howLines} labelledBy="sr-setup-how-t" />
          <div className="sr-setup-link-row">
            <SetupLink href={FILE_LINK[slot].href}>{FILE_LINK[slot].text}</SetupLink>
          </div>
        </div>
        {slot === 'ml' && <p className="sr-setup-fine">{ML_NAME_FINE}</p>}
      </div>

      <BlockTitle>{info ? savedOnTitle(here) : IMPORT_IT_HERE}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <div className="sr-setup-file">
          <span className={'sr-setup-tile' + (info ? '' : ' sr-setup-tile--off')} aria-hidden="true">
            {info ? <FileCheck size={18} strokeWidth={1.75} /> : <FileQuestion size={18} strokeWidth={1.75} />}
          </span>
          <div className="sr-setup-min0">
            <p className="sr-setup-file-name">{SLOT_NAME[slot]}</p>
            {info ? (
              <>
                <p className="sr-setup-file-line"><b>{info.filename}</b> {savedOnDate(formatUploadDate(info.uploadedAt))}</p>
                {view && view.uploadedAt && (
                  <p className="sr-setup-sync">
                    {STATE_LABELS[view.state]} · {fromWithTimeText(view.fromThisDevice, view.origin, formatUploadDate(view.uploadedAt))}
                  </p>
                )}
              </>
            ) : reading.state === 'not-known' && status.files === null ? (
              <p className="sr-setup-file-line">{cannotCheckFile(here)}</p>
            ) : reading.state === 'arriving' && !reading.importing ? (
              <p className="sr-setup-file-line">{reading.words}</p>
            ) : reading.state === 'not-known' && reading.words ? (
              <p className="sr-setup-file-line">{reading.words}</p>
            ) : (
              <p className="sr-setup-file-line">{SLOT_SUBLINE[slot]}</p>
            )}
          </div>
          {info ? (
            <Button type="button" className="sr-btn-quiet" onClick={pick} disabled={running} aria-busy={running || undefined}>
              {importLabel}
            </Button>
          ) : status.files !== null && reading.state === 'not-in-place' && !running && !justSaved ? (
            <span className="sr-setup-pill">{NO_FILE_SAVED}</span>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={csvInputAccept(kind === 'android')}
          hidden
          tabIndex={-1}
          onChange={onInput}
        />
      </div>

      {running && <StatusBox tone="waiting">{importingText(mobile, run.filename)}</StatusBox>}
      {run?.kind === 'refused' && <StatusBox tone="error">{run.line}</StatusBox>}
      {run?.kind === 'saved' && <StatusBox tone="ok" lead={FILE_SAVED_LEAD[slot]}>{FILE_SAVED_REST}</StatusBox>}

      <Actions>
        {info || justSaved ? (
          <SetupButton primary arrow onClick={p.goForward}>{CONTINUE}</SetupButton>
        ) : (
          <>
            <SetupButton primary onClick={pick} disabled={running} aria-busy={running || undefined}>{importLabel}</SetupButton>
            <SetupButton onClick={p.goForward}>{running ? CONTINUE : NOT_NOW}</SetupButton>
          </>
        )}
      </Actions>
      {nextLine}
      {showLine && <Wayout text={wayoutFileText(labels.laterInSetup)} onGo={showAction ? p.goToICloud : null} />}
    </>
  )
}

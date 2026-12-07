// Step 1, Welcome (first-run-setup-flow design-spec.md; schema.md section 3,
// FR-17). One line per step of this run, in order, each with its mark.

import { Bell, Cloud, FileUp, KeyRound, MapPin } from 'lucide-react'
import type { SetupStepId, SetupStepProps } from '../../../lib/setup/setupSteps'
import { stepMarkItem, isEssential } from '../../../lib/setup/setupSteps'
import {
  beginLabel, coversTitle, STEP_NAMES, WELCOME_FINE, WELCOME_LINES, welcomeLede,
} from '../../../lib/setup/setupFlowCopy'
import { NeedMark } from '../NeedMark'
import { Actions, BlockTitle, SetupButton } from './parts'

const ICONS: Partial<Record<SetupStepId, typeof Bell>> = {
  'ebird-backup': FileUp, 'ml-export': FileUp, 'ebird-key': KeyRound, 'openweather-key': KeyRound,
  location: MapPin, alerts: Bell, icloud: Cloud,
}

export default function WelcomeStep({ mode, here, kind, steps, goForward, nextLine }: SetupStepProps) {
  const listed = steps.filter(s => s.covers.length > 0)
  return (
    <>
      <p className="sr-setup-lede">{welcomeLede(mode, here, kind === 'web')}</p>
      <p className="sr-setup-lede">
        Two things make SnowRaven work: your <strong>eBird backup</strong> and an <strong>eBird API key</strong>. Everything else here adds to it.
      </p>
      <BlockTitle id="sr-setup-cover-t">{coversTitle(here)}</BlockTitle>
      <div className="sr-setup-card sr-setup-block">
        <ol className="sr-setup-cover" aria-labelledby="sr-setup-cover-t">
          {listed.map(s => {
            const item = stepMarkItem(s)
            const Icon = ICONS[s.id] ?? FileUp
            const needed = item !== null && isEssential(item)
            return (
              <li key={s.id}>
                <span className={'sr-setup-tile' + (needed ? '' : ' sr-setup-tile--off')} aria-hidden="true">
                  <Icon size={17} strokeWidth={1.75} />
                </span>
                <div className="sr-setup-min0">
                  <p className="sr-setup-item-lead">
                    {STEP_NAMES[s.id]}
                    {item !== null && <NeedMark item={item} />}
                  </p>
                  <p className="sr-setup-item-text">{WELCOME_LINES[s.id]}</p>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="sr-setup-fine">{WELCOME_FINE}</p>
      </div>
      <Actions>
        <SetupButton primary arrow onClick={goForward}>{beginLabel(mode)}</SetupButton>
      </Actions>
      {nextLine}
    </>
  )
}

// The one needed-or-optional mark (first-run-setup-flow schema.md section 3,
// FR-72, FR-73). Every mark in the flow renders through this component from an
// item id and isEssential, so the same two words appear everywhere and nothing
// else can be marked needed. Text, never color alone, and not interactive.

import { isEssential, type SetupItemId } from '../../lib/setup/setupSteps'
import { NEEDED, OPTIONAL } from '../../lib/setup/setupFlowCopy'

export function NeedMark({ item, id }: { item: SetupItemId; id?: string }) {
  const needed = isEssential(item)
  return (
    <span id={id} className={needed ? 'sr-setup-tag sr-setup-tag--need' : 'sr-setup-tag'}>
      {needed ? NEEDED : OPTIONAL}
    </span>
  )
}

// QA-37 (first-run-setup-flow FR-48): the empty-state panels render the
// obtaining steps from components/setupCopy.tsx, and the setup flow reads the
// same arrays without changing what a panel shows. The golden below was
// captured from the commit BEFORE the flow touched setupCopy.tsx, in a commit
// of its own (testing.md: a refactor pins its before as an earlier artifact),
// so a later edit that changes either array's rendered panel turns this red.
//
// Regenerate only on a deliberate change to a panel's words:
//   SR_GEN_SETUP_PANEL_GOLDEN=1 npx vitest run src/components/setupPanelsGolden.test.tsx

import { describe, expect, it } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { SetupRequired } from './SetupRequired'
import { EBIRD_BACKUP_STEPS, ML_EXPORT_STEPS } from './setupCopy'

const FIXTURE = resolve(import.meta.dirname, 'setupPanels.golden.fixture.json')

function render(): Record<string, string> {
  const panel = (steps: React.ReactNode[]) => renderToStaticMarkup(
    <SetupRequired title="Title" body="Body" steps={steps} onGoToSettings={() => {}} />,
  )
  return { ebird: panel(EBIRD_BACKUP_STEPS), ml: panel(ML_EXPORT_STEPS) }
}

describe('the empty-state panels are unchanged by the setup flow (QA-37)', () => {
  it('each panel renders byte for byte as before the flow', () => {
    const now = render()
    if (process.env.SR_GEN_SETUP_PANEL_GOLDEN === '1') writeFileSync(FIXTURE, JSON.stringify(now, null, 2) + '\n')
    const golden = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Record<string, string>
    expect(Object.keys(golden).sort()).toEqual(['ebird', 'ml'])
    expect(now.ebird).toBe(golden.ebird)
    expect(now.ml).toBe(golden.ml)
    // Non-vacuity: the panels carry their Settings lines, which the flow drops.
    expect(golden.ebird).toContain('Default Files')
    expect(golden.ml).toContain('Default Files')
  })
})

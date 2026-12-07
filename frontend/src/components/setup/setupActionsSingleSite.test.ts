/// <reference types="node" />
// QA-21, QA-83 (first-run-setup-flow schema.md section 6.1, the consent
// contract as code shape): each action that asks the system or the user's
// account for something has exactly ONE call site under components/setup/**,
// in the step that owns it, so nothing in the flow can make it happen without
// that step's yes. Read with comments stripped by the TypeScript scanner, the
// strip proven on a fixture that names every action only inside comments.
// That the one site runs only on a press is the behavioral half, in
// setupFlow.test.tsx (zero calls over a walk with no yes).

import { describe, expect, it } from 'vitest'
import { shippedSourceFiles, readSource, stripComments } from '../../test/sourceScan'

const SETUP_FILES = shippedSourceFiles().filter(f => f.startsWith('components/setup/'))
const STRIPPED = new Map(SETUP_FILES.map(f => [f, stripComments(readSource(f), f.endsWith('.tsx'))]))

/** Each action, the call shape counted, and the one file allowed to hold it. */
const ACTIONS = [
  { name: 'requestLocationPermission', call: /\brequestLocationPermission\s*\(/g, owner: 'components/setup/steps/LocationStep.tsx' },
  { name: 'icloudActions.enable', call: /\bicloudActions\.enable\s*\(/g, owner: 'components/setup/steps/ICloudStep.tsx' },
  { name: 'icloudActions.enableKeys', call: /\bicloudActions\.enableKeys\s*\(/g, owner: 'components/setup/steps/ICloudStep.tsx' },
  { name: 'alertsActions.setEnabled', call: /\balertsActions\.setEnabled\s*\(/g, owner: 'components/setup/steps/AlertsStep.tsx' },
] as const

function sites(re: RegExp): { file: string; n: number }[] {
  const out: { file: string; n: number }[] = []
  for (const [file, src] of STRIPPED) {
    const n = src.match(re)?.length ?? 0
    if (n) out.push({ file, n })
  }
  return out
}

describe('the consent contract (schema.md section 6.1)', () => {
  it('the comment strip is proven: actions named only in comments are not counted', () => {
    const fixture = [
      '// requestLocationPermission() icloudActions.enable() icloudActions.enableKeys()',
      '/* alertsActions.setEnabled(true) */',
      'export const x = 1',
    ].join('\n')
    const stripped = stripComments(fixture, true)
    for (const a of ACTIONS) expect(stripped.match(a.call), a.name).toBeNull()
    expect(fixture.match(ACTIONS[0].call)).not.toBeNull()
  })

  it('the scan reads the flow\'s files (non-vacuous)', () => {
    expect(SETUP_FILES.length).toBeGreaterThan(15)
    expect(SETUP_FILES).toContain('components/setup/SetupFlowBody.tsx')
    for (const a of ACTIONS) expect(SETUP_FILES).toContain(a.owner)
  })

  it.each(ACTIONS)('$name has exactly one call site, in $owner', a => {
    expect(sites(a.call)).toEqual([{ file: a.owner, n: 1 }])
  })

  it('the key steps and both file steps name none of the four', () => {
    for (const f of ['ApiKeyStep', 'EbirdKeyStep', 'OpenWeatherKeyStep', 'FileStep', 'EbirdBackupStep', 'MlExportStep']) {
      const src = STRIPPED.get(`components/setup/steps/${f}.tsx`)
      expect(src, f).toBeDefined()
      for (const name of ['requestLocationPermission', 'icloudActions', 'alertsActions']) {
        expect(src!.includes(name), `${f} names ${name}`).toBe(false)
      }
    }
  })
})

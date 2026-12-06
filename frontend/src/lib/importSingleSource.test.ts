// Every data-file import gets every refusal, and every key save goes through
// one function (first-run-setup-flow schema.md sections 5 and 12): a source
// row over shipped code with comments stripped by the TypeScript scanner, so
// a comment naming a call is never counted as a call site. The roster was
// measured against HEAD when this guard was written: before the build,
// Settings.tsx held the data-file calls and the key save, and the bar-chart
// import held its own name and size refusals.

import { describe, expect, it } from 'vitest'
import { filesMatching, stripComments, strippedShippedSources } from '../test/sourceScan'

const sources = strippedShippedSources()

/** Call sites only: a definition (`function refuseByContent(`) is not a call. */
function callSites(name: string): RegExp {
  return new RegExp(`(?<!function\\s)\\b${name}\\(`)
}

describe('the comment strip is proven before any row trusts it', () => {
  it('drops a call written only inside a line comment and a block comment, and keeps a real call and a URL', () => {
    const fixture = [
      '// refuseByContent(slot, text) is named here only',
      '/* storage.writeFile(slot, content) in a block */',
      "const url = 'https://example.org/a'; realCall()",
    ].join('\n')
    const stripped = stripComments(fixture, false)
    expect(stripped).not.toMatch(/refuseByContent\(/)
    expect(stripped).not.toMatch(/writeFile\(/)
    expect(stripped).toContain("'https://example.org/a'")
    expect(stripped).toContain('realCall()')
    expect(stripped.split('\n').length).toBe(3)
  })

  it('reads a non-trivial set of shipped files (non-vacuity)', () => {
    expect(sources.size).toBeGreaterThan(300)
    expect(sources.has('lib/dataFileImport.ts')).toBe(true)
    expect(sources.has('components/Settings.tsx')).toBe(true)
  })
})

describe('one data-file import', () => {
  it('refuseByContent( is called only in lib/dataFileImport.ts', () => {
    expect(filesMatching(sources, callSites('refuseByContent'))).toEqual(['lib/dataFileImport.ts'])
  })

  it('storage.writeFile( is called only in lib/dataFileImport.ts', () => {
    expect(filesMatching(sources, /\bstorage\.writeFile\(/)).toEqual(['lib/dataFileImport.ts'])
  })

  it('refuseByFilename( and refuseBySize( are called only there and in the bar-chart import', () => {
    const expected = ['lib/barChart/barChartImport.ts', 'lib/dataFileImport.ts']
    expect(filesMatching(sources, callSites('refuseByFilename'))).toEqual(expected)
    expect(filesMatching(sources, callSites('refuseBySize'))).toEqual(expected)
  })

  it('Settings no longer calls any refusal or the write itself', () => {
    const settings = sources.get('components/Settings.tsx') ?? ''
    expect(settings).not.toMatch(callSites('refuseByFilename'))
    expect(settings).not.toMatch(callSites('refuseBySize'))
    expect(settings).not.toMatch(callSites('refuseByContent'))
    expect(settings).not.toMatch(/\.writeFile\(/)
    expect(settings).toMatch(/\bimportPickedFile\(/)
    expect(settings).toMatch(/\bimportViaNativePicker\(/)
  })
})

describe('one key save', () => {
  it('.setApiKey( is called only in lib/apiKeySave.ts, beyond the storage seam that defines it', () => {
    expect(filesMatching(sources, /\.setApiKey\(/)).toEqual(['lib/apiKeySave.ts'])
  })

  it('the storage seam defines setApiKey as methods, never calls it', () => {
    const seam = sources.get('lib/storage.ts') ?? ''
    expect(seam).toMatch(/\basync setApiKey\(/)
    expect(seam).not.toMatch(/\.setApiKey\(/)
  })

  it('Settings saves a key only through saveApiKey', () => {
    const settings = sources.get('components/Settings.tsx') ?? ''
    expect(settings).toMatch(/\bsaveApiKey\(/)
    expect(settings).not.toMatch(/\.setApiKey\(/)
  })
})

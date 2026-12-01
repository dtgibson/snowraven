/// <reference types="node" />
// Held with README.md's 1.0.81 copy (sci-name-contrast-docs-tauri, held item
// H-06): the Attribution line credits every data provider the app's own calls
// reach, NOAA's tides among them, as the website footer already does.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')
const README = read('README.md')
const SCOPE = read('src-tauri/capabilities/default.json')

describe('H-06: README Attribution credits the tide provider', () => {
  const at = README.indexOf('\n## Attribution\n')
  const section = README.slice(at, README.indexOf('\n## ', at + 5) === -1 ? undefined : README.indexOf('\n## ', at + 5))
  it('the section is found and names weather, tides, and checklist and media data', () => {
    expect(at).toBeGreaterThan(-1)
    expect(section).toContain('[OpenWeather](https://openweathermap.org/)')
    expect(section).toContain('Tides: [NOAA Tides & Currents](https://tidesandcurrents.noaa.gov/)')
    expect(section).toContain('[eBird](https://ebird.org/)')
    expect(section).toContain('[Macaulay Library](https://www.macaulaylibrary.org/)')
  })
  it('the credit traces to a real call: the app fetches NOAA\'s tide API', () => {
    expect(SCOPE).toContain('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter')
  })
})

/// <reference types="node" />
// THE iOS PRIVACY MANIFESTS (fixes-and-tauri-2-13, item 5).
//
// Apple reads one `PrivacyInfo.xcprivacy` per bundle, at the bundle's root, and
// wants each to declare the required-reason APIs that bundle's own binary uses.
// Nothing in CI builds the iOS app, so what the repository can hold still is
// pinned here: both manifests' contents, and that every target that ships
// copies its own one, read from the Xcode project the build uses and from the
// xcodegen spec that regenerates it.
//
// WHAT THIS CANNOT SEE: whether the declaration still matches the binary. A new
// dependency can bring in a listed API with every row here green. To measure
// again, archive locally (the release skill's iOS section), run `nm -u` on
// `SnowRaven.app/SnowRaven` and on `PlugIns/snowraven_widgets.appex/
// snowraven_widgets`, and look for the names on Apple's list ("Describing use of
// required reason API"). A clean source search proves nothing: the app's four
// calls (`stat`, `fstat`, `fstatat`, `lstat`) come in through Rust's std.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parsePlist, yamlBlock } from '../test/appleManifest'
import { IOS_IMPORT_MECHANISM } from './importMechanism'

const APPLE = 'src-tauri/gen/apple'
const read = (p: string) => readFileSync(new URL(`../../../${APPLE}/${p}`, import.meta.url), 'utf8')
const FILE = 'PrivacyInfo.xcprivacy'

const pbx = read('snowraven.xcodeproj/project.pbxproj')
const yml = read('project.yml')

const FILE_TIMESTAMP = {
  NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
  NSPrivacyAccessedAPITypeReasons: ['C617.1'],
}
/** Every bundle that ships, with the APIs its binary was measured to use. */
const SHIPPED: Record<string, object[]> = {
  snowraven_iOS: [FILE_TIMESTAMP],
  snowraven_widgets: [],
}

/** One object of the project file, by id. */
function pbxObject(src: string, id: string): string {
  const one = src.match(new RegExp(`^\\t\\t${id} [^\\n]*= \\{isa = [^\\n]*\\};$`, 'm'))
  if (one) return one[0]
  const start = src.search(new RegExp(`^\\t\\t${id} [^\\n]*= \\{$`, 'm'))
  if (start < 0) throw new Error(`no project object ${id}`)
  return src.slice(start, src.indexOf('\n\t\t};', start))
}
const idsIn = (object: string, list: string): string[] =>
  [...(object.match(new RegExp(`${list} = \\(([^)]*)\\)`))?.[1] ?? '').matchAll(/\b([0-9A-F]{24})\b/g)].map(m => m[1]!)

/** Each shipped target (an app or an extension, never a test bundle), with the folder of every manifest it copies. */
function manifestsByTarget(src: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [, id] of src.matchAll(/^\t\t([0-9A-F]{24}) [^\n]*= \{\n\t\t\tisa = PBXNativeTarget;/gm)) {
    const target = pbxObject(src, id!)
    if (!/productType = "com\.apple\.product-type\.(application|app-extension)"/.test(target)) continue
    const name = target.match(/\n\t\t\tname = "?([^";]+)"?;/)![1]!
    out[name] = idsIn(target, 'buildPhases')
      .map(phase => pbxObject(src, phase))
      .filter(phase => phase.includes('isa = PBXResourcesBuildPhase;'))
      .flatMap(phase => idsIn(phase, 'files'))
      .map(file => pbxObject(src, file).match(/fileRef = ([0-9A-F]{24})/)![1]!)
      .filter(ref => src.includes(`${ref} /* ${FILE} */ = {isa = PBXFileReference;`))
      .map(ref => {
        const group = [...src.matchAll(/^\t\t([0-9A-F]{24}) [^\n]*= \{\n\t\t\tisa = PBXGroup;/gm)]
          .map(m => pbxObject(src, m[1]!)).find(g => idsIn(g, 'children').includes(ref))
        return group?.match(/\n\t\t\tpath = "?([^";]+)"?;/)?.[1] ?? '(no folder)'
      })
  }
  return out
}

const OWN = Object.fromEntries(Object.keys(SHIPPED).map(t => [t, [t]]))

describe('the iOS privacy manifests', () => {
  it.each(Object.entries(SHIPPED))('%s declares no tracking, no collected data, and exactly the measured APIs', (target, apis) => {
    expect(parsePlist(read(`${target}/${FILE}`))).toEqual({
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: apis,
    })
  })

  it('the dialog plugin\'s picker, which reads a picked file\'s modification date, is still not used on iOS', () => {
    // The binary links that read but nothing reaches it, so it is not declared.
    // Moving iOS to 'dialog' owes the app's manifest reason 3B52.1 (files the
    // user granted access to), and this row and SHIPPED change with it.
    expect(IOS_IMPORT_MECHANISM).toBe('input')
  })

  it('every target that ships copies its own manifest, and there is no shipped target this file does not know', () => {
    expect(manifestsByTarget(pbx)).toEqual(OWN)
  })

  it('project.yml puts both back when the project is regenerated', () => {
    // The app takes the whole snowraven_iOS folder; the extension names its file.
    const app = yamlBlock(yml, 'snowraven_iOS').map(l => l.trim())
    expect(app).toContain('type: application')
    expect(app).toContain('- path: snowraven_iOS')
    const ext = yamlBlock(yml, 'snowraven_widgets').map(l => l.trim())
    expect(ext).toContain('type: app-extension')
    const at = ext.indexOf(`- path: snowraven_widgets/${FILE}`)
    expect(at).toBeGreaterThan(-1)
    expect(ext[at + 1]).toBe('buildPhase: resources')
  })

  it('the project reader sees a target that lost its manifest, and one that took the other target\'s', () => {
    const copied = pbx.match(new RegExp(`\\t\\t\\t\\t([0-9A-F]{24}) /\\* ${FILE} in Resources \\*/,\\n`, 'g'))!
    expect(copied).toHaveLength(2)
    for (const line of copied) expect(manifestsByTarget(pbx.replace(line, ''))).not.toEqual(OWN)
    expect(manifestsByTarget(pbx.replace(copied[0]!, copied[1]!))).not.toEqual(OWN)
  })
})

// Shared APPARATUS for the real-engine verification gate: the slow-machine
// rehearsal, which runs a harness with every page's frame callbacks late.
//
// WHY IT EXISTS. A shared runner is slower than this Mac in ways a quiet run
// here never shows. Leg 16 case 2 of `verify-family-tree.mjs` went red only
// there, twice, each time a row that acted before the app had taken the step
// before it; the second (run 46603844657) set the tree's scroll, and the tab's
// 250 ms session hand-off re-rendered before the tree's frame callback had read
// it, which on this Mac happened only once the frame callbacks were held back
// past that timer. So this holds them back on purpose, in every page of every
// context a harness opens, and the same runs that read green at full speed
// show which rows wait on the wrong thing.
//
// THE SWITCH is one environment variable, SR_VERIFY_SLOW_MS, the delay in
// whole milliseconds. Unset, empty or 0 is off, and a harness then runs exactly
// as it did before this file existed. `run.mjs` spawns each harness with its
// own environment, so the variable reaches every harness it runs. Anything else
// that is not a whole number from 0 to 5000 stops the harness rather than
// running it at full speed under a name that says it was slowed.
//
// WHAT IS DELAYED: `requestAnimationFrame`. Each callback is handed to the
// engine's own `requestAnimationFrame` SR_VERIFY_SLOW_MS after it was asked
// for, so it still runs inside a real frame, with the page laid out, just that
// much later; cancelling it works at either stage. Timers, events, network and
// CSS animations run at their own pace, which is the order a loaded machine
// produces: tasks keep running while the frames they wait on fall behind.
//
// A HARNESS'S OWN FRAME WAITS ARE NOT DELAYED: the engine's own
// `requestAnimationFrame` stays reachable as `window.__srRealFrame`, and a
// wait that only means "the page has drawn" (a `settle`) asks it, written
// `(window.__srRealFrame || requestAnimationFrame)` so it reads the same with
// the rehearsal off. Delayed in step with the app, a harness's waits make it
// act later too, after the app's timers have fired, and that hides exactly the
// rows this exists to find: leg 16 case 2 as it stood before its fix passed at
// 300 ms in both engines that way (the tab's view switch ends on two frame
// callbacks, which outlasted the 250 ms hand-off), and with its waits on the
// engine's frames it went red in both with run 46603844657's message word for
// word. A wait that must come after the app's own frame callback (one asked
// for in the same scroll event) keeps the delayed `requestAnimationFrame`,
// whose callbacks run in the order they were asked for.
//
// WHAT A HARNESS OWES WHEN IT IS ON: a line saying so with the delay
// (`slowBanner`), and a check per engine that a frame callback was measured
// late (`slowProof`), so a run that silently went at full speed cannot read as
// a rehearsal. Everything under `website/tools/` is published, so this file
// names no machine, path or credential.

const MAX_MS = 5000

function parseSlow(raw) {
  if (raw === undefined || raw === '') return 0
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 0 || n > MAX_MS) {
    throw new Error(`SR_VERIFY_SLOW_MS must be a whole number of milliseconds from 0 to ${MAX_MS}; it was ${JSON.stringify(raw)}`)
  }
  return n
}

/** The rehearsal's delay in milliseconds, 0 when it is off. */
export const SLOW_MS = parseSlow(process.env.SR_VERIFY_SLOW_MS)

/** The init script that delays every frame callback in a page by `ms`. */
export function slowFramesScript(ms) {
  return `(() => {
  const DELAY = ${Number(ms)}
  const raf = window.requestAnimationFrame.bind(window)
  const caf = window.cancelAnimationFrame.bind(window)
  const st = window.setTimeout.bind(window)
  const ct = window.clearTimeout.bind(window)
  const pending = new Map()
  let next = 0
  window.requestAnimationFrame = cb => {
    const id = ++next
    const p = { frame: 0 }
    p.timer = st(() => { p.frame = raf(ts => { pending.delete(id); cb(ts) }) }, DELAY)
    pending.set(id, p)
    return id
  }
  window.cancelAnimationFrame = id => {
    const p = pending.get(id)
    if (p === undefined) return
    pending.delete(id)
    ct(p.timer)
    if (p.frame) caf(p.frame)
  }
  window.__srRealFrame = raf
})()`
}

function slowBrowser(browser) {
  const content = slowFramesScript(SLOW_MS)
  const newContext = browser.newContext.bind(browser)
  const newPage = browser.newPage.bind(browser)
  browser.newContext = async (...args) => {
    const ctx = await newContext(...args)
    await ctx.addInitScript({ content })
    return ctx
  }
  // A page made straight from the browser owns a context of its own; the
  // script reaches it from its first navigation on.
  browser.newPage = async (...args) => {
    const page = await newPage(...args)
    await page.context().addInitScript({ content })
    return page
  }
  return browser
}

/**
 * Patches each browser type's `launch` in place so every browser, context and
 * page it makes carries the delay, and returns the module. A no-op when the
 * rehearsal is off. One call, where the harness takes its engines:
 *   const { chromium, webkit } = slowPlaywright(requirePlaywright())
 */
export function slowPlaywright(pw) {
  if (SLOW_MS === 0) return pw
  for (const name of ['chromium', 'webkit', 'firefox']) {
    const type = pw[name]
    if (!type || type.__srSlow) continue
    const launch = type.launch.bind(type)
    type.launch = async (...args) => slowBrowser(await launch(...args))
    type.__srSlow = true
  }
  return pw
}

/** The line a harness prints when the rehearsal is on, or null. */
export function slowBanner() {
  return SLOW_MS === 0 ? null : `MEASURE slow frames: every frame callback in every page runs ${SLOW_MS} ms after it is asked for (SR_VERIFY_SLOW_MS)`
}

/**
 * Proves the delay applied in a browser the harness launched: opens `url` in a
 * context of that browser and measures how long one frame callback took to
 * come. `ok` is whether it came at least SLOW_MS late.
 */
export async function slowProof(browser, url) {
  const ctx = await browser.newContext()
  try {
    const page = await ctx.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const late = await page.evaluate(() => new Promise(resolve => {
      const t0 = performance.now()
      requestAnimationFrame(() => resolve(Math.round(performance.now() - t0)))
    }))
    return { ok: late >= SLOW_MS, late }
  } finally {
    await ctx.close()
  }
}

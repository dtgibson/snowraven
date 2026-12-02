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
// that is not a whole number from 0 to 5000, written in digits only, stops the
// harness rather than running it at full speed under a name that says it was
// slowed; a value of spaces is one of those.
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
// PLAYWRIGHT'S OWN PER-FRAME WAIT IS NOT DELAYED EITHER. `page.waitForFunction`
// checks once per frame unless told otherwise, and it asks the page's own
// `requestAnimationFrame` for that frame, which is the delayed one. Measured
// at 300 ms in both engines: a condition that came true 50 ms after the wait
// began was reported at 303 to 322 ms, against 52 to 58 ms on a 50 ms timer
// and 54 to 67 ms with the rehearsal off. That is the harness slowed in step
// with the app again, by a route no harness wrote. So under the rehearsal a
// `waitForFunction` that names no `polling` checks on a timer, every
// WAIT_POLL_MS, in every page a patched browser makes (the same condition then
// read 53 to 80 ms); one that names its own keeps it. Locator waits and
// actions (`waitFor`, `click`, `fill`, `press`, `waitForSelector`) retry
// outside the page's frames and measured the same with the rehearsal on and
// off.
//
// WHAT A HARNESS OWES WHEN IT IS ON: a line saying so with the delay
// (`slowBanner`), and a check per engine that a frame callback was measured
// late (`slowCheck`, over `slowProof`), so a run that silently went at full
// speed cannot read as a rehearsal. Everything under `website/tools/` is
// published, so this file names no machine, path or credential.

const MAX_MS = 5000
/** How often a `waitForFunction` with no `polling` of its own checks under the rehearsal: about a frame. */
const WAIT_POLL_MS = 16

// Digits only. `Number()` reads a string of spaces as 0, so a value that was
// only spaces switched the rehearsal off without a word, and it reads forms
// nobody means here ("3e2", "0x10", " 300 "); each of those is refused, loudly,
// as any other value that is not a whole number in range is.
// `frontend/src/lib/verifySlowFrames.test.ts` holds the accepted and refused sets.
function parseSlow(raw) {
  if (raw === undefined || raw === '') return 0
  const n = /^[0-9]+$/.test(raw) ? Number(raw) : NaN
  if (!Number.isInteger(n) || n < 0 || n > MAX_MS) {
    throw new Error(`SR_VERIFY_SLOW_MS must be a whole number of milliseconds from 0 to ${MAX_MS}, written in digits only; it was ${JSON.stringify(raw)}`)
  }
  return n
}

/** The rehearsal's delay in milliseconds, 0 when it is off. */
export const SLOW_MS = parseSlow(process.env.SR_VERIFY_SLOW_MS)

/** The init script that delays every frame callback in a page by `ms`. */
export function slowFramesScript(ms) {
  // Once per window: `setContent` runs a context's init scripts again in the
  // window a navigation already patched, and a second wrap measured 606 to
  // 616 ms for 300.
  return `(() => {
  if (window.__srRealFrame) return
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

/** A page whose `waitForFunction` checks on a timer unless the call names its own `polling` (above). */
function timerPolled(page) {
  const wait = page.waitForFunction.bind(page)
  page.waitForFunction = (fn, arg, options) => wait(fn, arg, { ...options, polling: options?.polling ?? WAIT_POLL_MS })
  return page
}

function slowBrowser(browser) {
  const content = slowFramesScript(SLOW_MS)
  const newContext = browser.newContext.bind(browser)
  const newPage = browser.newPage.bind(browser)
  browser.newContext = async (...args) => {
    const ctx = await newContext(...args)
    await ctx.addInitScript({ content })
    const ctxNewPage = ctx.newPage.bind(ctx)
    ctx.newPage = async (...a) => timerPolled(await ctxNewPage(...a))
    return ctx
  }
  // A page made straight from the browser owns a context of its own; the
  // script reaches it from its first navigation on.
  browser.newPage = async (...args) => {
    const page = await newPage(...args)
    await page.context().addInitScript({ content })
    return timerPolled(page)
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
    const late = await page.evaluate(LATE)
    return { ok: late >= SLOW_MS, late }
  } finally {
    await ctx.close()
  }
}
/** In the page: how long one frame callback took to come, in whole milliseconds. */
const LATE = () => new Promise(resolve => {
  const t0 = performance.now()
  requestAnimationFrame(() => resolve(Math.round(performance.now() - t0)))
})

/**
 * The check a harness owes per engine, in one call. With the rehearsal off it
 * does nothing and prints nothing. With it on it measures one frame callback,
 * in a page of its own in `browser` opened at `url` or, for a harness that
 * serves nothing, in the `page` the harness already drives, and prints the
 * reading as a PASS or FAIL line named for `name`. A rehearsal that did not
 * apply THROWS, so the harness stops in every mode it has: an `--expect-broken`
 * run that counts failures as its success cannot count this one.
 */
export async function slowCheck(name, { browser, url, page }) {
  if (SLOW_MS === 0) return
  const late = page ? await page.evaluate(LATE) : (await slowProof(browser, url)).late
  const ok = late >= SLOW_MS
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} the slow-frame rehearsal applied  a frame callback came ${late} ms after it was asked for, against SR_VERIFY_SLOW_MS ${SLOW_MS}`)
  if (!ok) throw new Error(`${name}: the slow-frame rehearsal did not apply (a frame callback came ${late} ms after it was asked for, against ${SLOW_MS})`)
}

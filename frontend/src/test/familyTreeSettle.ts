// Runs the Family Tree table's row plan out in a jsdom test. The runner takes
// one bounded step per frame (family-tree-unseen-branches D-72: a frame yield,
// then a task, with a 100 ms fallback where no frame comes), so a fixed number
// of zero-delay timers is not a readiness condition. This waits for the
// observable the assertions consume: the document has stopped changing for
// longer than the runner's slowest yield, capped so a runaway fails the test
// rather than hanging it (testing.md, v1.0.25).
import { act } from '@testing-library/react'

/** Longer than the runner's fallback yield, so a quiet window means it stopped. */
const QUIET_WINDOW_MS = 40
const QUIET_WINDOWS = 4

export async function settleRows(capMs = 8000): Promise<void> {
  let changes = 0
  const mo = new MutationObserver(list => { changes += list.length })
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
  const t0 = Date.now()
  let quiet = 0
  try {
    while (quiet < QUIET_WINDOWS) {
      if (Date.now() - t0 > capMs) throw new Error(`the row plan did not settle within ${capMs} ms`)
      const before = changes
      await act(async () => { await new Promise(r => setTimeout(r, QUIET_WINDOW_MS)) })
      changes += mo.takeRecords().length
      quiet = changes === before ? quiet + 1 : 0
    }
  } finally {
    mo.disconnect()
  }
}

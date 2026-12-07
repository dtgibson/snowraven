// The words the setup flow's host draws (first-run-setup-flow schema.md
// sections 9 and 10; design-spec.md "Host states"). Entry-safe: the host is on
// the entry chunk so its exit exists before anything lazy arrives, and these
// strings are all it draws. The step words live in the lazy setupFlowCopy.ts.

/** The dialog's accessible name. The real-engine harnesses find the surface by
 *  it (website/tools/verify/dismissWelcome.mjs exports the same string, and a
 *  vitest row compares the two). */
export const SETUP_DIALOG_NAME = 'Set up SnowRaven'

export const SKIP_SETUP = 'Skip setup'
export const DOCUMENTATION = 'Documentation'

export const LOADING_SETUP = 'Loading setup…'

export const LOAD_FAILED_HEADING = 'Setup could not load'
export const LOAD_FAILED_TEXT =
  'Nothing was changed. You can try again, or skip setup and open it later from the bottom of Settings.'
export const TRY_AGAIN = 'Try again'

// ── Settings: the way back in (FR-61, schema.md section 13) ──
// Here and not in the lazy setupFlowCopy.ts, because Settings draws them.
export const SETUP_SECTION_HEADER = 'Setup'
export const RUN_SETUP_AGAIN = 'Run setup again'
/** The control's fixed id: focus returns to it when a re-run closes (NFR-03). */
export const RUN_SETUP_AGAIN_ID = 'sr-run-setup-again'
/** The section's sentence. It names the permissions and opt-ins only where a
 *  step that asks exists (the web version on plain HTTP has none). */
export function setupSectionText(anyStepAsks: boolean, here: string): string {
  return anyStepAsks
    ? `Walk through setup again: your two data files, your API keys, and the permissions and opt-ins on ${here}. It shows what is already in place and removes nothing.`
    : 'Walk through setup again: your two data files and your API keys. It shows what is already in place and removes nothing.'
}

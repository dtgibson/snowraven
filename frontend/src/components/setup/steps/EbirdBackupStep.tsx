// Step 2, the eBird backup: the lazy target of its entry in setupSteps.ts.
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { FileStep } from './FileStep'

export default function EbirdBackupStep(p: SetupStepProps) {
  return <FileStep slot="ebird" p={p} />
}

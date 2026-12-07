// Step 3, the Macaulay Library export: the lazy target of its entry in setupSteps.ts.
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { FileStep } from './FileStep'

export default function MlExportStep(p: SetupStepProps) {
  return <FileStep slot="ml" p={p} />
}

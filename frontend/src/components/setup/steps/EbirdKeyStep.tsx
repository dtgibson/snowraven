// Step 4, the eBird API key: the lazy target of its entry in setupSteps.ts.
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { ApiKeyStep } from './ApiKeyStep'

export default function EbirdKeyStep(p: SetupStepProps) {
  return <ApiKeyStep slot="ebird" p={p} />
}

// Step 5, the OpenWeather API key: the lazy target of its entry in setupSteps.ts.
import type { SetupStepProps } from '../../../lib/setup/setupSteps'
import { ApiKeyStep } from './ApiKeyStep'

export default function OpenWeatherKeyStep(p: SetupStepProps) {
  return <ApiKeyStep slot="openweather" p={p} />
}

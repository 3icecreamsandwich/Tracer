import type { AppSettings } from '../../db/types'
import { BUILTIN_MODEL_ID, inferredAiMode } from './types'

export function effectiveAiSettings(settings: AppSettings): AppSettings {
  const aiMode = inferredAiMode(settings)
  // Exclude retired routes without rewriting stored settings or changing AI mode.
  const route = [settings.defaultModelId, ...settings.fallbackModelIds].filter(
    (id): id is string => !!id && id !== BUILTIN_MODEL_ID && !id.startsWith('github:')
  )
  const byokModelId = route[0] ?? null
  const byokFallbackModelIds = route.slice(1)
  return {
    ...settings, aiMode, byokModelId, byokFallbackModelIds,
    defaultModelId: aiMode === 'builtin' ? BUILTIN_MODEL_ID : byokModelId,
    fallbackModelIds: aiMode === 'builtin' ? [] : byokFallbackModelIds
  }
}

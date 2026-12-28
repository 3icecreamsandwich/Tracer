import { providerApiKeyIds } from './constants'
import { normalizeOpenAiCompatConfig } from './openai-compat'
import type {
  ProviderApiKeyDrafts,
  ProviderApiKeyPresence,
  ProviderSettingsSaveInput,
  ProviderSettingsSaveResult
} from './types'

function normalizeProviderApiKeyDrafts(drafts?: ProviderApiKeyDrafts): ProviderApiKeyDrafts {
  const out: ProviderApiKeyDrafts = {}
  for (const id of providerApiKeyIds) {
    const value = drafts?.[id]?.trim() ?? ''
    if (value) out[id] = value
  }
  return out
}

export async function aiProviderApiKeyPresence(): Promise<ProviderApiKeyPresence> {
  return import('./web').then(({ webProviderPresence }) => webProviderPresence())
}

export async function aiProviderSettingsSave(
  input: ProviderSettingsSaveInput
): Promise<ProviderSettingsSaveResult> {
  const apiKeys = normalizeProviderApiKeyDrafts(input.apiKeys)
  const openAiCompatConfig = input.openAiCompatConfig
    ? normalizeOpenAiCompatConfig(input.openAiCompatConfig)
    : undefined
  const savedApiKeyIds = providerApiKeyIds.filter((id) => !!apiKeys[id])

  if (savedApiKeyIds.length === 0 && !openAiCompatConfig) {
    return { savedApiKeyIds: [], savedOpenAiCompatConfig: false }
  }

  return import('./web').then(({ webSaveProviderSettings }) => webSaveProviderSettings({ apiKeys, openAiCompatConfig }))
}

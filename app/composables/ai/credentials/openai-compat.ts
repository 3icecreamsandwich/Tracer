import type { OpenAiCompatConfig } from './types'
import { browserStorageKey } from '../../platform/web'

export function normalizeOpenAiCompatConfig(config: OpenAiCompatConfig): OpenAiCompatConfig {
  return {
    baseURL: config.baseURL.trim(),
    modelId: config.modelId.trim()
  }
}

export async function aiOpenAiCompatGetConfig(): Promise<OpenAiCompatConfig | null> {
  const raw = localStorage.getItem(browserStorageKey('compatible-api'))
  if (!raw) return null
  try {
    return JSON.parse(raw) as OpenAiCompatConfig
  } catch {
    return null
  }
}

export async function aiOpenAiCompatSetConfig(config: OpenAiCompatConfig): Promise<void> {
  const payload = normalizeOpenAiCompatConfig(config)
  localStorage.setItem(browserStorageKey('compatible-api'), JSON.stringify(payload))
}

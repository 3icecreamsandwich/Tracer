import { describe, expect, it } from 'vitest'

import {
  addProviderDefaultsToModelRoute,
  providerDefaultModelId,
} from '../../app/composables/ai/provider-model-defaults'

describe('provider model defaults', () => {
  it('uses the recommended catalog model for each built-in API-key provider', () => {
    expect(providerDefaultModelId('openai')).toBe('openai:gpt-6.1-terra')
    expect(providerDefaultModelId('anthropic')).toBe('anthropic:claude-haiku-5-5')
    expect(providerDefaultModelId('gemini')).toBe('gemini:gemini-3.8-flash')
    expect(providerDefaultModelId('ollama_cloud')).toBe('ollama_cloud:gpt-oss:20b')
  })

  it('uses the configured model for OpenAI-compatible providers', () => {
    expect(providerDefaultModelId('openai_compat', { openAiCompatModelId: ' model-x ' }))
      .toBe('openai_compat:model-x')
    expect(providerDefaultModelId('openai_compat')).toBeNull()
  })

  it('keeps a selected Gemini model when credentials are restored', () => {
    expect(addProviderDefaultsToModelRoute(['gemini:gemini-helium'], ['gemini'])).toEqual(['gemini:gemini-helium'])
  })

  it('makes the first provider the default when the route is empty', () => {
    expect(addProviderDefaultsToModelRoute([], ['openai', 'gemini'])).toEqual([
      'openai:gpt-6.1-terra',
      'gemini:gemini-3.8-flash',
    ])
  })

  it('appends missing provider defaults without reordering or duplicating the route', () => {
    expect(addProviderDefaultsToModelRoute(
      ['anthropic:claude-sonnet-5', 'openai:gpt-6.1-terra'],
      ['openai', 'gemini', 'gemini'],
    )).toEqual([
      'anthropic:claude-sonnet-5',
      'openai:gpt-6.1-terra',
      'gemini:gemini-3.8-flash',
    ])
  })
})

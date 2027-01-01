import { aiHttpFetch } from './http'
import { ensureInCuratedCatalog } from './registry/requirements'

// Check the selected model without spending generation quota or waiting for inference.
export async function checkGeminiConnection(qualifiedId: string, signal: AbortSignal) {
  const model = qualifiedId.slice('gemini:'.length)
  ensureInCuratedCatalog('gemini', model)
  const response = await aiHttpFetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:countTokens`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'OK' }] }] }),
      signal
    }
  )
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'Google rejected the check. Check the saved Gemini API key and model.',
      401: 'Sign in again and check your Gemini API key.',
      403: 'Check the API restrictions and model access for this Google project.',
      404: 'This model is unavailable. Choose a different Gemini model.'
    }
    throw Object.assign(new Error(messages[response.status] ?? 'Gemini connection check failed.'), { statusCode: response.status })
  }
  const result = await response.json()
  if (!Number.isSafeInteger(result?.totalTokens) || result.totalTokens <= 0) {
    throw new Error('Google did not return a valid token count.')
  }
}

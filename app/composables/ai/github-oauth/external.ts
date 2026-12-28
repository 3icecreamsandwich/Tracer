import { isTracerTestMode } from '../test-mode'

export async function openExternal(url: string): Promise<void> {
  if (isTracerTestMode()) return
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:') throw new Error('Only secure external links are supported.')
  window.open(parsed.href, '_blank', 'noopener,noreferrer')
}

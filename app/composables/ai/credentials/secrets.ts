import type { AiCredentialKind } from '../errors'
import { inMemorySecrets } from './runtime'

export async function aiSecretsGet(kind: AiCredentialKind): Promise<string | null> {
  if (kind !== 'github_models_token') return import('./web').then(({ webProviderSecret }) => webProviderSecret(kind))
  return inMemorySecrets.get(kind) ?? null
}

export async function aiSecretsSet(kind: AiCredentialKind, value: string): Promise<void> {
  const trimmed = value.trim()
  if (!trimmed) {
    inMemorySecrets.delete(kind)
  } else {
    inMemorySecrets.set(kind, trimmed)
  }
}

export async function aiSecretsDelete(kind: AiCredentialKind): Promise<void> {
  if (kind !== 'github_models_token') await import('./web').then(({ webDeleteProviderSecret }) => webDeleteProviderSecret(kind))
  inMemorySecrets.delete(kind)
}

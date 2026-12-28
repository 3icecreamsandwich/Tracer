import type { Session, User } from '@supabase/supabase-js'

import { browserStorageKey } from '../platform/web'
import { getSupabaseClient } from './client'

export type StoredAuthSession = {
  accessToken: string
  refreshToken: string
  expiresAt: number | null
  user: { id: string; email: string; userMetadata: Record<string, unknown> }
}

export type AuthIdentity = StoredAuthSession['user']
export type RestoredAuthSession = { identity: AuthIdentity; online: boolean }
export type RestoreAuthSessionOptions = { waitForProviderKeySync?: boolean }

let restoreSessionRequest: Promise<RestoredAuthSession | null> | null = null
let providerKeySyncRequest: Promise<void> | null = null

function startProviderKeySync(): Promise<void> {
  if (providerKeySyncRequest) return providerKeySyncRequest
  const request = import('../ai/cloud-provider-keys')
    .then(({ syncCloudProviderApiKeysToDevice }) => syncCloudProviderApiKeysToDevice())
    .then(() => undefined)
    .catch(() => {
      console.error('[Tracer auth] Could not restore cloud provider API keys')
    })
    .finally(() => {
      if (providerKeySyncRequest === request) providerKeySyncRequest = null
    })
  providerKeySyncRequest = request
  return request
}

export async function waitForProviderKeySync(): Promise<void> {
  await providerKeySyncRequest
}

export function isInvalidStoredSessionError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const code = String((error as { code?: unknown }).code ?? '')
  return code === 'refresh_token_already_used'
    || code === 'refresh_token_not_found'
    || code === 'invalid_refresh_token'
}

export function identityFromUser(user: User): AuthIdentity {
  return {
    id: user.id,
    email: user.email?.trim() ?? '',
    userMetadata: user.user_metadata ?? {},
  }
}

export function serializeSession(session: Session): string {
  return JSON.stringify({
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
    user: identityFromUser(session.user),
  } satisfies StoredAuthSession)
}

export function parseStoredSession(raw: string): StoredAuthSession | null {
  try {
    const value = JSON.parse(raw) as Partial<StoredAuthSession>
    if (!value.accessToken || !value.refreshToken || !value.user?.id || !value.user.email) return null
    return value as StoredAuthSession
  } catch {
    return null
  }
}

async function runRestoreAuthSession(): Promise<RestoredAuthSession | null> {
  const { data, error } = await getSupabaseClient().auth.getSession()
  if (error) throw error
  if (!data.session) return null
  startProviderKeySync()
  return { identity: identityFromUser(data.session.user), online: navigator.onLine }
}

export async function restoreAuthSession(
  options: RestoreAuthSessionOptions = {}
): Promise<RestoredAuthSession | null> {
  if (!restoreSessionRequest) {
    const request = runRestoreAuthSession().finally(() => {
      if (restoreSessionRequest === request) restoreSessionRequest = null
    })
    restoreSessionRequest = request
  }
  const restored = await restoreSessionRequest
  if (restored?.online && options.waitForProviderKeySync !== false) {
    await waitForProviderKeySync()
  }
  return restored
}

export async function clearAuthSession(options: { remote?: boolean } = {}): Promise<void> {
  const { clearCachedHomeDashboard } = await import('../home-dashboard-cache')
  clearCachedHomeDashboard()
  const { clearCloudMemoryCache } = await import('../cloud-library/cache')
  clearCloudMemoryCache()
  if (options.remote !== false) {
    // A deliberate sign-out must revoke the session at Supabase as well as on
    // this device. Keeping the default local-only leaves a valid refresh token
    // on the server until it expires.
    try { await getSupabaseClient().auth.signOut({ scope: 'global' }) } catch {}
  }
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(browserStorageKey('auth'))
  }

}

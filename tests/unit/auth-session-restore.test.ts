import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
  syncCloudProviderApiKeysToDevice: vi.fn(async () => []),
}))

vi.mock('../../app/composables/auth/client', () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: mocks.getSession,
      signOut: mocks.signOut,
    },
  }),
}))
vi.mock('../../app/composables/ai/cloud-provider-keys', () => ({
  syncCloudProviderApiKeysToDevice: mocks.syncCloudProviderApiKeysToDevice,
}))

import { restoreAuthSession, waitForProviderKeySync } from '../../app/composables/auth/session'

const refreshedSession = {
  access_token: 'new-access',
  refresh_token: 'new-refresh',
  expires_at: 2,
  user: { id: 'user-1', email: 'teacher@example.com', user_metadata: {} },
}

beforeEach(() => {
  mocks.getSession.mockReset()
  mocks.signOut.mockReset()
  mocks.syncCloudProviderApiKeysToDevice.mockReset()
  mocks.syncCloudProviderApiKeysToDevice.mockResolvedValue([])
  vi.stubGlobal('navigator', { onLine: true })
})

describe('Supabase session restoration', () => {
  it('revokes the server session for a deliberate sign-out', async () => {
    const { clearAuthSession } = await import('../../app/composables/auth/session')

    await clearAuthSession()

    expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'global' })
  })

  it('shares one refresh across simultaneous startup callers', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: refreshedSession }, error: null })

    const results = await Promise.all([
      restoreAuthSession(),
      restoreAuthSession(),
      restoreAuthSession(),
    ])

    expect(mocks.getSession).toHaveBeenCalledTimes(1)
    expect(mocks.syncCloudProviderApiKeysToDevice).toHaveBeenCalledTimes(1)
    expect(results.every((result) => result?.online)).toBe(true)
  })

  it('can report account connectivity before cloud provider keys finish syncing', async () => {
    let finishProviderKeySync: (() => void) | undefined
    mocks.getSession.mockResolvedValue({ data: { session: refreshedSession }, error: null })
    mocks.syncCloudProviderApiKeysToDevice.mockImplementation(() => new Promise<void>((resolve) => {
      finishProviderKeySync = resolve
    }).then(() => []))

    await expect(restoreAuthSession({ waitForProviderKeySync: false })).resolves.toMatchObject({
      online: true,
      identity: { id: 'user-1' },
    })
    await vi.waitFor(() => expect(finishProviderKeySync).toBeTypeOf('function'))

    finishProviderKeySync?.()
    await waitForProviderKeySync()
  })

  it('returns null for signed-out browsers', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
    await expect(restoreAuthSession()).resolves.toBeNull()
  })

  it('reports offline status for a cached browser session', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    mocks.getSession.mockResolvedValue({ data: { session: refreshedSession }, error: null })
    await expect(restoreAuthSession()).resolves.toMatchObject({ online: false, identity: { id: 'user-1' } })
  })
})

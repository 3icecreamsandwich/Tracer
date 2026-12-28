import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  profileGet: vi.fn(),
  settingsGet: vi.fn(),
  useTracerDb: vi.fn(),
}))
vi.mock('../../app/composables/db', () => ({
  useTracerDb: mocks.useTracerDb,
  createProfileRepo: () => ({ get: mocks.profileGet }),
  createSettingsRepo: () => ({ get: mocks.settingsGet }),
}))
import { loadSettingsPageData } from '../../app/composables/settings-page-data'

beforeEach(() => {
  vi.resetAllMocks()
  mocks.useTracerDb.mockResolvedValue({})
})

it('starts both local reads concurrently', async () => {
  let finishProfile!: (value: unknown) => void
  mocks.profileGet.mockReturnValue(new Promise(resolve => { finishProfile = resolve }))
  mocks.settingsGet.mockResolvedValue({ darkMode: true })
  const request = loadSettingsPageData()
  await vi.waitFor(() => {
    expect(mocks.profileGet).toHaveBeenCalledTimes(1)
    expect(mocks.settingsGet).toHaveBeenCalledTimes(1)
  })
  finishProfile({ id: 'profile' })
  await expect(request).resolves.toMatchObject({
    profile: { id: 'profile' },
    settings: { darkMode: true },
  })
})

it('reads fresh settings on each visit and preserves failures', async () => {
  mocks.profileGet.mockResolvedValue(null)
  mocks.settingsGet.mockResolvedValueOnce({ darkMode: false }).mockResolvedValueOnce({ darkMode: true })
  expect((await loadSettingsPageData()).settings).toEqual({ darkMode: false })
  expect((await loadSettingsPageData()).settings).toEqual({ darkMode: true })
  mocks.settingsGet.mockRejectedValueOnce(new Error('settings unavailable'))
  await expect(loadSettingsPageData()).rejects.toThrow('settings unavailable')
})


it('publishes usable local settings', async () => {
  mocks.profileGet.mockResolvedValue({ id: 'profile' })
  mocks.settingsGet.mockResolvedValue({ smartReviewEnabled: true })
  const ready = vi.fn()
  const request = loadSettingsPageData(ready)
  await vi.waitFor(() => expect(ready).toHaveBeenCalledWith(expect.objectContaining({
    profile: { id: 'profile' }, settings: { smartReviewEnabled: true },
  })))
  await request
})

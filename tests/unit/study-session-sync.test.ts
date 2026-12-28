import { expect, it, vi } from 'vitest'
import { listStudySessions, recordStudySession } from '../../app/composables/study-insights'

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  execute: vi.fn(),
  download: vi.fn(),
  upsert: vi.fn().mockResolvedValue({ error: null }),
}))
vi.mock('../../app/composables/db', () => ({ useTracerDb: async () => mocks }))
vi.mock('../../app/composables/study-streak', () => ({
  activeStudySecondsSince: () => 10,
  syncStudyTime: vi.fn(),
}))
vi.mock('../../app/composables/auth/client', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'owner' } } } }) },
    from: () => ({
      upsert: mocks.upsert,
      select: () => ({ eq: () => ({ gte: mocks.download }) }),
    }),
  }),
}))

it('uploads only missing sessions and skips history downloads when recording', async () => {
  const now = new Date().toISOString()
  const row = { id: 'synced', ended_at: now, set_id: 'set', mode: 'practice' }
  mocks.select.mockResolvedValue([row, { ...row, id: 'offline' }])
  mocks.download.mockResolvedValue({ data: [row, { ...row, id: 'remote' }] })
  expect(await listStudySessions()).toHaveLength(3)
  expect(mocks.upsert).toHaveBeenCalledWith(
    [expect.objectContaining({ id: 'offline', user_id: 'owner' })],
    { onConflict: 'user_id,id', ignoreDuplicates: true },
  )
  mocks.download.mockResolvedValue({ data: [row, { ...row, id: 'offline' }] })
  await listStudySessions()
  expect(mocks.upsert).toHaveBeenCalledTimes(1)
  await recordStudySession({ setId: 'set', mode: 'practice', startedAt: now, attempted: 1, correct: 1 })
  await vi.waitFor(() => expect(mocks.upsert).toHaveBeenCalledTimes(2))
  expect(mocks.download).toHaveBeenCalledTimes(2)
})

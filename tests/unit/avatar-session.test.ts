import { expect, it, vi } from 'vitest'

const profiles = new Map<string, string>()
let userId = 'alice'
vi.mock('../../app/composables/auth/client', () => ({
  getSupabaseClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: userId } } } }) },
    from(table: string) {
      expect(table).toBe('profiles')
      return {
        update: ({ avatar_path }: { avatar_path: string }) => ({
          eq: (key: string, id: string) => ({
            select: () => ({
              single() {
                expect(key).toBe('id')
                profiles.set(id, avatar_path)
                return { error: null }
              },
            }),
          }),
        }),
        select: () => ({
          eq: (_: string, id: string) => ({
            maybeSingle: () => ({ data: { avatar_path: profiles.get(id) ?? null, display_name: id } }),
          }),
        }),
      }
    },
  }),
}))

it('restores the saved profile choice in a fresh session and isolates users', async () => {
  const first = await import('../../app/composables/avatars')
  await first.saveAvatar('dicebear:7:3')
  expect(profiles.get('alice')).toBe('dicebear:7:3')
  vi.resetModules()
  const second = await import('../../app/composables/avatars')
  expect(second.accountAvatar.value).toBeNull()
  await second.refreshAvatar()
  expect(second.accountAvatar.value).toBe('dicebear:7:3')
  userId = 'bob'
  await second.refreshAvatar()
  expect(second.accountAvatar.value).toBeNull()
})

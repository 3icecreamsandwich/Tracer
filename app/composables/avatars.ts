import { ref } from 'vue'
import { getSupabaseClient } from './auth/client'

export const accountAvatar = ref<string | null>(null)
export const accountName = ref('')
let owner: string | undefined
let revision = 0

export async function refreshAvatar() {
  const request = ++revision
  const client = getSupabaseClient()
  const { data: { session } } = await client.auth.getSession()
  if (request !== revision) return
  if (owner !== session?.user.id) {
    owner = session?.user.id
    accountAvatar.value = null
    accountName.value = ''
  }
  if (!session) return
  const { data } = await client.from('profiles').select('avatar_path,display_name')
    .eq('id', session.user.id).maybeSingle()
  if (data && request === revision) {
    accountAvatar.value = data.avatar_path
    accountName.value = data.display_name
  }
}

export async function saveAvatar(path: string) {
  const client = getSupabaseClient()
  const { data: { session } } = await client.auth.getSession()
  if (!session) throw new Error('Sign in required')
  const { error } = await client.from('profiles').update({ avatar_path: path })
    .eq('id', session.user.id).select('id').single()
  if (error) throw error
  owner = session.user.id
  revision++
  accountAvatar.value = path
}

// Collect cards rendered together into one request per list.
type Callback = (path: string | null) => void
const queues = { student: new Map<string, Callback[]>(), publisher: new Map<string, Callback[]>() }
export function lookupAvatar(kind: keyof typeof queues, id: string, callback: Callback) {
  const queue = queues[kind]
  if (!queue.size) queueMicrotask(async () => {
    const batch = new Map(queue)
    queue.clear()
    const ids = [...batch.keys()]
    try {
      const client = getSupabaseClient()
      const { data } = kind === 'student'
        ? await client.from('profiles').select('id,avatar_path').in('id', ids)
        : await client.rpc('published_set_avatars', { set_ids: ids })
      for (const row of data ?? []) {
        batch.get(row.id)?.forEach(apply => apply(row.avatar_path))
      }
    } catch {
      // Initials remain available offline.
    }
  })
  queue.set(id, [...queue.get(id) ?? [], callback])
}

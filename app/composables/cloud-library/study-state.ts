import type { DbClient } from '../db/types'
import { authenticatedLibrary, libraryOwner } from './client'

const kinds = ['flashcard_progress', 'practice_progress', 'chats'] as const
type Kind = typeof kinds[number]
type Client = Awaited<ReturnType<typeof authenticatedLibrary>>
const imports = new WeakMap<DbClient, Map<string, Promise<void>>>()

async function upload(client: Client, account: string, kind: Kind, rows: object[]) {
  const { error } = await client.rpc('save_private_study_state', {
    account, items: rows.map(payload => ({ kind, payload }))
  })
  if (error) throw error
}

async function importDevice(db: DbClient, client: Client, account: string) {

  await db.execute('CREATE TABLE IF NOT EXISTS study_import_receipts (account TEXT PRIMARY KEY)')
  const receipts = await db.select('SELECT account FROM study_import_receipts WHERE account = ?', [account])
  if (receipts.length) return
  for (const kind of kinds) {
    const rows = await db.select<Record<string, unknown>>(`SELECT * FROM ${kind}`)
    for (let index = 0; index < rows.length; index += 25) {
      await upload(client, account, kind, rows.slice(index, index + 25))
    }
  }
  await db.execute('INSERT OR IGNORE INTO study_import_receipts(account) VALUES (?)', [account])
}

async function studyClient(db: DbClient) {
  const account = await libraryOwner(db)
  const client = await authenticatedLibrary(account)
  const pending = imports.get(db) ?? new Map<string, Promise<void>>()
  imports.set(db, pending)
  if (!pending.has(account)) {
    pending.set(account, importDevice(db, client, account).catch(error => {
      pending.delete(account)
      throw error
    }))
  }
  await pending.get(account)
  return { account, client }
}

export async function resetStudyProgress(db: DbClient, setId: string) {
  const { account, client } = await studyClient(db)
  const payload = { set_id: setId, reset: true, updated_at: new Date().toISOString() }
  const { error } = await client.rpc('save_private_study_state', {
    account, items: ['flashcard_progress', 'practice_progress'].map(kind => ({ kind, payload }))
  })
  if (error) throw error
}

export async function studyState(db: DbClient, kind: Kind) {
  const { account, client } = await studyClient(db)
  function active() {
    return client.from('private_study_state').select('payload,last_opened_at')
      .eq('owner_id', account).eq('kind', kind).eq('deleted', false)
  }
  return {
    async get<T>(id: string): Promise<T | null> {
      const { data, error } = await active().eq('id', id).maybeSingle()
      if (error) throw error
      if (!data || data.payload.reset) return null
      return { ...data.payload, last_opened_at: data.last_opened_at } as T
    },
    async list<T>(setId: string): Promise<T[]> {
      const { data, error } = await active().eq('set_id', setId).order('last_opened_at', { ascending: false })
      if (error) throw error
      return data.map(row => ({ ...row.payload, last_opened_at: row.last_opened_at }))
    },
    save(payload: object) {
      return upload(client, account, kind, [payload])
    },
    async changeChat(id: string, changes: { last_opened_at: string } | { deleted: true; payload: object }) {
      const { error } = await client.from('private_study_state').update(changes)
        .eq('owner_id', account).eq('kind', 'chats').eq('id', id).eq('deleted', false)
      if (error) throw error
    }
  }
}

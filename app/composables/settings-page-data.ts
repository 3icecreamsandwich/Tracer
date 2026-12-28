import { createProfileRepo, createSettingsRepo, useTracerDb } from './db'

type LocalSettingsData = {
  db: Awaited<ReturnType<typeof useTracerDb>>
  profile: Awaited<ReturnType<ReturnType<typeof createProfileRepo>["get"]>>
  settings: Awaited<ReturnType<ReturnType<typeof createSettingsRepo>["get"]>>
}

export async function loadSettingsPageData(onLocalReady?: (data: LocalSettingsData) => void) {
  const db = await useTracerDb()
  const [profile, settings] = await Promise.all([
    createProfileRepo(db).get(),
    createSettingsRepo(db).get(),
  ])
  const local = { db, profile, settings }
  onLocalReady?.(local)
  return local
}

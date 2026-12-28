import { openBrowserDb } from './browser'

export const useTracerDb = openBrowserDb
export const reopenTracerDb = openBrowserDb

export async function closeTracerDb(): Promise<void> {
  await (await openBrowserDb()).close()
}

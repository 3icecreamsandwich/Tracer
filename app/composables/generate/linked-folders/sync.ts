import { createLinkedFoldersRepo, useTracerDb, type Uuid } from '../../db'
import { deleteBrowserLinkedFolderHandle } from './browser'

export { syncBrowserLinkedFolder as syncLinkedFolder } from './browser'
export const LINKED_FOLDER_STATUS_EVENT = 'tracer:linked-folder-status'

export async function unlinkFolder(setId: Uuid) {
  await deleteBrowserLinkedFolderHandle(setId)
  await createLinkedFoldersRepo(await useTracerDb()).delete(setId)
  window.dispatchEvent(new CustomEvent(LINKED_FOLDER_STATUS_EVENT, { detail: { setId, linkedFolder: null } }))
}

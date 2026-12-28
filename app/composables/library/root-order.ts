import type { Ref } from "vue"
import { createFoldersRepo, useTracerDb } from "../db"
import type { SetFolder, Uuid } from "../db/types"
import type { HomeDashboardItem } from "../home-dashboard-cache"
import { isWebPreviewRuntime } from "../platform/web"

export type HomeOrderEntry = {
  kind: "folder" | "set"
  id: Uuid
  sortOrder: number
}

export type RootEntryKey = Pick<HomeOrderEntry, "kind" | "id">

export type RootDropTarget = {
  anchor: RootEntryKey | null
  placement: "before" | "after"
}

export function rootKeyEquals(left: RootEntryKey | null, right: RootEntryKey) {
  return left?.kind === right.kind && left.id === right.id
}

export function createLibraryRootOrder(
  items: Readonly<Ref<HomeDashboardItem[]>>,
  folders: Readonly<Ref<SetFolder[]>>,
  homeOrder: Ref<HomeOrderEntry[]>,
) {
  function rootEntryPosition(kind: "folder" | "set", id: Uuid) {
    const storedIndex = homeOrder.value.findIndex(
      (entry) => entry.kind === kind && entry.id === id,
    )
    if (storedIndex >= 0) return storedIndex
    if (kind === "folder")
      return -2000 + folders.value.findIndex((folder) => folder.id === id)
    const setIndex = items.value.findIndex(
      (item) => item.kind === "set" && item.id === id,
    )
    return -1000 + Math.max(0, setIndex)
  }

  function orderedRootKeys() {
    const keys: RootEntryKey[] = [
      ...folders.value.map((folder) => ({
        kind: "folder" as const,
        id: folder.id,
      })),
      ...items.value
        .filter((item) => item.kind === "set" && item.folderId === null)
        .map((item) => ({ kind: "set" as const, id: item.id })),
    ]
    return keys.sort(
      (left, right) =>
        rootEntryPosition(left.kind, left.id) -
        rootEntryPosition(right.kind, right.id),
    )
  }

  function reorderedRootKeys(
    dragged: RootEntryKey[],
    target: RootDropTarget | null,
  ) {
    const draggedIds = new Set(
      dragged.map((entry) => `${entry.kind}:${entry.id}`),
    )
    if (
      target?.anchor &&
      draggedIds.has(`${target.anchor.kind}:${target.anchor.id}`)
    ) {
      return orderedRootKeys()
    }
    const next = orderedRootKeys().filter(
      (entry) => !draggedIds.has(`${entry.kind}:${entry.id}`),
    )
    if (!target?.anchor) return [...next, ...dragged]
    const anchorIndex = next.findIndex((entry) =>
      rootKeyEquals(entry, target.anchor as RootEntryKey),
    )
    const insertAt =
      anchorIndex < 0
        ? next.length
        : anchorIndex + (target.placement === "after" ? 1 : 0)
    next.splice(insertAt, 0, ...dragged)
    return next
  }

  async function persistHomeOrder(keys: RootEntryKey[]) {
    homeOrder.value = keys.map((entry, sortOrder) => ({ ...entry, sortOrder }))
    if (isWebPreviewRuntime()) return
    const db = await useTracerDb()
    await createFoldersRepo(db).reorderHome(keys)
  }

  return { rootEntryPosition, orderedRootKeys, reorderedRootKeys, persistHomeOrder }
}

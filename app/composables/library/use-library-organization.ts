import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, type Ref } from "vue"
import { createFoldersRepo, useTracerDb } from "../db"
import type { SetFolder, Uuid } from "../db/types"
import { createLibraryRootOrder, rootKeyEquals, type HomeOrderEntry, type RootDropTarget, type RootEntryKey } from "./root-order"
import type { HomeDashboardItem } from "../home-dashboard-cache"
import { useAppLanguage } from "../language"
import { appUrl, isWebPreviewRuntime } from "../platform/web"
import {
  assignHomeItemsToFolder,
  homeItemSetId,
  selectedSetsAfterPlainClick,
  toggleSelectedSet,
  visibleSetRange,
} from "../home/set-organization"

type HomeListItem = HomeDashboardItem

type LibraryOrganizationOptions = {
  items: Ref<HomeListItem[]>
  folders: Ref<SetFolder[]>
  homeOrder: Ref<HomeOrderEntry[]>
  busy: Readonly<Ref<boolean>>
  loadError: Ref<string | null>
  reload: () => Promise<void>
  cache: () => void
}

export function useLibraryOrganization({
  items, folders, homeOrder, busy, loadError, reload, cache,
}: LibraryOrganizationOptions) {
  const router = useRouter()
  const route = useRoute()
  const { t } = useAppLanguage()
  const { rootEntryPosition, orderedRootKeys, reorderedRootKeys, persistHomeOrder } =
    createLibraryRootOrder(items, folders, homeOrder)
  type LibraryKind = "set" | "study-guide" | "class"

  const isClassesPage = computed(() => route.path === "/classes")
  const dragView = ref<{ folderId: Uuid | null } | null>(null)
  const isFolderPage = computed(() =>
    dragView.value
      ? !!dragView.value.folderId
      : route.path.startsWith("/folder/"),
  )
  const activeFolderId = computed(() =>
    dragView.value
      ? dragView.value.folderId
      : route.path.startsWith("/folder/") && typeof route.params.id === "string"
        ? (route.params.id as Uuid)
        : null,
  )
  let dragOriginFolderId: Uuid | null = null
  let dragOriginalUrl = ""
  let navigationTimer: ReturnType<typeof setTimeout> | null = null
  let navigationTarget: string | null = null
  function clearDragNavigation() {
    if (navigationTimer) clearTimeout(navigationTimer)
    navigationTimer = null
    navigationTarget = null
  }
  function scheduleDragNavigation(target: Uuid | null, delay: number) {
    const key = target ?? "root"
    if (navigationTarget === key) return
    clearDragNavigation()
    navigationTarget = key
    navigationTimer = setTimeout(() => {
      if (!dragState.active) return
      dragView.value = { folderId: target }
      dragState.dropFolderId = target
      dragState.overRoot = !target
      rootDropTarget.value = null
      const path = target ? `/folder/${encodeURIComponent(target)}` : "/library"
      const query =
        activeLibraryKind.value === "study-guide" ? "?kind=study-guide" : ""
      window.history.replaceState(
        window.history.state,
        "",
        appUrl(`${path}${query}`),
      )
    }, delay)
  }
  const activeFolder = computed(
    () =>
      folders.value.find((folder) => folder.id === activeFolderId.value) ?? null,
  )
  const viewportWidth = ref(0)
  const viewportHeight = ref(0)
  const dragCountStyle = computed(() => ({
    left: `${Math.max(8, Math.min(dragState.x + 16, viewportWidth.value - 70))}px`,
    top: `${Math.max(8, Math.min(dragState.y + 16, viewportHeight.value - 48))}px`,
  }))
  const activeLibraryKind = ref<LibraryKind>(
    isClassesPage.value
      ? "class"
      : route.query.kind === "study-guide"
        ? "study-guide"
        : "set",
  )
  watch(
    isClassesPage,
    (value) => {
      activeLibraryKind.value = value
        ? "class"
        : route.query.kind === "study-guide"
          ? "study-guide"
          : "set"
    },
    { immediate: true },
  )
  const libraryTabs: Array<{ value: LibraryKind; label: string }> = [
    { value: "set", label: "home.flashcards" },
    { value: "study-guide", label: "home.studyGuides" },
  ]
  const selectedSetIds = ref(new Set<Uuid>())
  const selectedFolderId = ref<Uuid | null>(null)
  const folderDragId = ref<Uuid | null>(null)
  const selectionAnchorId = ref<Uuid | null>(null)
  const editingFolderId = ref<Uuid | null>(null)
  const folderNameDraft = ref("")
  const folderRenameBusy = ref(false)
  const folderInputRefs = new Map<Uuid, HTMLInputElement>()

  const dragState = reactive<{
    active: boolean
    x: number
    y: number
    setIds: Uuid[]
    dropFolderId: Uuid | null
    overRoot: boolean
  }>({
    active: false,
    x: 0,
    y: 0,
    setIds: [],
    dropFolderId: null,
    overRoot: false,
  })

  type PointerCandidate = {
    setId: Uuid
    pointerId: number
    startX: number
    startY: number
  }

  type FolderPointerCandidate = {
    folderId: Uuid
    pointerId: number
    startX: number
    startY: number
  }

  let pointerCandidate: PointerCandidate | null = null
  let folderPointerCandidate: FolderPointerCandidate | null = null
  const rootDropTarget = ref<RootDropTarget | null>(null)
  let suppressNextFolderClickId: Uuid | null = null
  let suppressNextSetClickId: Uuid | null = null

  const query = computed(() =>
    typeof route.query.q === "string" ? route.query.q : "",
  )
  const normalizedQuery = computed(() => query.value.trim().toLowerCase())

  const rootItems = computed(() => {
    return activeFolderId.value
      ? itemsForFolder(activeFolderId.value)
      : items.value.filter(
          (item) =>
            item.kind === activeLibraryKind.value &&
            item.folderId === null &&
            itemMatchesQuery(item),
        )
  })

  // Keep all library tabs sized like their flashcard counterparts.
  const denseLibrary = computed(
    () =>
      items.value.filter((item) => item.kind === "set" && itemMatchesQuery(item))
        .length >= 4,
  )

  const visibleFolders = computed(() => {
    if (isFolderPage.value || activeLibraryKind.value === "class") return []
    const q = normalizedQuery.value
    if (!q) return folders.value
    return folders.value.filter((folder) => {
      if (folder.id === editingFolderId.value) return true
      if (folder.name.toLowerCase().includes(q)) return true
      return items.value.some(
        (item) => item.folderId === folder.id && itemMatchesQuery(item),
      )
    })
  })

  function rootDropIndicator(kind: "folder" | "set", id: Uuid) {
    if (!rootDropTarget.value?.anchor) return null
    return rootKeyEquals(rootDropTarget.value.anchor, { kind, id })
      ? rootDropTarget.value.placement
      : null
  }

  const visibleSetIds = computed(() => {
    if (isFolderPage.value) return rootItems.value.map(homeItemSetId)
    const rootEntries = [
      ...visibleFolders.value.map((folder) => ({
        kind: "folder" as const,
        id: folder.id,
        item: null as HomeListItem | null,
      })),
      ...rootItems.value.map((item) => ({
        kind: "set" as const,
        id: homeItemSetId(item),
        item,
      })),
    ].sort(
      (left, right) =>
        rootEntryPosition(left.kind, left.id) -
        rootEntryPosition(right.kind, right.id),
    )

    return rootEntries
      .filter((entry) => entry.kind === "set" && entry.item)
      .map((entry) => homeItemSetId(entry.item!))
  })

  function itemMatchesQuery(item: HomeListItem) {
    const q = normalizedQuery.value
    if (!q) return true
    const matchesOwnText =
      item.title.toLowerCase().includes(q) ||
      (item.subtitle ?? "").toLowerCase().includes(q)
    if (matchesOwnText || item.kind === "set" || !item.setId)
      return matchesOwnText
    const linkedSet = items.value.find(
      (candidate) => candidate.kind === "set" && candidate.id === item.setId,
    )
    return Boolean(
      linkedSet?.title.toLowerCase().includes(q) ||
      (linkedSet?.subtitle ?? "").toLowerCase().includes(q),
    )
  }

  function itemsForFolder(folderId: Uuid) {
    const folder = folders.value.find((candidate) => candidate.id === folderId)
    const folderMatches =
      !!normalizedQuery.value &&
      folder?.name.toLowerCase().includes(normalizedQuery.value)
    return items.value.filter(
      (item) =>
        item.kind === activeLibraryKind.value &&
        item.folderId === folderId &&
        (folderMatches || itemMatchesQuery(item)),
    )
  }

  function itemKey(item: HomeListItem) {
    return `${item.kind}:${item.id}`
  }

  function itemTo(item: HomeListItem) {
    if (item.kind === "set") return `/set/${item.id}`
    return `/study-guide/${item.setId ?? item.id}`
  }

  function newUuid() {
    const randomUuid = globalThis.crypto?.randomUUID
    if (typeof randomUuid === "function")
      return randomUuid.call(globalThis.crypto) as Uuid
    return `${Date.now()}-${Math.random().toString(16).slice(2)}` as Uuid
  }

  function onFolderRowClick(folderId: Uuid, event: MouseEvent) {
    if (suppressNextFolderClickId === folderId && event.detail !== 0) return
    const target = event.target
    if (!(target instanceof Element) || target.closest("input, a")) return
    const button = target.closest("button")
    if (button && !button.hasAttribute("data-folder-toggle")) return
    clearSetSelection()
    void router.push({
      path: `/folder/${folderId}`,
      query:
        activeLibraryKind.value === "study-guide" ? { kind: "study-guide" } : {},
    })
  }

  function setFolderInputRef(folderId: Uuid, element: unknown) {
    const input =
      element instanceof HTMLInputElement
        ? element
        : (element as { inputRef?: HTMLInputElement } | null)?.inputRef
    if (input instanceof HTMLInputElement) {
      folderInputRefs.set(folderId, input)
    }
  }

  async function beginFolderRename(folder: SetFolder) {
    if (folderRenameBusy.value) return
    selectedFolderId.value = folder.id
    selectedSetIds.value = new Set()
    editingFolderId.value = folder.id
    folderNameDraft.value = folder.name
    await nextTick()
    const input = folderInputRefs.get(folder.id)
    input?.focus()
    input?.select()
  }

  async function commitFolderRename(folder: SetFolder) {
    if (editingFolderId.value !== folder.id || folderRenameBusy.value) return
    const nextName = folderNameDraft.value.trim() || folder.name
    editingFolderId.value = null
    folderNameDraft.value = ""
    if (nextName === folder.name) return

    folderRenameBusy.value = true
    loadError.value = null
    try {
      const db = await useTracerDb()
      const updated = await createFoldersRepo(db).rename(folder.id, nextName)
      folders.value = folders.value.map((candidate) =>
        candidate.id === updated.id ? updated : candidate,
      )
    } catch {
      loadError.value = t("home.folderRenameFailed")
    } finally {
      folderRenameBusy.value = false
    }
  }

  function cancelFolderRename(folder: SetFolder) {
    if (editingFolderId.value !== folder.id) return
    folderNameDraft.value = folder.name
    editingFolderId.value = null
  }

  async function addFolder() {
    if (busy.value || isWebPreviewRuntime()) return
    loadError.value = null
    try {
      const db = await useTracerDb()
      const folder = await createFoldersRepo(db).create({
        id: newUuid(),
        name: t("home.untitledFolder"),
      })
      folders.value = [folder, ...folders.value]
      await persistHomeOrder(orderedRootKeys())
      selectedFolderId.value = folder.id
      await beginFolderRename(folder)
    } catch {
      loadError.value = t("home.folderCreateFailed")
    }
  }

  function onFolderPointerDown(folderId: Uuid, event: PointerEvent) {
    if (
      event.button !== 0 ||
      !event.isPrimary ||
      editingFolderId.value === folderId
    )
      return
    const target = event.target
    if (!(target instanceof Element) || target.closest('input, a, .folder-card__tools')) return
    folderPointerCandidate = {
      folderId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    }
  }

  function rootHitAt(clientX: number, clientY: number) {
    const hit = document
      .elementsFromPoint(clientX, clientY)
      .map((element) => element.closest<HTMLElement>("[data-root-entry-hit]"))
      .find(Boolean)
    const entry = hit?.closest<HTMLElement>(
      "[data-root-entry-kind][data-root-entry-id]",
    )
    const kind = entry?.dataset.rootEntryKind
    const id = entry?.dataset.rootEntryId as Uuid | undefined
    if (!hit || !id || (kind !== "folder" && kind !== "set")) return null
    const rect = hit.getBoundingClientRect()
    return {
      key: { kind, id } as RootEntryKey,
      placement:
        clientY < rect.top + rect.height / 2
          ? ("before" as const)
          : ("after" as const),
      edgeRatio: rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5,
    }
  }

  function updateFolderReorderTarget(clientX: number, clientY: number) {
    const hit = rootHitAt(clientX, clientY)
    if (hit) {
      rootDropTarget.value = { anchor: hit.key, placement: hit.placement }
      return
    }
    const overRoot = document
      .elementsFromPoint(clientX, clientY)
      .some((element) => element.closest("[data-root-drop-zone]") !== null)
    rootDropTarget.value = overRoot ? { anchor: null, placement: "after" } : null
  }

  async function reorderRootEntry(
    dragged: RootEntryKey,
    target: RootDropTarget | null,
  ) {
    if (target?.anchor && rootKeyEquals(target.anchor, dragged)) return
    try {
      await persistHomeOrder(reorderedRootKeys([dragged], target))
    } catch {
      loadError.value = "Failed to reorder the home library."
      await reload()
    }
  }

  async function deleteFolder(folder: SetFolder) {
    loadError.value = null
    try {
      const db = await useTracerDb()
      const foldersRepo = createFoldersRepo(db)
      await foldersRepo.delete(folder.id)
      folders.value = folders.value.filter(
        (candidate) => candidate.id !== folder.id,
      )
      items.value = items.value.map((item) =>
        item.folderId === folder.id ? { ...item, folderId: null } : item,
      )
      if (selectedFolderId.value === folder.id) selectedFolderId.value = null
      const nextOrder = orderedRootKeys()
      homeOrder.value = nextOrder.map((entry, sortOrder) => ({
        ...entry,
        sortOrder,
      }))
      cache()
      // The folder deletion is already complete. A failed order rewrite should
      // not bring the deleted folder back or report the deletion itself as failed.
      await foldersRepo.reorderHome(nextOrder).catch(() => undefined)
    } catch {
      loadError.value = "Failed to delete folder."
    }
  }

  function replaceSelectedSets(next: Set<Uuid>) {
    selectedSetIds.value = next
    selectedFolderId.value = null
  }

  function clearSetSelection() {
    selectedSetIds.value = new Set()
    selectionAnchorId.value = null
  }

  function selectSetRange(setId: Uuid) {
    const anchorIsVisible = selectionAnchorId.value
      ? visibleSetIds.value.includes(selectionAnchorId.value)
      : false
    const range = visibleSetRange(
      visibleSetIds.value,
      selectionAnchorId.value,
      setId,
    )
    replaceSelectedSets(new Set(range))
    if (!anchorIsVisible) selectionAnchorId.value = setId
  }

  function toggleSetSelection(setId: Uuid) {
    const nextSelection = toggleSelectedSet([...selectedSetIds.value], setId)
    replaceSelectedSets(new Set(nextSelection))
    if (nextSelection.length === 0) {
      selectionAnchorId.value = null
    } else if (nextSelection.includes(setId)) {
      selectionAnchorId.value = setId
    } else if (selectionAnchorId.value === setId) {
      selectionAnchorId.value = nextSelection[nextSelection.length - 1] ?? null
    }
  }

  function onItemClick(item: HomeListItem, event: MouseEvent) {
    const setId = homeItemSetId(item)
    selectedFolderId.value = null

    if (suppressNextSetClickId === setId) {
      suppressNextSetClickId = null
      return
    }

    if (event.shiftKey) {
      selectSetRange(setId)
      return
    }

    if (event.ctrlKey || event.metaKey) {
      toggleSetSelection(setId)
      return
    }

    const nextSelection = selectedSetsAfterPlainClick(
      [...selectedSetIds.value],
      setId,
    )
    if (nextSelection !== null) {
      replaceSelectedSets(new Set(nextSelection))
      if (nextSelection.length === 0) {
        selectionAnchorId.value = null
      } else if (selectionAnchorId.value === setId) {
        selectionAnchorId.value = nextSelection[nextSelection.length - 1] ?? null
      }
      return
    }

    void router.push(itemTo(item))
  }

  function onDocumentClick() {
    if (selectedSetIds.value.size > 0) clearSetSelection()
    selectedFolderId.value = null
  }

  function onWindowKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      resetDragState()
      clearSetSelection()
      selectedFolderId.value = null
    }
  }

  function onItemPointerDown(item: HomeListItem, event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    pointerCandidate = {
      setId: homeItemSetId(item),
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    }
    dragState.x = event.clientX
    dragState.y = event.clientY
  }

  function updateDropTarget(clientX: number, clientY: number) {
    if (isFolderPage.value) {
      const edge = clientX <= 52 || clientX >= window.innerWidth - 52
      dragState.dropFolderId = edge ? null : activeFolderId.value
      dragState.overRoot = edge
      rootDropTarget.value = null
      if (edge) scheduleDragNavigation(null, 300)
      else clearDragNavigation()
      return
    }
    const elements = document.elementsFromPoint(clientX, clientY)
    const rootHit = rootHitAt(clientX, clientY)
    const rootInsertion = rootHit?.key.kind === "set"
    if (rootInsertion) {
      clearDragNavigation()
      dragState.dropFolderId = null
      dragState.overRoot = true
      rootDropTarget.value = { anchor: rootHit.key, placement: rootHit.placement }
      return
    }

    for (const element of elements) {
      const folderTarget = element.closest<HTMLElement>("[data-folder-drop-id]")
      const folderId = folderTarget?.dataset.folderDropId as Uuid | undefined
      if (folderId && folders.value.some((folder) => folder.id === folderId)) {
        dragState.dropFolderId = folderId
        dragState.overRoot = false
        rootDropTarget.value = null
        scheduleDragNavigation(folderId, 1500)
        return
      }
    }

    clearDragNavigation()
    dragState.dropFolderId = null
    dragState.overRoot =
      (dragOriginFolderId !== null &&
        (clientX <= 52 || clientX >= window.innerWidth - 52)) ||
      elements.some(
        (element) => element.closest("[data-root-drop-zone]") !== null,
      )
    rootDropTarget.value = dragState.overRoot
      ? { anchor: null, placement: "after" }
      : null
  }

  function startPointerDrag(candidate: PointerCandidate) {
    if (!selectedSetIds.value.has(candidate.setId)) {
      replaceSelectedSets(new Set([candidate.setId]))
      selectionAnchorId.value = candidate.setId
    }
    dragOriginalUrl = window.location.href
    dragOriginFolderId = activeFolderId.value
    dragView.value = { folderId: activeFolderId.value }
    dragState.active = true
    document.documentElement.classList.add("library-dragging")
    dragState.setIds = [...selectedSetIds.value]
    selectedFolderId.value = null
    startDragAutoScroll()
  }

  let dragScrollFrame: number | null = null
  let dragScrollTime: number | null = null

  function stopDragAutoScroll() {
    if (dragScrollFrame !== null) window.cancelAnimationFrame(dragScrollFrame)
    dragScrollFrame = null
    dragScrollTime = null
  }

  function startDragAutoScroll() {
    if (dragScrollFrame !== null) return
    const tick = (now: number) => {
      dragScrollFrame = null
      if (!dragState.active) return
      const elapsed = Math.min(
        32,
        dragScrollTime === null ? 16 : now - dragScrollTime,
      )
      dragScrollTime = now
      const edge = Math.min(80, window.innerHeight / 4)
      const { x, y } = dragState
      const speed =
        y < edge
          ? -Math.min(1, (edge - y) / edge)
          : y > window.innerHeight - edge
            ? Math.min(1, (y - window.innerHeight + edge) / edge)
            : 0
      if (speed) {
        const before = window.scrollY
        window.scrollBy(0, (speed * 750 * elapsed) / 1000)
        if (window.scrollY !== before) updateDropTarget(x, y)
      }
      dragScrollFrame = window.requestAnimationFrame(tick)
    }
    dragScrollFrame = window.requestAnimationFrame(tick)
  }

  function onWindowPointerMove(event: PointerEvent) {
    const folderCandidate = folderPointerCandidate
    if (folderCandidate && event.pointerId === folderCandidate.pointerId) {
      const distance = Math.hypot(
        event.clientX - folderCandidate.startX,
        event.clientY - folderCandidate.startY,
      )
      if (!folderDragId.value && distance < 5) return
      folderDragId.value = folderCandidate.folderId
      event.preventDefault()
      updateFolderReorderTarget(event.clientX, event.clientY)
      return
    }

    const candidate = pointerCandidate
    if (!candidate || event.pointerId !== candidate.pointerId) return
    const distance = Math.hypot(
      event.clientX - candidate.startX,
      event.clientY - candidate.startY,
    )
    if (!dragState.active && distance < 6) return
    if (!dragState.active) startPointerDrag(candidate)

    event.preventDefault()
    dragState.x = event.clientX
    dragState.y = event.clientY
    updateDropTarget(event.clientX, event.clientY)
  }

  function resetDragState() {
    clearDragNavigation()
    if (dragOriginalUrl)
      window.history.replaceState(window.history.state, "", dragOriginalUrl)
    dragOriginalUrl = ""
    dragView.value = null
    document.documentElement.classList.remove("library-dragging")
    stopDragAutoScroll()
    dragState.active = false
    dragState.setIds = []
    dragState.dropFolderId = null
    dragState.overRoot = false
    rootDropTarget.value = null
    pointerCandidate = null
    folderPointerCandidate = null
    folderDragId.value = null
  }

  async function moveSelectedSets(
    setIds: Uuid[],
    folderId: Uuid | null,
    target: RootDropTarget | null = null,
  ) {
    if (setIds.length === 0) return
    loadError.value = null
    try {
      const db = await useTracerDb()
      const foldersRepo = createFoldersRepo(db)
      await foldersRepo.moveSets(setIds, folderId)
      items.value = assignHomeItemsToFolder(items.value, setIds, folderId)
      const movedKeys = setIds.map((id) => ({ kind: "set" as const, id }))
      const nextOrder = folderId
        ? orderedRootKeys().filter(
            (entry) =>
              !setIds.some((id) => entry.kind === "set" && entry.id === id),
          )
        : reorderedRootKeys(movedKeys, target)
      homeOrder.value = nextOrder.map((entry, sortOrder) => ({
        ...entry,
        sortOrder,
      }))
      await foldersRepo.reorderHome(nextOrder)
      replaceSelectedSets(new Set())
      selectionAnchorId.value = null
    } catch {
      loadError.value = t("home.folderMoveFailed")
    }
  }

  function onWindowPointerUp(event: PointerEvent) {
    const folderCandidate = folderPointerCandidate
    if (folderCandidate && event.pointerId === folderCandidate.pointerId) {
      const wasDragging = folderDragId.value === folderCandidate.folderId
      const target = rootDropTarget.value
      folderPointerCandidate = null
      folderDragId.value = null
      rootDropTarget.value = null
      if (!wasDragging) return
      suppressNextFolderClickId = folderCandidate.folderId
      window.setTimeout(() => { suppressNextFolderClickId = null }, 0)
      if (target)
        void reorderRootEntry(
          { kind: "folder", id: folderCandidate.folderId },
          target,
        )
      return
    }

    const candidate = pointerCandidate
    if (!candidate || event.pointerId !== candidate.pointerId) return
    const wasDragging = dragState.active
    if (wasDragging) updateDropTarget(event.clientX, event.clientY)
    const draggedSetIds = [...dragState.setIds]
    const dropFolderId = dragState.dropFolderId
    const overRoot = dragState.overRoot
    const rootTarget = rootDropTarget.value
    const viewedFolder =
      overRoot && isFolderPage.value ? null : (dragView.value?.folderId ?? null)
    const originalFolder = dragOriginFolderId
    if (wasDragging) {
      event.preventDefault()
      suppressNextSetClickId = candidate.setId
      window.setTimeout(() => {
        if (suppressNextSetClickId === candidate.setId) {
          suppressNextSetClickId = null
        }
      }, 0)
    }
    resetDragState()

    if (!wasDragging) return
    const destination = dropFolderId ?? (overRoot ? null : viewedFolder)
    if (dropFolderId || overRoot || viewedFolder !== originalFolder) {
      void (async () => {
        await moveSelectedSets(draggedSetIds, destination, rootTarget)
        if (viewedFolder !== originalFolder)
          await router.push({
            path: viewedFolder ? `/folder/${viewedFolder}` : "/library",
            query:
              activeLibraryKind.value === "study-guide"
                ? { kind: "study-guide" }
                : {},
          })
      })()
    }
  }

  function onWindowPointerCancel(event: PointerEvent) {
    if (
      folderPointerCandidate &&
      event.pointerId === folderPointerCandidate.pointerId
    ) {
      folderPointerCandidate = null
      folderDragId.value = null
      rootDropTarget.value = null
      return
    }
    if (!pointerCandidate || event.pointerId !== pointerCandidate.pointerId)
      return
    if (dragState.active) {
      const cancelledSetId = pointerCandidate.setId
      suppressNextSetClickId = cancelledSetId
      window.setTimeout(() => {
        if (suppressNextSetClickId === cancelledSetId) {
          suppressNextSetClickId = null
        }
      }, 0)
    }
    resetDragState()
  }

  onMounted(() => {
    viewportWidth.value = window.innerWidth
    viewportHeight.value = window.innerHeight
    window.addEventListener("resize", updateViewport)
    window.addEventListener("blur", resetDragState)
    document.addEventListener("click", onDocumentClick)
    window.addEventListener("pointermove", onWindowPointerMove, {
      passive: false,
    })
    window.addEventListener("pointerup", onWindowPointerUp)
    window.addEventListener("pointercancel", onWindowPointerCancel)
    window.addEventListener("keydown", onWindowKeyDown)
  })

  function updateViewport() {
    viewportWidth.value = window.innerWidth
    viewportHeight.value = window.innerHeight
  }

  onBeforeUnmount(() => {
    window.removeEventListener("resize", updateViewport)
    window.removeEventListener("blur", resetDragState)
    document.removeEventListener("click", onDocumentClick)
    window.removeEventListener("pointermove", onWindowPointerMove)
    window.removeEventListener("pointerup", onWindowPointerUp)
    window.removeEventListener("pointercancel", onWindowPointerCancel)
    window.removeEventListener("keydown", onWindowKeyDown)
    resetDragState()
  })

  return {
    activeFolder,
    activeLibraryKind,
    addFolder,
    beginFolderRename,
    cancelFolderRename,
    commitFolderRename,
    deleteFolder,
    denseLibrary,
    dragCountStyle,
    dragState,
    editingFolderId,
    folderDragId,
    folderNameDraft,
    isClassesPage,
    isFolderPage,
    itemKey,
    itemTo,
    libraryTabs,
    normalizedQuery,
    onFolderPointerDown,
    onFolderRowClick,
    onItemClick,
    onItemPointerDown,
    rootDropIndicator,
    rootEntryPosition,
    rootItems,
    selectedFolderId,
    selectedSetIds,
    setFolderInputRef,
    viewportWidth,
    visibleFolders,
  }
}

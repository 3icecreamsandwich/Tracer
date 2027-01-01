<template>
  <main class="tracer-content tracer-card-page library-content" :class="{ 'library-content--root': !isClassesPage && !isFolderPage }">
    <header class="library-header mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <NuxtLink
          v-if="isFolderPage"
          :to="
            activeLibraryKind === 'study-guide'
              ? '/library?kind=study-guide'
              : '/library'
          "
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Back to library"
          ><AppIcon name="arrow-left" :size="24"
        /></NuxtLink>
        <h1 class="tracer-page-title truncate">
          {{
            isFolderPage
              ? (activeFolder?.name ?? "Folder")
              : isClassesPage
                ? "Classes"
                : t("nav.library")
          }}
        </h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <template v-if="isClassesPage">
          <AppButton
            ui
            color="secondary"
            v-if="accountRole === 'teacher' || accountRole === 'super'"
            to="/teacher"
            ><MobileActionLabel icon="dashboard">Dashboard</MobileActionLabel></AppButton
          >
          <AppButton v-if="accountRole === 'super'" variant="white" @click="joinOpen = true">
            <MobileActionLabel icon="plus">{{ t("classroom.joinClass") }}</MobileActionLabel>
          </AppButton>
          <AppButton :disabled="busy || classroomBusy" @click="openJoinClass">
            <MobileActionLabel icon="join">{{ accountRole === 'super' ? "Join as teacher" : t("classroom.joinClass") }}</MobileActionLabel>
          </AppButton>
        </template>
        <template v-else-if="!isFolderPage"
          ><AppButton
            color="secondary"
            :disabled="busy || isWebPreviewRuntime()"
            @click="addFolder"
            ><AppIcon name="add-folder" /><span class="hidden md:inline">{{
              t("home.addFolder")
            }}</span
            ><span class="sr-only md:hidden">{{
              t("home.addFolder")
            }}</span></AppButton
          ><AppButton ui variant="solid" to="/create/basic" aria-label="Create"
            ><AppIcon name="plus" class="md:hidden" /><span
              class="hidden md:inline"
              >Create</span
            ></AppButton
          ></template
        >
      </div>
    </header>
    <HorizontalSwitcher
      v-if="!isClassesPage"
      label="Library type"
      class="library-tabs mb-5"
      :options="libraryTabs.map(tab => ({ ...tab, label: t(tab.label) }))"
      :selected="activeLibraryKind"
      @select="activeLibraryKind = $event"
    />
    <p v-if="loadError" role="alert" class="mb-4 text-error">
      {{ loadError }}
      <AppButton ui @click="loadHomeList">Retry</AppButton>
    </p>
    <LoadingSpinner v-if="busy || (isClassesPage && classroomBusy)" screen />
    <template v-else-if="isClassesPage">
      <p v-if="classroomError" role="alert" class="text-error">
        {{ classroomError }}
      </p>
      <SectionEmpty v-else-if="!classrooms.length" kind="people" :description="t('home.noClasses')" />
      <div v-else class="tracer-card-grid">
        <LibraryCard
          v-for="classroom in classrooms"
          :key="classroom.id"
          :title="classroom.name"
          :description="classroomSummary(classroom)"
          :author="classroom.canTeach ? ownerName : 'Teacher'"
          :to="
            classroom.canTeach
              ? `/teacher?class=${classroom.id}`
              : `/student/classes/${classroom.id}`
          "
        />
      </div>
    </template>
    <template v-else>
      <div v-if="isFolderPage && !activeFolder" class="library-empty">
        Folder not found.
      </div>
      <SectionEmpty v-else-if="!isFolderPage && !items.length && !folders.length" kind="cards" description="Your library is empty. Create a set to start studying.">
        <AppButton to="/create/basic">Create a set</AppButton>
      </SectionEmpty>
      <div
        v-else
        data-root-drop-zone
        class="tracer-card-grid"
        :class="{
          'library-drop-active':
            !isFolderPage && dragState.active && dragState.overRoot,
        }"
      >
        <ul v-if="visibleFolders.length" class="contents">
          <LibraryFolderCard
            v-for="folder in visibleFolders"
            :key="folder.id"
            v-model:folder-name-draft="folderNameDraft"
            :folder="folder"
            :preview-items="items.filter((item) => item.folderId === folder.id).slice(0, 3)"
            :order="rootEntryPosition('folder', folder.id)"
            :drop-indicator="rootDropIndicator('folder', folder.id)"
            :dragging="folderDragId === folder.id"
            :drop-target="dragState.dropFolderId === folder.id"
            :selected="selectedFolderId === folder.id"
            :editing="editingFolderId === folder.id"
            @folder-pointerdown="onFolderPointerDown(folder.id, $event)"
            @folder-click="onFolderRowClick(folder.id, $event)"
            @input-ref="setFolderInputRef(folder.id, $event)"
            @commit-rename="commitFolderRename(folder)"
            @cancel-rename="cancelFolderRename(folder)"
            @begin-rename="beginFolderRename(folder)"
            @delete-folder="deleteFolder(folder)"
          />
        </ul>
        <ul v-if="rootItems.length" class="contents">
          <HomeLibraryItem
            v-for="item in rootItems"
            :key="itemKey(item)"
            :item="item"
            :to="itemTo(item)"
            :selected="selectedSetIds.has(homeItemSetId(item))"
            :root-entry="!isFolderPage"
            :order="rootEntryPosition('set', item.setId ?? item.id)"
            :drop-indicator="rootDropIndicator('set', item.setId ?? item.id)"
            @item-click="onItemClick(item, $event)"
            @item-pointerdown="onItemPointerDown(item, $event)"
          />
        </ul>
        <div
          v-if="!isFolderPage && (dragState.active || folderDragId)"
          data-root-drop-zone
          class="library-empty library-root-drop"
          :style="{ order: 1000000 }"
        >
          {{ folderDragId ? "Move here" : "Move outside folders" }}
        </div>
        <SectionEmpty v-else-if="!rootItems.length && !visibleFolders.length && normalizedQuery" kind="search" :description="t('nav.noResults')" />
        <SectionEmpty v-else-if="!rootItems.length && !visibleFolders.length && isFolderPage" kind="folder" description="This folder is empty. Drag items into it from your library.">
          <AppButton :to="activeLibraryKind === 'study-guide' ? '/library?kind=study-guide' : '/library'">Open library</AppButton>
        </SectionEmpty>
        <SectionEmpty v-else-if="!rootItems.length && !visibleFolders.length" kind="materials" :description="activeLibraryKind === 'study-guide' ? 'You have no study guides yet.' : 'You have no flashcard sets yet.'">
          <AppButton v-if="activeLibraryKind === 'study-guide'" to="/create/generate">Generate a study guide</AppButton>
          <AppButton v-else to="/create/basic">Create a set</AppButton>
        </SectionEmpty>

      </div>
    </template>
    <Teleport to="body">
      <template v-if="dragState.active">
        <div
          v-if="isFolderPage"
          class="folder-move-zone folder-move-zone--left"
          :class="{
            'folder-move-zone--active':
              dragState.overRoot && dragState.x < viewportWidth / 2,
          }"
          aria-hidden="true"
        />
        <div
          v-if="isFolderPage"
          class="folder-move-zone folder-move-zone--right"
          :class="{
            'folder-move-zone--active':
              dragState.overRoot && dragState.x >= viewportWidth / 2,
          }"
          aria-hidden="true"
        />
        <div
          class="drag-count"
          :style="dragCountStyle"
          role="status"
          :aria-label="`Moving ${dragState.setIds.length} ${dragState.setIds.length === 1 ? 'item' : 'items'}`"
        >
          <AppIcon name="cards" :size="15" />{{ dragState.setIds.length }}
        </div>
      </template>
    </Teleport>
    <ClassJoinDialog v-if="isClassesPage && accountRole === 'super'" teacher :open="teacherJoinOpen" @close="teacherJoinOpen = false" />
    <ClassJoinDialog
      v-if="isClassesPage"
      :teacher="accountRole === 'teacher'"
      :open="joinOpen"
      :busy="joinBusy"
      :error="joinError"
      @close="closeJoin"
      @submit="onJoinClass"
    />
  </main>
</template>
<script setup lang="ts">
import { isWebPreviewRuntime } from "~/composables/platform/web"
import { redactSensitiveText } from "~/composables/security/redact"
import { syncPrivateSets } from "~/composables/private-set-sync"
import {
  createProfileRepo,
  createSettingsRepo,
  createSetsRepo,
  useTracerDb,
} from "~/composables/db"
import { useLockSession } from "~/composables/lock-session"
import type { SetFolder, Uuid } from "~/composables/db/types"
import { useAppLanguage } from "~/composables/language"
import { createDemoStudyGuideTitle } from "~/composables/demo-content"
import {
  getCachedHomeDashboard,
  setCachedHomeDashboard,
  markPrivateSetsSyncedThisSession,
  type HomeDashboardItem,
  type HomeDashboardSnapshot,
} from "~/composables/home-dashboard-cache"

import { getCachedAccountRole } from "~/composables/classrooms"
import { homeItemSetId } from "~/composables/home/set-organization"
import type { HomeOrderEntry } from "~/composables/library/root-order"
import { useLibraryOrganization } from "~/composables/library/use-library-organization"
import { fetchHomeDashboard } from "~/composables/library/dashboard"
import { useLibraryClassrooms } from "~/composables/library/use-library-classrooms"

const router = useRouter()
const { language, t } = useAppLanguage()
const { unlockedThisSession, markLocked, markUnlocked } = useLockSession()

type HomeListItem = HomeDashboardItem

const teacherJoinOpen = ref(false)
const busy = ref(true)
const loadError = ref<string | null>(null)
const items = ref<HomeListItem[]>([])
const ownerName = useState("library-owner-name", () => "")
const {
  accountRole,
  classrooms,
  assignedHiddenSetIds,
  classroomBusy,
  classroomError,
  joinOpen,
  joinBusy,
  joinError,
  classroomSummary,
  loadClassroomData,
  closeJoin,
  onJoinClass,
} = useLibraryClassrooms((hiddenIds) => {
  items.value = visibleLibraryItems(items.value, hiddenIds)
  cacheCurrentHomeDashboard()
})

function openJoinClass() {
  if (accountRole.value === "super") teacherJoinOpen.value = true
  else joinOpen.value = true
}

const folders = ref<SetFolder[]>([])
const homeOrder = ref<HomeOrderEntry[]>([])
const {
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
} = useLibraryOrganization({
  items, folders, homeOrder, busy, loadError,
  reload: loadHomeList,
  cache: cacheCurrentHomeDashboard,
})
function initWebDemoItems() {
  const now = new Date().toISOString()
  items.value = [
    {
      kind: "set",
      kindLabel: "Set",
      id: "demo" as Uuid,
      folderId: null,
      title: t("demo.setTitle"),
      subtitle: t("demo.setDescription"),
      iconKey: null,
      createdAt: now,
      updatedAt: now,
      cardCount: 2,
    },
    {
      kind: "study-guide",
      kindLabel: "Study guide",
      id: "demo-guide" as Uuid,
      setId: "demo" as Uuid,
      folderId: null,
      title: "Study guide · Demo set",
      subtitle: null,
      createdAt: now,
      updatedAt: null,
    },
  ]
  const guide = items.value.find((item) => item.kind === "study-guide")
  if (guide) guide.title = createDemoStudyGuideTitle(t)
}

function visibleLibraryItems(list: HomeListItem[], hiddenIds: ReadonlySet<string>) {
  return list.filter((item) =>
    item.kind === "set"
      ? !hiddenIds.has(item.id)
      : !item.setId || !hiddenIds.has(item.setId),
  )
}

function applyHomeDashboard(snapshot: HomeDashboardSnapshot) {
  items.value = visibleLibraryItems(snapshot.items, assignedHiddenSetIds.value)
  folders.value = snapshot.folders
  homeOrder.value = snapshot.homeOrder
}

function cacheCurrentHomeDashboard() {
  setCachedHomeDashboard({
    items: items.value,
    folders: folders.value,
    homeOrder: homeOrder.value,
  })
}

function reportLibraryLoadError(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String(error.message)
        : String(error)
  console.error(
    "[Tracer Dashboard] Library load failed:",
    redactSensitiveText(message),
  )
}

async function loadHomeList() {
  busy.value = true
  loadError.value = null
  const cached = getCachedHomeDashboard()
  if (cached) {
    applyHomeDashboard(cached)
    busy.value = false
    return
  }
  try {
    const snapshot = await useTracerDb().then(fetchHomeDashboard)
    applyHomeDashboard(snapshot)
    cacheCurrentHomeDashboard()
  } catch (error) {
    reportLibraryLoadError(error)
    if (!cached) loadError.value = "Failed to load sets and study guides."
  } finally {
    busy.value = false
  }
}

async function reloadCloudDashboard() {
  if (!unlockedThisSession.value) return
  try {
    const snapshot = await useTracerDb().then(fetchHomeDashboard)
    applyHomeDashboard(snapshot)
    cacheCurrentHomeDashboard()
  } catch (error) {
    reportLibraryLoadError(error)
    // Keep the last readable snapshot if the refresh fails.
  }
}

watch(language, () => {
  if (isWebPreviewRuntime()) initWebDemoItems()
})

onMounted(async () => {
  window.addEventListener("tracer:cloud-library-changed", reloadCloudDashboard)
  if (isWebPreviewRuntime()) {
    busy.value = false
    loadError.value = null
    initWebDemoItems()
    return
  }

  try {
    const db = await useTracerDb()
    const profilePromise = createProfileRepo(db).get()
    const settingsPromise = createSettingsRepo(db).get()
    const profile = await profilePromise
    ownerName.value = profile?.name ?? ""
    if (!profile) {
      markLocked()
      await router.replace("/first-run")
      return
    }

    const settings = await settingsPromise

    const localDashboardLoad = loadHomeList()
    // Show persisted cloud summaries immediately; revalidate independently.
    void localDashboardLoad
      .then(() => syncPrivateSets())
      .then(() => {
        markPrivateSetsSyncedThisSession()
        return reloadCloudDashboard()
      })
      .catch(() => {})

    accountRole.value = getCachedAccountRole(profile.supabaseUserId)

    markUnlocked()
    // Classrooms and the local library are independent after sign-in.
    await Promise.all([localDashboardLoad, loadClassroomData()])
  } catch (error) {
    reportLibraryLoadError(error)
    loadError.value = "Failed to load sets and study guides."
    busy.value = false
  }
})

onBeforeUnmount(() => {
  if (!busy.value && !loadError.value) cacheCurrentHomeDashboard()
  window.removeEventListener("tracer:cloud-library-changed", reloadCloudDashboard)
})
</script>

<style scoped>
.library-content--root {
  padding-block: 4px 28px;
}

.library-content--root .library-header,
.library-content--root .library-tabs {
  margin-block-end: 12px;
}

.library-empty {
  padding: 24px 0;
  text-align: center;
  color: var(--ui-text-muted);
}
.library-root-drop {
  grid-column: 1 / -1;
  min-height: 100px;
}
.library-drop-active {
  outline: 2px dashed #fa3f5f;
  outline-offset: 8px;
  border-radius: var(--tracer-radius-surface);
}
</style>
<style>
.folder-move-zone {
  position: fixed;
  top: 12px;
  bottom: 12px;
  width: 44px;
  border: 2px dotted #fa3f5f;
  border-radius: 14px;
  background: rgba(250, 63, 95, 0.1);
  pointer-events: none;
  z-index: 100;
  transition:
    background-color 120ms ease,
    border-width 120ms ease;
}
.folder-move-zone--left {
  left: 4px;
}
.folder-move-zone--right {
  right: 4px;
}
.folder-move-zone--active {
  background: rgba(250, 63, 95, 0.24);
  border-width: 3px;
}
.library-dragging,
.library-dragging * {
  cursor: grabbing !important;
  user-select: none !important;
}
.drag-count {
  position: fixed;
  z-index: 110;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 9999px;
  background: #0f172a;
  color: white;
  box-shadow: 0 5px 18px rgba(15, 23, 42, 0.24);
  font-size: 0.875rem;
  font-weight: 600;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .folder-move-zone {
    transition: none;
  }
}
</style>

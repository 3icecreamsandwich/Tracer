<template>
  <main class="assign-page text-default" :style="{ '--sheet-height': sheetHeight + 'dvh' }">
    <div class="pt-2">
      <LoadingSpinner v-if="loading" screen />
      <div v-else-if="loadError" class="rounded-[var(--tracer-radius-surface)] border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <p class="text-sm text-red-700 dark:text-red-300" role="alert">{{ loadError }}</p>
        <AppButton class="mt-4" variant="white" @click="loadPage">{{ t('classroom.retry') }}</AppButton>
      </div>

      <template v-else-if="classroom">
        <header class="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">{{ classroom.name }}</p>
            <h1 class="tracer-page-title mt-1">{{ t('classroom.assignSet') }}</h1>
          </div>
          <AppButton variant="white" :to="`/teacher?class=${classId}`">{{ t('classroom.backToDashboard') }}</AppButton>
        </header>

        <p v-if="successMessage" class="mt-7 rounded-[var(--tracer-radius-control)] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200" role="status">
          {{ successMessage }}
        </p>

        <div class="assign-layout mt-3 grid items-start gap-4">
          <section class="tracer-card-page min-w-0" aria-labelledby="assign-library-title">
            <h2 id="assign-library-title" class="sr-only">{{ t('classroom.chooseAssignment') }}</h2>

            <div class="assignment-tools flex items-stretch gap-2">
              <HorizontalSwitcher
                :label="t('home.libraryType')"
                :options="libraryTabs.map(tab => ({ ...tab, label: t(tab.label) }))"
                :selected="activeKind"
                @select="activeKind = $event; folder = null"
              />
              <input v-model="search" type="search" :aria-label="t('nav.searchPlaceholder')" :placeholder="t('nav.search')"
                class="min-w-0 flex-1 rounded-(--tracer-radius-control) bg-muted px-3 text-sm">
            </div>

            <div v-if="folder && !query" class="mt-3 flex items-center gap-3">
              <button class="shrink-0 rounded-[12px] bg-muted p-2.5 hover:bg-elevated" :aria-label="t('common.back')" @click="folder = null">
                <ArrowLeft :size="20" aria-hidden="true" />
              </button>
              <h2 class="truncate text-lg font-bold">{{ folder.name }}</h2>
            </div>
            <ul class="tracer-card-grid mt-3">
              <li v-for="group in folderCards" :key="group.folder.id" class="min-w-0">
                <button class="material flex flex-col items-stretch justify-start" @click="folder = group.folder">
                  <strong class="mb-3 block truncate text-lg">{{ group.folder.name }}</strong>
                  <span v-for="item in group.preview" :key="itemKey(item)" class="block truncate text-[15px] leading-6 text-muted">{{ item.title }}</span>
                </button>
              </li>
              <li v-for="item in cards" :key="itemKey(item)" class="min-w-0">
                <button class="material flex flex-col gap-2" :disabled="assignBusy"
                  :title="isAlreadyAssigned(item) ? 'Edit availability' : undefined"
                  :aria-pressed="selected.has(itemKey(item))" @click="selectItem(item)">
                  <span class="line-clamp-2 wrap-anywhere text-[17px] leading-[23px] font-semibold">{{ item.title }}</span>
                  <span v-if="item.description" class="line-clamp-2 wrap-anywhere font-normal text-[13px] text-muted">{{ item.description }}</span>
                  <span class="mt-auto flex w-full items-center justify-between gap-1 text-sm text-muted">
                    <span class="truncate">{{ item.kind === 'set' ? (language === 'en' && item.cardCount === 1 ? '1 card' : t('classroom.cardCount', { count: item.cardCount })) : t('home.studyGuide') }}</span>
                    <span v-if="isAlreadyAssigned(item)" class="flex items-center gap-1 text-xs font-semibold">
                      <AppIcon name="clock" :size="16" />{{ t('classroom.alreadyAssigned') }}
                    </span>
                    <component :is="selected.has(itemKey(item)) ? CircleCheck : Circle" v-else :size="20" aria-hidden="true" class="shrink-0" />
                  </span>
                </button>
              </li>
            </ul>
            <p v-if="!cards.length && !folderCards.length" class="mt-3 text-sm text-muted">
              {{ t(query ? 'nav.noResults' : 'classroom.noAssignableItems') }}
            </p>
          </section>

          <aside class="selection rounded-[12px] bg-muted p-3" :aria-label="t('create.selected')">
            <div role="slider" tabindex="0" aria-orientation="vertical" aria-label="Selection panel height"
              aria-valuemin="18" aria-valuemax="65" :aria-valuenow="sheetHeight"
              class="handle" @pointerdown="startResize" @pointermove="resize"
              @keydown.up.prevent="setHeight(sheetHeight + 5)" @keydown.down.prevent="setHeight(sheetHeight - 5)"
              @keydown.home.prevent="setHeight(18)" @keydown.end.prevent="setHeight(65)" />
            <h2 class="mb-2 text-lg font-bold">{{ t('home.create') }}</h2>
            <nav class="grid grid-cols-3 gap-1" :aria-label="t('home.create')">
              <NuxtLink v-for="mode in createModes" :key="mode.to" :to="{ path: mode.to, query: { assign: classId } }" @click="rememberClass"
                class="flex flex-col items-center gap-1 rounded-lg py-1 text-xs font-semibold hover:bg-elevated">
                <CreateModeIcon colored :name="mode.name" class="size-10" />
                <span class="max-w-full truncate">{{ t(mode.label) }}</span>
              </NuxtLink>
            </nav>
            <hr class="mx-auto my-3 w-3/4 border-default">
            <div class="flex flex-wrap gap-3">
              <button v-for="source in ['Quizlet', 'Anki']" :key="source" type="button"
                class="flex flex-1 items-center justify-center gap-3 rounded-[12px] bg-default px-3 py-4 text-sm font-semibold hover:bg-elevated"
                :aria-label="'Import from ' + source" @click="importSource = source; importOpen = true">
                <img :src="appUrl(source.toLowerCase() + '.svg')" alt="" class="size-5">{{ source }}
              </button>
            </div>
            <CardImportDialog v-model="importOpen" :source="importSource" @import="startImport" />
            <div class="mt-6 flex items-center justify-between gap-2">
              <h2 class="text-lg font-bold">{{ t('create.selected') }}</h2>
              <div class="flex gap-2">
                <MaterialSchedule ref="scheduler" :key="classId" v-model="schedule" :class-id="classId" :disabled="assignBusy" @changed="updateWindow" />
                <AppButton :disabled="!selected.size" :busy="assignBusy" @click="assignSelected">{{ t('classroom.assign') }}</AppButton>
              </div>
            </div>
            <p v-if="schedule" class="mt-2 text-xs text-muted">
              {{ schedule.availableAt ? new Date(schedule.availableAt).toLocaleString() : 'Now' }} – {{ schedule.closesAt ? new Date(schedule.closesAt).toLocaleString() : 'Indefinitely' }}
            </p>
            <p v-if="assignError" class="my-2 text-sm text-red-600" role="alert">{{ assignError }}</p>
            <ul v-if="selected.size" class="mt-2">
              <li v-for="[key, entry] in selected" :key="key">
                <button class="flex w-full items-center justify-between gap-2 rounded-lg p-2 text-left text-sm font-bold hover:bg-elevated"
                  :disabled="assignBusy" :aria-label="'Remove ' + entry.item.title" @click="selectItem(entry.item)">
                  <span class="wrap-anywhere">{{ entry.item.title }}</span><X :size="18" class="shrink-0" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </aside>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import ArrowLeft from '@lucide/vue/dist/esm/icons/arrow-left.mjs'
import Circle from '@lucide/vue/dist/esm/icons/circle.mjs'
import CircleCheck from '@lucide/vue/dist/esm/icons/circle-check.mjs'
import X from '@lucide/vue/dist/esm/icons/x.mjs'
import {
  assignLocalItemToClass,
  classroomErrorKey,
  canManageClassrooms,
  getAccountRole,
  getClassroom,
  listClassroomAssignments,
  type Classroom,
  type MaterialWindow,
} from '~/composables/classrooms'
import { createFoldersRepo, createSetsRepo, createStudyGuidesRepo, useTracerDb } from '~/composables/db'
import type { TermInput } from '~/composables/db/validators'
import type { FlashcardSetListItem, SetFolder, Uuid } from '~/composables/db/types'
import { appUrl, browserStorageKey } from '~/composables/platform/web'
import { useAppLanguage } from '~/composables/language'

type AssignmentPickerItem = {
  kind: 'set' | 'study-guide'
  id: Uuid
  setId: Uuid
  folderId: Uuid | null
  title: string
  description?: string | null
  cardCount: number
}

const route = useRoute()
const router = useRouter()
const { language, t } = useAppLanguage()
const loading = ref(true)
const loadError = ref<string | null>(null)
const classroom = ref<Classroom | null>(null)
const items = ref<AssignmentPickerItem[]>([])
const folders = ref<SetFolder[]>([])
const folder = ref<SetFolder | null>(null)
type ScheduledItem = { id: string, title: string, window: MaterialWindow }
const assignedItems = reactive(new Map<string, ScheduledItem>())
const scheduler = ref<{ show: (item: ScheduledItem) => void } | null>(null)
function updateWindow(id: string, window: MaterialWindow) {
  for (const item of assignedItems.values()) {
    if (item.id === id) item.window = window
  }
}
const activeKind = ref<'set' | 'study-guide'>('set')
const selected = reactive(new Map<string, { item: AssignmentPickerItem; requestId: string }>())
const assignBusy = ref(false)
const assignError = ref<string | null>(null)
const successMessage = ref<string | null>(null)

const classId = computed(() => String(route.params.id ?? ''))
const schedule = ref<MaterialWindow | null>(null)
const importOpen = ref(false)
const importSource = ref('')
const pendingImport = useState<TermInput[] | null>('assignment-import', () => null)
function startImport(rows: TermInput[]) {
  rememberClass()
  pendingImport.value = rows
  void router.push({ path: '/create/basic', query: { assign: classId.value } })
}

const search = ref('')
const query = computed(() => search.value.trim().toLocaleLowerCase())
const visibleItems = computed(() => items.value.filter(item =>
  item.kind === activeKind.value && item.title.toLocaleLowerCase().includes(query.value),
))
const folderIds = computed(() => new Set(folders.value.map(f => f.id)))
const folderCards = computed(() => {
  if (query.value || folder.value) return []
  const previews = new Map<Uuid, AssignmentPickerItem[]>()
  for (const item of visibleItems.value) {
    if (!item.folderId) continue
    const preview = previews.get(item.folderId) ?? []
    if (preview.length < 3) preview.push(item)
    previews.set(item.folderId, preview)
  }
  return folders.value.flatMap(f => {
    const preview = previews.get(f.id)
    return preview ? [{ folder: f, preview }] : []
  })
})
const cards = computed(() => visibleItems.value.filter(item => query.value || (folder.value
  ? item.folderId === folder.value.id
  : !item.folderId || !folderIds.value.has(item.folderId))))

const sheetHeight = ref(30)
let dragStart = 0
function setHeight(value: number) {
  sheetHeight.value = Math.max(18, Math.min(65, Math.round(value)))
}
function startResize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  dragStart = event.clientY + sheetHeight.value * window.innerHeight / 100
}
function resize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  if (handle.hasPointerCapture(event.pointerId)) setHeight((dragStart - event.clientY) * 100 / window.innerHeight)
}
const libraryTabs = [
  { value: 'set' as const, label: 'home.flashcards' },
  { value: 'study-guide' as const, label: 'home.studyGuides' },
]
const createModes = [
  { to: '/create/basic', label: 'home.basic', name: 'basic' as const },
  { to: '/create/synthesize', label: 'home.synthesize', name: 'synthesize' as const },
  { to: '/create/generate', label: 'home.generate', name: 'generate' as const },
]

onMounted(loadPage)
watch(classId, loadPage)

function rememberClass() {
  sessionStorage.setItem(browserStorageKey('window:' + classId.value), JSON.stringify(schedule.value))
  if (classroom.value) sessionStorage.setItem(browserStorageKey('assign:' + classId.value), classroom.value.name)
}

function itemKey(item: AssignmentPickerItem) {
  return `${item.kind}:${item.id}`
}

function assignmentSourceKey(item: Pick<AssignmentPickerItem, 'kind' | 'setId'>) {
  return `${item.kind}:${item.setId}`
}

function isAlreadyAssigned(item: AssignmentPickerItem) {
  return assignedItems.has(assignmentSourceKey(item))
}

function selectItem(item: AssignmentPickerItem) {
  if (assignBusy.value) return
  const existing = assignedItems.get(assignmentSourceKey(item))
  if (existing) return scheduler.value?.show(existing)
  const key = itemKey(item)
  if (selected.has(key)) selected.delete(key)
  else selected.set(key, { item, requestId: crypto.randomUUID() })
  assignError.value = null
  successMessage.value = null
}

async function loadPage() {
  schedule.value = null
  selected.clear()
  folder.value = null
  successMessage.value = assignError.value = null
  loading.value = true
  loadError.value = null
  try {
    const role = await getAccountRole()
    if (!canManageClassrooms(role)) {
      await router.replace('/')
      return
    }
    const [nextClassroom, assignments, db] = await Promise.all([
      getClassroom(classId.value),
      listClassroomAssignments(classId.value),
      useTracerDb(),
    ])
    const setsRepo = createSetsRepo(db)
    const guidesRepo = createStudyGuidesRepo(db)
    const [sets, guides, nextFolders] = await Promise.all([
      setsRepo.list(),
      guidesRepo.listSummaries(),
      createFoldersRepo(db).list(),
    ])
    const nextItems: AssignmentPickerItem[] = []
    const guideBySetId = new Map(guides.map((guide) => [guide.setId, guide]))
    for (const set of sets) {
      nextItems.push(toSetItem(set))
      const guide = guideBySetId.get(set.id)
      if (guide) {
        nextItems.push({
          kind: 'study-guide',
          id: guide.id,
          setId: set.id,
          folderId: set.folderId,
          title: `${t('home.studyGuide')} · ${set.title}`,
          cardCount: set.cardCount,
        })
      }
    }
    classroom.value = nextClassroom
    items.value = nextItems
    folders.value = nextFolders
    assignedItems.clear()
    for (const assignment of assignments) {
      if (!assignment.localSetId) continue
      const key = assignmentSourceKey({ kind: assignment.kind, setId: assignment.localSetId })
      if (!assignedItems.has(key)) assignedItems.set(key, {
        id: assignment.id, title: assignment.title,
        window: { availableAt: assignment.availableAt ?? null, closesAt: assignment.closesAt ?? null },
      })
    }
    const created = nextItems.find(item => item.kind === 'set' && item.setId === (route.query.assigned ?? route.query.retry))
    if (created && isAlreadyAssigned(created)) {
      successMessage.value = t('classroom.assignedSuccess', { name: created.title, className: nextClassroom.name })
    } else if (created && route.query.retry) {
      schedule.value = JSON.parse(sessionStorage.getItem(browserStorageKey('window:' + classId.value)) ?? 'null')
      selected.set(itemKey(created), { item: created, requestId: created.setId })
      assignError.value = 'Your set was saved. Select Assign to retry sharing it with this class.'
    }
  } catch (error) {
    loadError.value = error instanceof Error && !(error as { code?: unknown }).code
      ? error.message
      : t(classroomErrorKey(error))
  } finally {
    loading.value = false
  }
}

function toSetItem(set: FlashcardSetListItem): AssignmentPickerItem {
  return {
    kind: 'set',
    id: set.id,
    setId: set.id,
    folderId: set.folderId,
    title: set.title,
    description: set.description,
    cardCount: set.cardCount,
  }
}

async function assignSelected() {
  const target = classroom.value
  if (!target || !selected.size || assignBusy.value) return
  assignBusy.value = true
  assignError.value = null
  successMessage.value = null
  try {
    const db = await useTracerDb()
    const completed: string[] = []
    for (const [key, { item, requestId }] of selected) {
      if (target.id !== classId.value) return
      const set = await createSetsRepo(db).get(item.setId)
      if (!set) throw new Error(t('classroom.localSetMissing'))
      const guide = item.kind === 'study-guide'
        ? await createStudyGuidesRepo(db).getBySetId(item.setId)
        : null
      if (target.id !== classId.value) return
      const result = await assignLocalItemToClass({
        classId: target.id,
        kind: item.kind,
        set,
        studyGuide: guide,
        assignmentTitle: item.title,
        clientRequestId: requestId,
        schedule: schedule.value,
      })
      if (target.id !== classId.value) return
      assignedItems.set(assignmentSourceKey(item), {
        id: result.assignmentId, title: item.title,
        window: schedule.value ?? { availableAt: null, closesAt: null },
      })
      selected.delete(key)
      completed.push(item.title)
    }
    schedule.value = null
    successMessage.value = t('classroom.assignedSuccess', { name: completed.join(', '), className: target.name })
  } catch (error) {
    assignError.value = error instanceof Error && !(error as { code?: unknown }).code
      ? error.message
      : t(classroomErrorKey(error))
  } finally {
    assignBusy.value = false
  }
}
</script>

<style scoped>
.assign-page { max-width: 84rem; margin-inline: auto; padding-bottom: 5rem; }
.assign-layout { grid-template-columns: minmax(0, 1fr) clamp(16rem, 20vw, 22rem); }
.tracer-card-grid { --card-columns: 1; }
@container (min-width: 28rem) { .tracer-card-grid { --card-columns: 2; } }
@container (min-width: 45rem) { .tracer-card-grid { --card-columns: 3; } }
.material {
  width: 100%;
  height: var(--tracer-card-height);
  padding: var(--tracer-card-padding);
  border-radius: 12px;
  text-align: start;
  background: var(--ui-bg-muted);
  cursor: pointer;
}
.material:hover { background: var(--ui-bg-elevated); }
.material:disabled { cursor: default; opacity: .6; }
.material[aria-pressed=true] { box-shadow: inset 0 0 0 2px currentColor; }
.selection { position: sticky; top: 5rem; max-height: calc(100dvh - 11rem); overflow-y: auto; overscroll-behavior: contain; }
.handle { display: none; }
@media (max-width: 767px) {
  .assign-layout { display: block; padding-bottom: var(--sheet-height); }
  .selection {
    position: fixed;
    z-index: 25;
    inset: auto 0 0;
    --nav-space: calc(62px + 1vh + env(safe-area-inset-bottom));
    border-radius: 12px 12px 0 0;
    /* Keep scrolling content above the floating navigation controls. */
    border-bottom: var(--nav-space) solid var(--ui-bg-muted);
    max-height: none;
    height: calc(var(--sheet-height) + var(--nav-space));
    padding-top: 0;
    box-shadow: 0 -3px 18px #0001;
    border-top: 1px solid var(--ui-border);
  }
  .handle {
    position: sticky;
    top: 0;
    display: grid;
    place-items: center;
    height: 26px;
    background: inherit;
    touch-action: none;
    cursor: ns-resize;
  }
  .handle::after { content: ''; width: 44px; height: 5px; border-radius: 5px; background: var(--ui-text-muted); }
  .material { scroll-margin-bottom: calc(var(--sheet-height) + 80px); }
}
.assignment-tools :deep(.horizontal-switcher) { max-width: calc(100% - 6rem); }
@media (max-width: 540px) {
  .assignment-tools :deep(.horizontal-switcher-option) {
    padding-inline: 6px;
    font-size: 12px;
  }
}
</style>

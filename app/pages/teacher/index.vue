<template>
  <main class="text-default">
    <div class="tracer-content tracer-dashboard" :data-view="view">
      <LoadingSpinner v-if="loading" screen />

      <div v-else-if="loadError" class="rounded-[var(--tracer-radius-surface)] border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <p class="text-sm text-red-700 dark:text-red-300" role="alert">{{ loadError }}</p>
        <AppButton
          v-if="loadErrorCode === 'signed_out'"
          class="mt-4"
          to="/settings"
        >
          {{ t('settings.reconnect') }}
        </AppButton>
        <AppButton v-else class="mt-4" @click="loadDashboard">{{ t('classroom.retry') }}</AppButton>
      </div>

      <section v-else-if="classes.length === 0" class="flex flex-1 items-center justify-center">
        <div class="tracer-panel tracer-dashboard-panel w-full max-w-xl text-center">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--tracer-radius-surface)] bg-slate-950 text-2xl text-white dark:bg-white dark:text-slate-950" aria-hidden="true">＋</div>
          <h1 class="tracer-page-title mt-5">{{ t('classroom.noClassesTitle') }}</h1>
          <p class="mx-auto mt-3 max-w-sm text-sm text-muted">Create your first class, then add students and assign materials. Teaching together? Join with the class code.</p>
          <AppButton variant="white" class="mt-6 me-2" @click="joinOpen = true">{{ t('classroom.joinClass') }}</AppButton>
          <AppButton class="teacher-primary mt-6" size="lg" @click="createOpen = true">
            <MobileActionLabel icon="plus">{{ t('classroom.createClass') }}</MobileActionLabel>
          </AppButton>
        </div>
      </section>

      <template v-else>
        <select v-model="view" class="dashboard-picker" :aria-label="t('classroom.teacherDashboard')">
          <option value="overview">{{ t('classroom.progress') }}</option>
          <option value="materials">{{ t('classroom.assignedMaterials') }}</option>
          <option value="activity">{{ t('classroom.recentActivity') }}</option>
        </select>
        <div v-if="classes.length > 1" class="dashboard-classes relative mx-auto w-fit min-w-0 max-w-full rounded-(--tracer-radius-surface) bg-(--tracer-switcher)">
          <div ref="classScroller" class="overflow-x-auto rounded-(--tracer-radius-surface)" @scroll.passive="updateClassOverflow">
            <div ref="classChoices" class="flex w-max gap-1 p-1" role="group" :aria-label="t('classroom.dashboardTitle')">
              <AppButton
                v-for="(classroom, index) in classes"
                :key="classroom.id"
                ui
                color="neutral"
                variant="ghost"
                :aria-pressed="classroom.id === selectedClassId"
                :title="classroom.name"
                class="gap-2"
                :class="{ '!bg-tracer-nav-yellow/60': classroom.id === selectedClassId }"
                @click="selectedClassId = classroom.id"
              >
                <span class="grid size-8 shrink-0 place-items-center rounded-lg" :class="classTones[index % classTones.length]">
                  <AppIcon name="classes" :size="18" />
                </span>
                <span class="max-w-32 truncate">{{ classroom.name }}</span>
              </AppButton>
            </div>
          </div>
          <span
            v-if="hasMoreClasses"
            aria-hidden="true"
            class="pointer-events-none absolute inset-y-0 end-0 flex items-center rounded-e-(--tracer-radius-surface) bg-muted px-2 text-muted"
          >
            <AppIcon name="chevron" :size="16" />
          </span>
        </div>

        <header class="tracer-dashboard-header teacher-header">
          <div class="min-w-0">
            <h1 class="tracer-page-title truncate">{{ selectedClass?.name ?? t('classroom.dashboardTitle') }}</h1>
            <p v-if="selectedClass" class="mt-1 text-sm text-muted max-md:hidden">
              {{ classSubtitle(selectedClass) }} · {{ memberCount }} {{ t('classroom.students').toLocaleLowerCase() }} · {{ assignmentCount }} {{ t('classroom.assignments').toLocaleLowerCase() }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2 max-md:shrink-0" role="group" :aria-label="t('classroom.classActions')">
            <AppButton v-if="selectedClass" variant="white" :to="`/teacher/classes/${selectedClass.id}/manage`"><MobileActionLabel icon="settings">{{ t('classroom.manageClass') }}</MobileActionLabel></AppButton>
            <AppButton variant="white" @click="joinOpen = true"><MobileActionLabel icon="join">{{ t('classroom.joinClass') }}</MobileActionLabel></AppButton>
            <AppButton class="teacher-primary" @click="createOpen = true"><MobileActionLabel icon="plus">{{ t('classroom.createClass') }}</MobileActionLabel></AppButton>
          </div>
        </header>

        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="class-progress-title">
          <div class="tracer-dashboard-header">
            <h2 id="class-progress-title" class="text-xl font-semibold">{{ t('classroom.progress') }}</h2>
            <AppButton v-if="selectedClass" variant="white" :to="`/teacher/classes/${selectedClass.id}`"><MobileActionLabel icon="details">{{ t('classroom.detailedView') }}</MobileActionLabel></AppButton>
          </div>
          <div class="teacher-metrics tracer-dashboard-metrics mt-3 md:grid-cols-3">
            <article>
              <p class="text-sm text-muted">{{ t('classroom.meanAccuracy') }}</p>
              <p class="tracer-dashboard-value" :class="accuracyClass(progressSummary.meanAccuracy)">{{ formatPercent(progressSummary.meanAccuracy) }}</p>
            </article>
            <article>
              <p class="text-sm text-muted">{{ t('classroom.scoreSpread') }}</p>
              <p class="tracer-dashboard-value">{{ formatPoints(progressSummary.spread) }}</p>
            </article>
            <article>
              <p class="text-sm text-muted">{{ t('classroom.participation') }}</p>
              <p class="tracer-dashboard-value">{{ progressSummary.completedCount }}/{{ progressSummary.expectedCount }}</p>
            </article>
          </div>
        </section>

        <div class="dashboard-lists">
          <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="assigned-materials-title">
            <div class="tracer-dashboard-header">
              <h2 id="assigned-materials-title" class="text-xl font-semibold">{{ t('classroom.assignedMaterials') }}</h2>
              <AppButton v-if="selectedClass" class="teacher-primary" :to="`/teacher/classes/${selectedClass.id}/assign`"><MobileActionLabel icon="assign">{{ t('classroom.assign') }}</MobileActionLabel></AppButton>
            </div>
            <p v-if="assignments.length === 0" class="mt-3 py-2 text-sm text-muted">
              {{ t('classroom.noAssignedMaterials') }}
            </p>
            <ul
              v-else
              class="divided-list"
              aria-labelledby="assigned-materials-title"
            >
              <li v-for="assignment in assignments" :key="assignment.id" class="min-w-0">
                <AppButton
                  ui color="neutral" variant="ghost"
                  class="min-h-13 w-full min-w-0 !px-1 !text-left disabled:cursor-wait"
                  :disabled="openingAssignmentId !== null"
                  @click="openAssignedMaterial(assignment)"
                >
                  <span class="tracer-dashboard-icon" :class="assignment.kind === 'study-guide' ? 'bg-tracer-nav-purple text-tracer-nav-purple-text' : 'bg-tracer-nav-orange text-tracer-nav-orange-text'">
                    <AppIcon :name="assignment.kind === 'study-guide' ? 'guide' : 'cards'" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-semibold">{{ assignment.kind === 'study-guide' ? assignment.title.replace(/^Study guide\s*[·:]\s*/i, '') : assignment.title }}</span>
                    <span class="mt-1 block truncate text-sm text-muted">
                      {{ t(assignment.kind === 'study-guide' ? 'home.studyGuide' : 'home.flashcards') }} · {{ formatAssignmentDate(assignment.createdAt) }}
                      <span v-if="assignment.availableAt || assignment.closesAt"> · Scheduled</span>
                    </span>
                  </span>
                  <span v-if="openingAssignmentId === assignment.id" aria-hidden="true">…</span>
                  <AppIcon v-else name="chevron" :size="16" />
                </AppButton>
              </li>
            </ul>
            <p v-if="assignmentOpenError" class="mt-3 text-sm text-error" role="alert">{{ assignmentOpenError }}</p>
          </section>

          <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="activity-title">
            <div class="tracer-dashboard-header">
              <h2 id="activity-title" class="text-xl font-semibold">{{ t('classroom.recentActivity') }}</h2>
              <AppButton v-if="selectedClass" variant="white" @click="openCode"><MobileActionLabel icon="invite">{{ t('classroom.addMembers') }}</MobileActionLabel></AppButton>
            </div>
            <p v-if="recentProgress.length === 0" class="mt-3 py-2 text-sm text-muted">{{ t('classroom.noActivity') }}</p>
            <ul v-else class="divided-list">
              <li v-for="row in recentProgress" :key="row.attemptId ?? undefined" class="tracer-dashboard-row">
                <UserAvatar :name="row.displayName" :student="row.studentId" class="size-10" />
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold">{{ row.displayName }}</p>
                  <p class="truncate text-sm text-muted">{{ row.assignmentTitle }} · {{ modeLabel(row.mode) }}</p>
                </div>
                <div class="shrink-0 text-right">
                  <p class="font-semibold" :class="accuracyClass(row.accuracyPercent)">{{ formatPercent(row.accuracyPercent) }}</p>
                  <p class="text-xs text-muted">{{ formatActivityDate(row.submittedAt) }}</p>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </template>
    </div>

    <ClassJoinDialog teacher :open="joinOpen" @close="joinOpen = false" />
    <ClassCreateDialog
      :open="createOpen"
      :busy="createBusy"
      :error="createError"
      @close="closeCreate"
      @submit="onCreateClass"
    />
    <ClassCodeDialog
      :open="codeOpen"
      :class-name="codeClass?.name ?? ''"
      :code="codeClass?.joinCode ?? ''"
      @close="codeOpen = false"
    />
  </main>
</template>

<script setup lang="ts">
import { accuracyClass } from '~/utils/accuracy'
import {
  ClassroomError,
  classroomAssignmentMaterialPath,
  classroomErrorKey,
  canManageClassrooms,
  createClassroom,
  getAccountRole,
  getClassroomOverview,
  listClassroomAssignments,
  listClassroomProgress,
  listClassrooms,
  prepareClassroomAssignmentForStudy,
  summarizeClassProgress,
  type Classroom,
  type ClassroomAssignment,
  type ClassroomErrorCode,
  type ClassroomProgressRow,
  type CreateClassroomInput,
} from '~/composables/classrooms'
import { useAppLanguage } from '~/composables/language'

const router = useRouter()
const { t, language } = useAppLanguage()
const view = ref('overview')
const loading = ref(true)
const loadError = ref<string | null>(null)
const loadErrorCode = ref<ClassroomErrorCode | null>(null)
const classes = ref<Classroom[]>([])
const route = useRoute()
const selectedClassId = ref('')
const memberCount = ref(0)
const assignmentCount = ref(0)
const assignments = ref<ClassroomAssignment[]>([])
const progressRows = ref<ClassroomProgressRow[]>([])
const openingAssignmentId = ref<string | null>(null)
const assignmentOpenError = ref<string | null>(null)
const joinOpen = ref(false)
const createOpen = ref(false)
const createBusy = ref(false)
const createError = ref<string | null>(null)
const codeOpen = ref(false)
const codeClass = ref<Classroom | null>(null)
let overviewRequestId = 0
let dashboardRequest: Promise<void> | null = null

const classTones = [
  'bg-tracer-nav-yellow text-tracer-nav-yellow-text',
  'bg-tracer-nav-green text-tracer-nav-green-text',
  'bg-tracer-nav-orange text-tracer-nav-orange-text',
  'bg-tracer-nav-purple text-tracer-nav-purple-text',
] as const
const classScroller = useTemplateRef<HTMLDivElement>('classScroller')
const classChoices = useTemplateRef<HTMLDivElement>('classChoices')
const hasMoreClasses = ref(false)

function updateClassOverflow() {
  const scroller = classScroller.value
  hasMoreClasses.value = !!scroller && scroller.scrollWidth - scroller.clientWidth > Math.abs(scroller.scrollLeft) + 1
}

watchEffect((onCleanup) => {
  if (!classScroller.value || !classChoices.value) return
  const observer = new ResizeObserver(updateClassOverflow)
  observer.observe(classScroller.value)
  observer.observe(classChoices.value)
  updateClassOverflow()
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })


const selectedClass = computed(() => classes.value.find((item) => item.id === selectedClassId.value) ?? null)
const progressSummary = computed(() => summarizeClassProgress(progressRows.value))
const recentProgress = computed(() => progressRows.value
  .filter((row) => row.attemptId && row.submittedAt)
  .sort((left, right) => (right.submittedAt ?? '').localeCompare(left.submittedAt ?? ''))
  .slice(0, 5))

watch(selectedClassId, async (classId) => {
  const requestId = ++overviewRequestId
  memberCount.value = 0
  assignmentCount.value = 0
  assignments.value = []
  progressRows.value = []
  assignmentOpenError.value = null
  if (!classId) return
  const reportError = (error: unknown) => {
    if (requestId === overviewRequestId) assignmentOpenError.value = t(classroomErrorKey(error))
  }
  // Render each section as soon as its own request finishes.
  await Promise.allSettled([
    getClassroomOverview(classId).then((overview) => {
      if (requestId !== overviewRequestId) return
      memberCount.value = overview.memberCount
      assignmentCount.value = overview.assignmentCount
    }).catch(reportError),
    listClassroomProgress(classId).then((progress) => {
      if (requestId === overviewRequestId) progressRows.value = progress
    }).catch(reportError),
    listClassroomAssignments(classId).then((nextAssignments) => {
      if (requestId === overviewRequestId) assignments.value = nextAssignments
    }).catch(reportError),
  ])
})

onMounted(loadDashboard)

async function loadDashboard() {
  if (dashboardRequest) return dashboardRequest
  const request = runDashboardLoad().finally(() => {
    if (dashboardRequest === request) dashboardRequest = null
  })
  dashboardRequest = request
  return request
}

async function runDashboardLoad() {
  loading.value = true
  loadError.value = null
  loadErrorCode.value = null
  try {
    const [role, nextClasses] = await Promise.all([
      getAccountRole(),
      listClassrooms(),
    ])
    if (!canManageClassrooms(role)) {
      await router.replace('/')
      return
    }
    classes.value = nextClasses.filter((item) => item.canTeach)
    const requested = route.query.class ?? selectedClassId.value
    selectedClassId.value = classes.value.find(item => item.id === requested)?.id ?? classes.value[0]?.id ?? ''
  } catch (error) {
    loadErrorCode.value = error instanceof ClassroomError ? error.code : 'unknown'
    loadError.value = t(classroomErrorKey(error))
  } finally {
    loading.value = false
  }
}

async function openAssignedMaterial(assignment: ClassroomAssignment) {
  if (openingAssignmentId.value) return
  openingAssignmentId.value = assignment.id
  assignmentOpenError.value = null
  try {
    const localSetId = await prepareClassroomAssignmentForStudy(assignment)
    await router.push(classroomAssignmentMaterialPath(assignment.kind, localSetId))
  } catch (error) {
    assignmentOpenError.value = t(classroomErrorKey(error))
  } finally {
    openingAssignmentId.value = null
  }
}

function classSubtitle(classroom: Classroom | null) {
  if (!classroom) return ''
  return [classroom.subject, classroom.section, classroom.schoolYear].filter(Boolean).join(' · ') || t('classroom.noClassDetails')
}

function closeCreate() {
  if (createBusy.value) return
  createOpen.value = false
  createError.value = null
}

async function onCreateClass(input: Omit<CreateClassroomInput, 'timezone'>) {
  createBusy.value = true
  createError.value = null
  try {
    const classroom = await createClassroom({
      ...input,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    })
    classes.value = [classroom, ...classes.value]
    selectedClassId.value = classroom.id
    createOpen.value = false
    codeClass.value = classroom
    codeOpen.value = true
  } catch (error) {
    createError.value = t(classroomErrorKey(error))
  } finally {
    createBusy.value = false
  }
}

function openCode() {
  if (!selectedClass.value?.joinCode) return
  codeClass.value = selectedClass.value
  codeOpen.value = true
}

function formatPercent(value: number | null) {
  return value === null ? '—' : `${Math.round(value)}%`
}

function formatPoints(value: number | null) {
  return value === null ? '—' : t('classroom.points', { count: Math.round(value) })
}

function modeLabel(mode: ClassroomProgressRow['mode']) {
  if (mode === 'flashcards') return t('set.flashcards')
  if (mode === 'practice') return t('set.learn')
  if (mode === 'match') return t('set.match')
  if (mode === 'test') return t('classroom.testMode')
  return t('common.none')
}

function formatAssignmentDate(value: string | null) {
  if (!value) return t('common.none')
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? t('common.none') : new Intl.DateTimeFormat(language.value, { dateStyle: 'medium' }).format(date)
}

function formatActivityDate(value: string | null) {
  if (!value) return t('common.none')
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? t('common.none')
    : new Intl.DateTimeFormat(language.value, { month: 'short', day: 'numeric' }).format(date)
}
</script>

<style scoped>
.teacher-metrics article { background: var(--ui-bg); border-radius: 12px; padding: 12px 16px; font-variant-numeric: tabular-nums; }
@media (max-width: 767px) {
  .teacher-metrics { row-gap: 6px; }
  .teacher-metrics article { flex-direction: row; align-items: center; padding: 8px 12px; }
  .teacher-metrics .tracer-dashboard-value { margin: 0; }
}

:global(html:not(.dark)) .teacher-primary {
  --tracer-button-primary: #111827;
}
</style>

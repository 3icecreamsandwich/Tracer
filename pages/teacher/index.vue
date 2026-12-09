<template>
  <main class="min-h-[calc(100vh-4rem)] text-default">
    <div class="tracer-content tracer-dashboard">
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

      <section v-else-if="classes.length === 0" class="flex min-h-[calc(100vh-10rem)] items-center justify-center">
        <div class="tracer-panel tracer-dashboard-panel w-full max-w-xl text-center">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--tracer-radius-surface)] bg-slate-950 text-2xl text-white dark:bg-white dark:text-slate-950" aria-hidden="true">＋</div>
          <h1 class="tracer-page-title mt-5">{{ t('classroom.noClassesTitle') }}</h1>
          <AppButton class="mt-6" size="lg" @click="createOpen = true">
            {{ t('classroom.createClass') }}
          </AppButton>
        </div>
      </section>

      <template v-else>
        <header class="tracer-dashboard-header">
          <div class="flex w-full flex-wrap items-center gap-x-5 gap-y-2 sm:w-auto">
            <h1 class="tracer-page-title">{{ t('classroom.dashboardTitle') }}</h1>
            <div class="w-full min-w-0 sm:w-56">
              <label class="sr-only" for="dashboard-class">{{ t('classroom.class') }}</label>
              <TracerSelect id="dashboard-class" v-model="selectedClassId" class="w-full sm:max-w-72">
                <option v-for="classroom in classes" :key="classroom.id" :value="classroom.id">{{ classroom.name }}</option>
              </TracerSelect>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <AppButton :variant="selectedClass ? 'white' : undefined" @click="createOpen = true">{{ t('classroom.createClass') }}</AppButton>
            <AppButton v-if="selectedClass" :to="`/teacher/classes/${selectedClass.id}/manage`">{{ t('classroom.manageClass') }}</AppButton>
          </div>
        </header>

        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="class-overview-title">
          <h2 id="class-overview-title" class="wrap-break-word text-3xl font-semibold tracking-tight">{{ selectedClass?.name }}</h2>
          <p class="mt-1 text-sm text-muted">{{ classSubtitle(selectedClass) }}</p>
          <p class="mt-2 text-sm text-default">
            {{ memberCount }} {{ t('classroom.students').toLocaleLowerCase() }} · {{ assignmentCount }} {{ t('classroom.assignments').toLocaleLowerCase() }}
          </p>

          <div v-if="selectedClass" class="mt-4 flex flex-wrap gap-2" role="group" :aria-label="t('classroom.classActions')">
            <AppButton color="secondary" :to="`/teacher/classes/${selectedClass.id}/assign`">{{ t('classroom.assignSet') }}</AppButton>
            <AppButton color="secondary" @click="openCode">{{ t('classroom.addStudents') }}</AppButton>
            <AppButton :to="`/teacher/classes/${selectedClass.id}`">{{ t('classroom.detailedView') }}</AppButton>
          </div>

          <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <article class="tracer-dashboard-metric">
              <p class="text-sm text-muted">{{ t('classroom.meanAccuracy') }}</p>
              <p class="tracer-dashboard-value">{{ formatPercent(progressSummary.meanAccuracy) }}</p>
            </article>
            <article class="tracer-dashboard-metric">
              <p class="text-sm text-muted">{{ t('classroom.scoreSpread') }}</p>
              <p class="tracer-dashboard-value">{{ formatPoints(progressSummary.spread) }}</p>
            </article>
            <article class="tracer-dashboard-metric col-span-2 sm:col-span-1">
              <p class="text-sm text-muted">{{ t('classroom.participation') }}</p>
              <p class="tracer-dashboard-value">{{ progressSummary.completedCount }}/{{ progressSummary.expectedCount }}</p>
            </article>
          </div>
        </section>

        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="activity-title">
          <h2 id="activity-title" class="text-xl font-semibold">{{ t('classroom.recentActivity') }}</h2>
          <div v-if="recentProgress.length === 0" class="mt-3 py-2 text-sm text-muted">
            {{ t('classroom.noActivity') }}
          </div>
          <ul v-else class="mt-4 grid gap-2">
            <li v-for="row in recentProgress" :key="row.attemptId" class="flex flex-wrap items-center justify-between gap-2 rounded-(--tracer-radius-control) bg-default p-3">
              <div class="min-w-0">
                <p class="truncate font-semibold">{{ row.displayName }}</p>
                <p class="truncate text-sm text-muted">{{ row.assignmentTitle }} · {{ modeLabel(row.mode) }}</p>
              </div>
              <div class="shrink-0 text-right">
                <p class="font-semibold">{{ formatPercent(row.accuracyPercent) }}</p>
                <p class="text-xs text-muted">{{ formatActivityDate(row.submittedAt) }}</p>
              </div>
            </li>
          </ul>
        </section>

        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="assigned-materials-title">
          <h2 id="assigned-materials-title" class="text-xl font-semibold">{{ t('classroom.assignedMaterials') }}</h2>
          <p v-if="assignments.length === 0" class="mt-3 py-2 text-sm text-muted">
            {{ t('classroom.noAssignedMaterials') }}
          </p>
          <ul v-else class="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <li v-for="assignment in assignments" :key="assignment.id" class="min-w-0">
              <AppButton ui color="neutral" variant="ghost"
                type="button"
                class="min-h-[72px] w-full min-w-0 !bg-default !text-left hover:!bg-elevated disabled:cursor-wait"
                :disabled="openingAssignmentId !== null"
                @click="openAssignedMaterial(assignment)"
              >

                <span class="min-w-0 flex-1">
                  <span class="block truncate font-semibold"><template v-if="assignment.kind === 'study-guide'">{{ t('home.studyGuide') }} · </template>{{ assignment.kind === 'study-guide' ? assignment.title.replace(/^Study guide\s*[·:]\s*/i, '') : assignment.title }}</span>
                  <span class="mt-1 block truncate text-sm text-muted">
                    {{ formatAssignmentDate(assignment.createdAt) }}
                  </span>
                </span>
                <span v-if="openingAssignmentId === assignment.id" class="shrink-0 text-lg" aria-hidden="true">…</span>
              </AppButton>
            </li>
          </ul>
          <p v-if="assignmentOpenError" class="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{{ assignmentOpenError }}</p>
        </section>
      </template>
    </div>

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
} from '~/src/composables/classrooms'
import { useAppLanguage } from '~/src/composables/language'

const router = useRouter()
const { t, language } = useAppLanguage()
const loading = ref(true)
const loadError = ref<string | null>(null)
const loadErrorCode = ref<ClassroomErrorCode | null>(null)
const classes = ref<Classroom[]>([])
const selectedClassId = ref(typeof useRoute().query.class === 'string' ? String(useRoute().query.class) : '')
const memberCount = ref(0)
const assignmentCount = ref(0)
const assignments = ref<ClassroomAssignment[]>([])
const progressRows = ref<ClassroomProgressRow[]>([])
const openingAssignmentId = ref<string | null>(null)
const assignmentOpenError = ref<string | null>(null)
const createOpen = ref(false)
const createBusy = ref(false)
const createError = ref<string | null>(null)
const codeOpen = ref(false)
const codeClass = ref<Classroom | null>(null)
let overviewRequestId = 0
let dashboardRequest: Promise<void> | null = null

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
    classes.value = role === 'super' ? nextClasses.filter((item) => item.canTeach) : nextClasses
    if (!classes.value.some((item) => item.id === selectedClassId.value)) {
      selectedClassId.value = classes.value[0]?.id ?? ''
    }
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
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
</script>

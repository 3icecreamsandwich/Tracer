<script setup lang="ts">
import Library from "@lucide/vue/dist/esm/icons/library.mjs"
import Plus from "@lucide/vue/dist/esm/icons/plus.mjs"
import Globe from "@lucide/vue/dist/esm/icons/globe.mjs"
import {
  listPublishedSets,
  type PublishedSetSummary,
} from "~/src/composables/published-sets"
import {
  listStudySessions,
  type StudySession,
} from "~/src/composables/study-insights"
import {
  createSetsRepo,
  createStudyGuidesRepo,
  createProfileRepo,
  createSettingsRepo,
  useTracerDb,
} from "~/src/composables/db"
import {
  toHomeDashboardSetItem,
  type HomeDashboardItem,
} from "~/src/composables/home-dashboard-cache"
import { lockGetStatus } from "~/src/composables/lock"
import { useLockSession } from "~/src/composables/lock-session"
import { useAppLanguage } from "~/src/composables/language"
import { useStudyStreak } from "~/src/composables/study-streak"
import { useRecentLibrary } from "~/src/composables/recent-library"
import {
  getAccountRole,
  listClassrooms,
  listClassroomProgress,
  listClassroomAssignmentSetVersionIds,
  type ClassroomProgressRow,
} from "~/src/composables/classrooms"
const { t } = useAppLanguage()
const { today, currentStreak } = useStudyStreak()
const { visits } = useRecentLibrary()
const router = useRouter()
const { unlockedThisSession, markUnlocked, markLocked } = useLockSession()
const items = ref<HomeDashboardItem[]>([])
const loading = ref(true)
const error = ref("")
const isTeacher = ref(false)
const ownerName = useState("library-owner-name", () => "")
const activity = ref<ClassroomProgressRow[]>([])
const activityError = ref("")
const sessions = ref<StudySession[]>([])
const itemPath = (item: HomeDashboardItem) =>
  item.kind === "set"
    ? `/set/${item.id}`
    : `/study-guide/${item.setId ?? item.id}`
const recent = computed(() =>
  [...items.value]
    .sort((a, b) => {
      const aVisit = visits.value[itemPath(a)]
      const bVisit = visits.value[itemPath(b)]
      if (aVisit !== undefined && bVisit === undefined) return -1
      if (bVisit !== undefined && aVisit === undefined) return 1
      return aVisit !== undefined && bVisit !== undefined
        ? bVisit - aVisit
        : Date.parse(b.updatedAt ?? b.createdAt) -
            Date.parse(a.updatedAt ?? a.createdAt)
    })
    .slice(0, 8),
)
async function load() {
  loading.value = true
  error.value = ""
  try {
    const [db, status] = await Promise.all([useTracerDb(), lockGetStatus()])
    const [profile, settings] = await Promise.all([
      createProfileRepo(db).get(),
      createSettingsRepo(db).get(),
    ])
    if (!profile || !status.has_verifier) {
      markLocked()
      await router.replace("/first-run")
      return
    }
    if (
      settings.startupLockEnabled &&
      status.requires_unlock &&
      !unlockedThisSession.value
    ) {
      markLocked()
      await router.replace("/unlock")
      return
    }
    if (status.can_auto_unlock) markUnlocked()

    ownerName.value = profile.name
    void listStudySessions()
      .then((rows) => {
        sessions.value = rows
      })
      .catch(() => {})
    const setsRepo = createSetsRepo(db)
    const assignedSetVersionIds =
      await listClassroomAssignmentSetVersionIds().catch(() => [])
    if (assignedSetVersionIds.length)
      await setsRepo.hideManyFromLibrary(assignedSetVersionIds)
    const [sets, guides] = await Promise.all([
      setsRepo.list(),
      createStudyGuidesRepo(db).listSummaries(),
    ])
    const setsById = new Map(sets.map((set) => [set.id, set]))
    const libraryItems = sets.map(toHomeDashboardSetItem)
    for (const guide of guides) {
      const set = setsById.get(guide.setId)
      if (!set) continue
      libraryItems.push({
        kind: "study-guide",
        kindLabel: "Study guide",
        id: guide.id,
        setId: guide.setId,
        folderId: set.folderId,
        title: set.title,
        subtitle: set.description,
        createdAt: guide.createdAt,
        updatedAt: null,
      })
    }
    items.value = libraryItems
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Could not load library"
  } finally {
    loading.value = false
  }

  try {
    const role = await getAccountRole()
    isTeacher.value = role === "teacher" || role === "super"
    if (isTeacher.value) {
      const classes = await listClassrooms()
      const rows = await Promise.all(
        classes
          .filter((c) => c.canTeach)
          .map((c) => listClassroomProgress(c.id)),
      )
      activity.value = rows
        .flat()
        .filter((r) => r.attemptId && r.submittedAt)
        .sort((a, b) =>
          (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""),
        )
        .slice(0, 5)
    }
  } catch {
    if (isTeacher.value) activityError.value = "Could not load student activity"
  }
}

const publicSets = ref<PublishedSetSummary[]>([])
const suggestionsLoading = ref(true)
const suggested = computed(() =>
  publicSets.value.map((set) => ({
    title: set.title,
    description: set.description ?? "",
    author: set.publisher_name,
    to: `/public-sets/${set.id}`,
    kind: "set" as const,
    id: set.id,
    published: true,
  })),
)
const recentCards = computed(() =>
  recent.value.map((item) => ({
    title: item.title,
    description: item.subtitle ?? "",
    author: ownerName.value,
    to: itemPath(item),
    kind: item.kind,
    id: item.id,
  })),
)
const weekMs = 7 * 86400000
const accuracy = (rows: StudySession[]) => {
  const attempted = rows.reduce((sum, row) => sum + row.attempted, 0)
  return attempted
    ? Math.round(
        (100 * rows.reduce((sum, row) => sum + row.correct, 0)) / attempted,
      )
    : null
}
const metrics = computed<
  Array<Array<{
    label: string
    value: number | string
    unit?: string
    tone?: string
    title?: string
  }>>
>(() => {
  const now = Date.now()
  const recent = sessions.value.filter((row) => {
    const end = Date.parse(row.endedAt)
    return row.attempted > 0 && end >= now - weekMs && end <= now
  })
  const current = accuracy(recent)
  const previous = accuracy(
    sessions.value.filter((row) => {
      const end = Date.parse(row.endedAt)
      return end >= now - 2 * weekMs && end < now - weekMs
    }),
  )
  const first = recent.at(-1)
  const baseline = previous ?? (first ? accuracy([first]) : null)
  const comparison = previous !== null ? current : accuracy(recent.slice(0, -1))
  const progress =
    baseline !== null && comparison !== null ? comparison - baseline : null
  return [
    [
      { label: "Study streak", value: currentStreak.value, unit: "days" },
      {
        label: "Today",
        value: Math.floor(today.value / 60),
        unit: "min studied",
      },
    ],
    [
      {
        label: "Avg accuracy",
        value: current === null ? "—" : `${current}%`,
        tone: "accuracy",
        title: "Accuracy over the last 7 days",
      },
      {
        label: "Progress",
        value:
          progress === null ? "—" : `${progress > 0 ? "+" : ""}${progress} pp`,
        tone: "progress",
        title: previous !== null
          ? "Accuracy change compared with the previous 7 days"
          : "Accuracy change since your first rated session this week",
      },
    ],
  ]
})
onMounted(() => {
  void load()
  void listPublishedSets("", [])
    .then(({ items }) => {
      publicSets.value = items.slice(0, 4)
    })
    .catch(() => {})
    .finally(() => {
      suggestionsLoading.value = false
    })
})
</script>

<template>
  <main class="tracer-card-page flex flex-col gap-7 pt-2 pb-6 text-default">
    <h1 class="m-0 text-[32px] leading-9 font-bold tracking-[-0.03em]">
      {{ t("nav.home") }}
    </h1>
    <section
      class="library-metrics max-[767px]:min-w-0"
      aria-label="Study summary"
    >
      <div
        v-for="(pair, index) in metrics"
        :key="index"
        class="metric-panel flex min-w-0 items-center rounded-md bg-muted px-5.5 py-4.5 max-[767px]:p-3"
      >
        <div
          v-for="metric in pair"
          :key="metric.label"
          :title="metric.title"
          class="metric min-w-0 not-first:ml-6 not-first:border-l not-first:border-default not-first:pl-6 max-[767px]:not-first:ml-3 max-[767px]:not-first:pl-3"
        >
          <span
            class="block text-[13px] leading-4.5 font-medium text-muted uppercase"
            >{{ metric.label }}</span
          >
          <div
            class="metric-value mt-1 flex items-baseline gap-1.75 text-sm font-medium whitespace-nowrap"
            :class="metric.tone && `metric-${metric.tone}`"
          >
            <strong class="text-[28px] leading-8 font-bold">{{
              metric.value
            }}</strong><span v-if="metric.unit">{{ metric.unit }}</span>
          </div>
        </div>
      </div>
    </section>
    <section class="flex flex-col gap-3.5" aria-labelledby="recent-heading">
      <div
        class="section-heading flex min-h-11 items-center justify-between gap-3"
      >
        <h2
          id="recent-heading"
          class="m-0 text-2xl leading-7 font-semibold tracking-[-0.02em]"
        >
          <span class="md:hidden">Recent</span>
          <span class="hidden md:inline">Recently used</span>
        </h2>
        <div class="flex gap-3">
          <AppButton
            to="/library"
            color="secondary"
            class="h-11"
            aria-label="View library"
          >
            <Library class="size-5 md:hidden" aria-hidden="true" />
            <span class="hidden md:inline">View library</span>
          </AppButton>
          <AppButton
            to="/create/basic"
            color="primary"
            class="h-11"
            aria-label="Create"
          >
            <Plus class="size-5 md:hidden" aria-hidden="true" />
            <span class="hidden md:inline">Create</span>
          </AppButton>
        </div>
      </div>
      <LoadingSpinner v-if="loading" centered />
      <UAlert v-else-if="error" color="error" :title="error">
        <template #actions
          ><AppButton color="secondary" @click="load"
            >Retry</AppButton
          ></template
        >
      </UAlert>
      <p v-else-if="!recentCards.length" class="text-sm text-muted">
        Create a set to start your library.
      </p>
      <div v-else class="tracer-card-grid">
        <SetCard v-for="set in recentCards" :key="set.to" :set="set" />
      </div>
    </section>
    <section class="flex flex-col gap-3.5" aria-labelledby="suggested-heading">
      <div
        class="section-heading flex min-h-11 items-center justify-between gap-3"
      >
        <h2
          id="suggested-heading"
          class="m-0 text-2xl leading-7 font-semibold tracking-[-0.02em]"
        >
          Suggested
        </h2>
        <AppButton
          to="/public-sets"
          color="primary"
          class="h-11"
          aria-label="View public sets"
        >
          <Globe class="size-5 md:hidden" aria-hidden="true" />
          <span class="hidden md:inline">View public sets</span>
        </AppButton>
      </div>
      <LoadingSpinner v-if="suggestionsLoading" centered />
      <p v-else-if="!suggested.length" class="text-sm text-muted">
        No suggestions available.
      </p>
      <div v-else class="tracer-card-grid">
        <SetCard v-for="set in suggested" :key="set.to" :set="set" />
      </div>
    </section>
    <section
      v-if="isTeacher"
      class="flex flex-col gap-3.5"
      aria-labelledby="activity-heading"
    >
      <div class="flex min-h-11 items-center justify-between gap-3">
        <h2 id="activity-heading" class="text-2xl font-semibold">
          Recent student activity
        </h2>
        <AppButton to="/teacher" variant="white" class="shrink-0">
          Dashboard <AppIcon name="chevron" />
        </AppButton>
      </div>
      <div class="tracer-panel tracer-dashboard-panel">
        <p v-if="activityError" role="alert" class="text-error">
          {{ activityError }}
        </p>
        <p v-else-if="!activity.length" class="text-sm text-muted">
          No recent activity
        </p>
        <ul v-else>
          <li
            v-for="row in activity"
            :key="row.attemptId!"
            class="tracer-dashboard-row student-activity-row last:pb-0"
          >
            <UAvatar
              :alt="row.displayName"
              aria-hidden="true"
              :ui="{ root: 'tracer-dashboard-icon !bg-tracer-nav-purple', fallback: '!text-tracer-nav-purple-text' }"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">{{ row.displayName }}</p>
              <p class="truncate text-sm text-muted">
                {{ row.assignmentTitle }}
              </p>
            </div>
            <div class="shrink-0 text-end">
              <p v-if="row.accuracyPercent !== null" class="text-sm font-semibold tabular-nums">
                {{ Math.round(row.accuracyPercent) }}%
              </p>
              <time v-if="row.submittedAt" :datetime="row.submittedAt" class="text-xs text-muted">
                {{ new Date(row.submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }}
              </time>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </main>
</template>

<style scoped>
.student-activity-row:first-child {
  border-top: 0;
  padding-top: 0;
}

.library-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 466px));
  gap: 28px;
}
.metric {
  flex: 1;
}
.metric-accuracy {
  color: var(--tracer-accuracy);
}
.metric-progress {
  color: var(--tracer-progress);
}
@media (max-width: 767px) {
  .library-metrics {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
  }

  .library-metrics {
    display: flex;
    gap: 16px;
  }

  .metric-panel {
    flex: 0 0 350px;
    scroll-snap-align: start;
  }

  .metric-panel:first-child {
    flex-basis: 320px;
  }

}
</style>

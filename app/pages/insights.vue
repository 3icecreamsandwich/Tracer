<template>
  <main class="tracer-content tracer-dashboard" :data-view="view">
    <select v-if="!loading && !error" v-model="view" class="dashboard-picker" aria-label="Insights section">
      <option value="overview">Study overview</option>
      <option value="time">Study time</option>
      <option value="accuracy">Accuracy</option>
      <option value="recent">Recent studying</option>
      <option value="tips">Study suggestions</option>
    </select>
    <header class="tracer-dashboard-header">
      <h1 class="tracer-page-title">Insights</h1>
      <div v-if="!error && !loading" class="grid w-full grid-cols-2 gap-3 sm:w-auto" role="group" aria-label="Insight filters">
        <div class="grid min-w-0 gap-1">
          <span id="insights-topic-label" class="text-xs font-medium text-muted">Topic</span>
          <TracerSelect v-model="folderId" aria-labelledby="insights-topic-label" class="w-full sm:w-40">
            <option value="">All topics</option>
            <option v-for="folder in folders" :key="folder.id" :value="folder.id">{{ folder.name }}</option>
          </TracerSelect>
        </div>
        <div class="grid min-w-0 gap-1">
          <span id="insights-set-label" class="text-xs font-medium text-muted">Set</span>
          <TracerSelect v-model="setId" aria-labelledby="insights-set-label" class="w-full sm:w-40">
            <option value="">All sets</option>
            <option v-for="set in filteredSets" :key="set.id" :value="set.id">{{ set.title }}</option>
          </TracerSelect>
        </div>
      </div>
    </header>

    <div v-if="error" class="tracer-panel tracer-dashboard-panel flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-error" role="alert">{{ error }}</p>
      <AppButton @click="load">Retry</AppButton>
    </div>
    <LoadingSpinner v-else-if="loading" screen />
    <template v-else>
      <section class="tracer-panel tracer-dashboard-panel tracer-dashboard-metrics tracer-dashboard-metrics--four relative grid-cols-2 sm:grid-cols-4" aria-label="Study overview">
        <article v-for="metric in metrics" :key="metric.label">
          <p class="text-sm text-muted">{{ metric.label }}</p>
          <p class="tracer-dashboard-value" :class="metric.color">{{ metric.value }}</p>
        </article>
        <div class="group absolute right-2 top-2">
          <AppButton native type="button" class="grid size-6 place-items-center text-muted" aria-label="Metrics time range" aria-describedby="metrics-range">
            <Info :size="16" aria-hidden="true" />
          </AppButton>
          <span id="metrics-range" role="tooltip" class="invisible absolute right-0 top-full z-10 w-56 rounded-lg bg-inverted p-2 text-xs text-inverted shadow-md group-hover:visible group-focus-within:visible">
            Metrics are determined from data during the past week.
          </span>
        </div>
      </section>

      <div class="dashboard-charts">
        <section class="tracer-panel tracer-dashboard-panel insights-time" aria-labelledby="time-title">
          <h2 id="time-title" class="text-xl font-semibold">Study time</h2>
          <p class="mt-1 text-sm text-muted">Minutes per day · Last 7 days</p>
          <InsightsBarChart :description="timeDescription" :points="timePoints" :maximum="maxMinutes" />
        </section>
        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="accuracy-title">
          <h2 id="accuracy-title" class="text-xl font-semibold">Accuracy</h2>
          <p class="mt-1 text-sm text-muted">Correct answers · Last 7 days</p>
          <InsightsBarChart :description="accuracyDescription" :points="accuracyPoints" :maximum="100" suffix="%" />
        </section>
      </div>

      <div class="dashboard-lists">
        <section class="tracer-panel tracer-dashboard-panel" aria-labelledby="recent-insights-title">
          <h2 id="recent-insights-title" class="text-xl font-semibold">Recent studying</h2>
          <ul v-if="recentSessions.length" class="divided-list">
            <li v-for="session in recentSessions" :key="session.id" class="tracer-dashboard-row">
              <span class="tracer-dashboard-icon bg-tracer-nav-orange text-tracer-nav-orange-text">
                <AppIcon name="cards" />
              </span>
              <div class="min-w-0 flex-1">
                <NuxtLink v-if="sets.some(set => set.id === session.setId)" :to="`/set/${session.setId}`" class="block truncate font-semibold hover:underline">{{ setTitle(session.setId) }}</NuxtLink>
                <p v-else class="truncate font-semibold">{{ setTitle(session.setId) }}</p>
                <p class="mt-1 text-sm capitalize text-muted">{{ session.mode === 'practice' ? 'Practice' : session.mode }} · {{ formatDate(session.endedAt) }}</p>
              </div>
              <div class="shrink-0 text-right text-sm">
                <p class="font-semibold" :class="accuracyClass(session.attempted ? session.correct / session.attempted * 100 : null)">{{ session.attempted ? `${Math.round(session.correct / session.attempted * 100)}% accuracy` : 'Unrated session' }}</p>
                <p class="mt-1 text-muted">{{ formatDuration(session.durationSeconds) }}</p>
              </div>
            </li>
          </ul>
          <div v-else class="recent-empty">
            <EmptyIllustration kind="history" />
            <div class="flex flex-col items-center justify-center gap-3 text-center">
              <p class="max-w-72 text-balance text-sm text-muted">
                {{ setId ? "You haven't studied this set." : 'No study sessions yet.' }}
              </p>
              <AppButton v-if="setId" :to="`/set/${setId}`">Study now</AppButton>
            </div>
          </div>
        </section>

        <section class="tracer-panel tracer-dashboard-panel !bg-tracer-nav-purple/60" aria-labelledby="tips-title">
          <div class="tracer-dashboard-header">
            <h2 id="tips-title" class="text-xl font-semibold">Study suggestions</h2>
            <AppButton variant="white" :disabled="tipsBusy" @click="refreshTips"><MobileActionLabel icon="refresh">{{ tipsBusy ? 'Generating…' : 'Generate AI tips' }}</MobileActionLabel></AppButton>
          </div>
          <p v-if="tipsError" class="mt-3 text-sm text-warning">{{ tipsError }}</p>
          <p v-else-if="tipsStatus" class="mt-3 text-sm text-muted" role="status">{{ tipsStatus }}</p>
          <ul>
            <li v-for="tip in displayedTips" :key="tip" class="tracer-dashboard-row leading-relaxed">
              <span class="tracer-dashboard-icon bg-tracer-nav-purple text-tracer-nav-purple-text"><Sparkles :size="18" aria-hidden="true" /></span>
              <p class="min-w-0 wrap-break-word text-sm">{{ tip }}</p>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </main>
</template>
<script setup lang="ts">
import { accuracyClass } from '~/utils/accuracy'
import Info from '@lucide/vue/dist/esm/icons/info.mjs'
import Sparkles from '@lucide/vue/dist/esm/icons/sparkles.mjs'
import { createFoldersRepo, createProfileRepo, createSetsRepo, createSettingsRepo, useTracerDb, type FlashcardSetListItem, type SetFolder } from '~/composables/db'
import { listStudySessions, type StudySession } from '~/composables/study-insights'
import { useStudyStreak } from '~/composables/study-streak'
const view = ref('overview')
const streak = useStudyStreak()
const loading = ref(true), error = ref(''), folderId = ref(''), setId = ref(''), tipsBusy = ref(false), tipsError = ref(''), tipsStatus = ref('')
const folders = ref<SetFolder[]>([]), sets = ref<FlashcardSetListItem[]>([]), sessions = ref<StudySession[]>([]), tips = ref<string[]>([])
const tipsOwner = ref('guest')
const filteredSets = computed(() => sets.value.filter(s => !folderId.value || s.folderId === folderId.value))
watch(folderId, () => { if (!filteredSets.value.some(s => s.id === setId.value)) setId.value = '' })
const selected = computed(() => sessions.value.filter(s => (!setId.value || s.setId === setId.value) && (!folderId.value || sets.value.some(set => set.id === s.setId && set.folderId === folderId.value))))
const recentSessions = computed(() => selected.value.slice(0, 5))
function setTitle(id: string) { return sets.value.find(set => set.id === id)?.title || 'Set no longer in library' }
function formatDate(value: string) { return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
function formatDuration(seconds: number) { return seconds < 60 ? `${seconds} sec` : `${Math.round(seconds / 60)} min` }
const total = computed(() => {
  const result = selected.value.reduce((a, s) => ({ seconds: a.seconds + s.durationSeconds, correct: a.correct + s.correct, attempted: a.attempted + s.attempted }), { seconds: 0, correct: 0, attempted: 0 })
  if (!setId.value && !folderId.value) result.seconds = Object.values(streak.days.value).reduce((sum, seconds) => sum + seconds, 0)
  return result
})
const accuracy = computed(() => total.value.attempted ? `${Math.round(total.value.correct / total.value.attempted * 100)}%` : '—')
const days = computed(() => streak.week.value.map(day => {
  const date = new Date(day.date); date.setHours(0, 0, 0, 0)
  const next = new Date(date); next.setDate(next.getDate() + 1)
  const rows = selected.value.filter(s => { const time = new Date(s.endedAt).getTime(); return time >= date.getTime() && time < next.getTime() })
  const attempted = rows.reduce((n, s) => n + s.attempted, 0)
  const correct = rows.reduce((n, s) => n + s.correct, 0)
  const seconds = !setId.value && !folderId.value ? day.seconds : rows.reduce((n, s) => n + s.durationSeconds, 0)
  return {
    key: date.toISOString(),
    label: date.toLocaleDateString(undefined, { weekday: 'short' }),
    seconds,
    minutes: Math.round(seconds / 60),
    sessions: rows.length,
    attempted,
    correct,
    accuracy: attempted ? Math.round(correct / attempted * 100) : 0,
  }
}))
const metrics = computed(() => {
  const { seconds, sessions, attempted, correct } = days.value.reduce((sum, day) => ({
    seconds: sum.seconds + day.seconds,
    sessions: sum.sessions + day.sessions,
    attempted: sum.attempted + day.attempted,
    correct: sum.correct + day.correct,
  }), { seconds: 0, sessions: 0, attempted: 0, correct: 0 })
  return [
    { label: 'Study time', value: seconds >= 3600 ? `${Math.round(seconds / 3600)} h` : formatDuration(seconds) },
    { label: 'Accuracy', color: accuracyClass(attempted ? correct / attempted * 100 : null), value: attempted ? `${Math.round(correct / attempted * 100)}%` : '—' },
    { label: 'Sessions', value: String(sessions) },
    { label: 'Questions answered', value: String(attempted) },
  ]
})
const timePoints = computed(() => days.value.map(({ key, label, minutes }) => ({ key, label, value: minutes })))
const accuracyPoints = computed(() => days.value.map(day => ({ key: day.key, label: day.label, color: accuracyClass(day.attempted ? day.accuracy : null), value: day.attempted ? day.accuracy : null })))
const maxMinutes = computed(() => {
  const peak = Math.max(1, ...days.value.map(day => day.minutes))
  const step = peak <= 10 ? 2 : 10
  return Math.ceil(peak / step) * step
})
const timeDescription = computed(() => days.value.map(d => `${d.label}: ${d.minutes} ${d.minutes === 1 ? 'minute' : 'minutes'}`).join(', '))
const accuracyDescription = computed(() => days.value.map(d => `${d.label}: ${d.attempted ? `${d.accuracy}%` : 'no answers'}`).join(', '))
const tipsKey = computed(() => `tracer:insights:tips:v2:${tipsOwner.value}:${folderId.value}:${setId.value}:${selected.value.length}:${selected.value[0]?.endedAt ?? ''}`)
watch(tipsKey, () => { if (!loading.value) loadCachedTips() })
onMounted(load)
async function load() {
  loading.value = true; error.value = ''
  try {
    const db = await useTracerDb()
    const [nextSets, nextFolders, nextSessions, profile] = await Promise.all([createSetsRepo(db).list(), createFoldersRepo(db).list(), listStudySessions(), createProfileRepo(db).get()])
    tipsOwner.value = profile?.supabaseUserId || profile?.id || 'guest'
    sets.value = nextSets; folders.value = nextFolders; sessions.value = nextSessions
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Could not load insights.' }
  finally { loading.value = false }
  if (!error.value) loadCachedTips()
}
function suggestedTips() {
  const subset = filteredSets.value.filter(s => !setId.value || s.id === setId.value)
  const weakest = subset.map(set => {
    const rows = selected.value.filter(s => s.setId === set.id)
    const attempted = rows.reduce((n, row) => n + row.attempted, 0)
    return { set, attempted, accuracy: attempted ? rows.reduce((n, row) => n + row.correct, 0) / attempted : 1 }
  }).filter(row => row.attempted > 0).sort((a, b) => a.accuracy - b.accuracy)[0]
  return [weakest ? `Review ${weakest.set.title} next. It has your lowest recorded accuracy (${Math.round(weakest.accuracy * 100)}%).` : 'Start with a short flashcard session, then take a test to establish a baseline.',
    total.value.attempted && total.value.correct / total.value.attempted < .7 ? 'Try a second pass through missed cards before moving to a new set.' : 'Space your next review across a few days to help recall last longer.',
    'Aim for a focused 10–15 minute session and check your accuracy afterward.',
    'Explain one tricky answer in your own words before flipping the card.',
    'Shuffle the cards and check whether you can recall each answer out of order.',
  ]
}
// Keep older three-tip caches useful without spending another AI request.
const displayedTips = computed(() => {
  const unique = new Set(tips.value)
  if (unique.size < 5) suggestedTips().forEach(tip => unique.add(tip))
  return [...unique].slice(0, 5)
})
function loadCachedTips() {
  tipsError.value = ''
  tipsStatus.value = ''
  tips.value = []
  try {
    const cached = JSON.parse(localStorage.getItem(tipsKey.value) || 'null')
    if (cached && Date.now() - cached.at < 7 * 86400000 && Array.isArray(cached.tips)) {
      tips.value = cached.tips
    }
  } catch {}
}

async function refreshTips() {
  if (tipsBusy.value) return
  tipsError.value = ''
  tipsStatus.value = ''
  const key = tipsKey.value
  tipsBusy.value = true
  try {
    const scope = setId.value ? sets.value.find(s => s.id === setId.value)?.title : folderId.value ? folders.value.find(f => f.id === folderId.value)?.name : 'all sets'
    const prompt = `Give exactly five distinct, concise, actionable study suggestions, one per line, with no numbering. Scope: ${scope}. Sessions: ${selected.value.length}; accuracy: ${accuracy.value}; study minutes: ${Math.round(total.value.seconds / 60)}. Set performance: ${filteredSets.value.slice(0, 12).map(set => { const rows = selected.value.filter(s => s.setId === set.id); const attempted = rows.reduce((n, s) => n + s.attempted, 0); return `${set.title}: ${attempted} attempts, ${attempted ? Math.round(rows.reduce((n, s) => n + s.correct, 0) / attempted * 100) : 0}% accuracy` }).join('; ')}. Do not claim knowledge of individual question content.`
    const db = await useTracerDb(), settings = await createSettingsRepo(db).get()
    if (key !== tipsKey.value) return
    let response = ''
    if (!settings.defaultModelId || settings.defaultModelId === 'builtin:auto') {
      response = await (await import('~/composables/ai/builtin/client')).builtinGenerate({ operation: 'chat', input: { messages: [{ role: 'user', content: prompt }], context: 'Personal study insights based only on the supplied aggregate study statistics.', title: 'Insights', route: '/insights' } })
    } else {
      const { resolveAiModel } = await import('~/composables/ai/registry')
      const { generateText } = await import('ai')
      const model = await resolveAiModel([settings.defaultModelId, ...settings.fallbackModelIds])
      response = (await generateText({ model, prompt })).text || ''
    }
    const parsed = response.split('\n').map(line => line.replace(/^\s*[-*\d.)]+\s*/, '').trim()).filter(Boolean).slice(0, 5)
    if (!parsed.length) throw new Error('The model returned no suggestions.')
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), tips: parsed })) } catch {}
    if (key === tipsKey.value) {
      tips.value = parsed
      tipsStatus.value = 'AI suggestions refreshed just now.'
    }
  } catch (cause) { if (key === tipsKey.value) tipsError.value = cause instanceof Error ? `Could not refresh AI suggestions: ${cause.message}` : 'Could not refresh AI suggestions. Showing study suggestions based on your progress.' }
  finally { tipsBusy.value = false }
}
</script>

<style scoped>
/* Through the bottom of the fifth recent session, including four row gaps. */
.dashboard-lists { --dashboard-list-min: 344px; }
.recent-empty {
  padding-bottom: 16px;
  display: grid;
  flex: 1;
  grid-template-rows: minmax(120px, 14rem) auto;
  align-content: center;
  row-gap: 4px;
  min-height: 250px;
}
.recent-empty > svg { min-height: 0; }
.insights-time {
  --chart-bar: #e9aa99;
  --chart-accent: var(--tracer-accuracy);
}
</style>

<template>
  <main>
    <CreateModeSwitcher />
    <AiErrorModal :open="aiErrorOpen" :error="aiError" from="/create/synthesize" @close="closeAiError" />
    <div class="tracer-content grid gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <CreateModeIcon name="synthesize" class="h-10 w-10 shrink-0" />
          <h1 class="tracer-page-title">{{ t('home.synthesize') }}</h1>
        </div>

        <AppButton ui variant="solid"
          type="button"

          :disabled="createDisabled"
          @click="onCreate"
         size="md">
          <LoadingSpinner v-if="busy" size="sm" />
          <template v-else>{{ t('common.create') }}</template>
        </AppButton>
      </div>

      <div
        v-if="isWebPreview"
        class="rounded-(--tracer-radius-surface) bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
        role="status"
        aria-live="polite"
      >
        Synthesize requires the desktop app (Tauri) for vault + database access.
      </div>

      <div class="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section class="tracer-panel grid min-w-0 gap-3 p-4" aria-label="Choose source sets">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-base font-semibold">{{ t('create.sourceSets') }}</h2>
            <span class="text-sm text-muted tabular-nums">{{ filteredSets.length }}</span>
          </div>
          <label class="sr-only" for="synth-search">{{ t('nav.search') }}</label>
          <UInput
            id="synth-search"
            v-model="query"
            type="search"
            autocomplete="off"
            :placeholder="t('create.searchSetsPlaceholder')"
            class="w-full"
          />

          <p v-if="loadError" class="text-sm text-red-700 dark:text-red-300">{{ loadError }}</p>
          <LoadingSpinner v-else-if="loading" centered />
          <p v-else-if="sets.length === 0" class="text-sm text-muted">
            No sets yet. Create one first.
            <NuxtLink class="ms-1 underline" to="/create/basic">{{ t('create.basicTitle') }}</NuxtLink>
          </p>
          <p v-else-if="filteredSets.length === 0" class="text-sm text-muted">{{ t('nav.noResults') }}</p>
          <ul
            v-else
            class="tracer-library-scroll grid max-h-[min(17rem,40vh)] gap-2 overflow-y-auto overscroll-contain rounded-(--tracer-radius-control) p-1 lg:max-h-[min(30rem,55vh)]"
            tabindex="0"
            aria-label="Available source sets"
          >
            <li v-for="set in filteredSets" :key="set.id" class="min-w-0">
              <div
                class="flex min-h-12 items-center justify-between gap-2 rounded-(--tracer-radius-control) ps-3 pe-1"
                :class="isSelected(set.id) ? 'bg-elevated' : 'bg-default'"
              >
                <span class="min-w-0 wrap-break-word text-sm font-medium">{{ set.title }}</span>
                <AppButton
                  ui
                  color="neutral"
                  variant="ghost"
                  type="button"
                  class="shrink-0"
                  :aria-label="`${t(isSelected(set.id) ? 'common.remove' : 'common.add')} ${set.title}`"
                  :disabled="busy || isWebPreview"
                  @click="toggleSelected(set.id)"
                >
                  <AppIcon v-if="!isSelected(set.id)" name="plus" />
                  <template v-else>{{ t('common.remove') }}</template>
                </AppButton>
              </div>
            </li>
          </ul>
        </section>

        <aside class="tracer-panel grid min-w-0 gap-5 p-4 lg:sticky lg:top-20">
          <section class="grid gap-2" aria-label="Theme">
            <label for="synth-theme" class="text-base font-semibold">
              {{ t('create.theme') }} <span class="text-sm font-normal text-muted">({{ t('common.optional') }})</span>
            </label>
            <UInput
              id="synth-theme"
              v-model="theme"
              type="text"
              autocomplete="off"
              :placeholder="t('create.themePlaceholder')"
              class="w-full"
            />
          </section>

          <section class="grid gap-3" aria-label="Selected sets">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-base font-semibold">{{ t('create.selected') }}</h2>
              <span class="text-sm text-muted tabular-nums">{{ selectedSets.length }}</span>
            </div>
            <p v-if="!selectedSets.length" class="text-sm text-muted">
              {{ t('create.searchAndSelect') }}
            </p>
            <ul v-else class="tracer-library-scroll grid max-h-72 gap-2 overflow-y-auto rounded-(--tracer-radius-control) p-1">
              <li
                v-for="set in selectedSets"
                :key="set.id"
                class="flex min-w-0 items-center justify-between gap-2 rounded-(--tracer-radius-control) bg-default ps-3 pe-1"
              >
                <span class="min-w-0 wrap-break-word text-sm font-medium">{{ set.title }}</span>
                <AppButton
                  ui
                  color="neutral"
                  variant="ghost"
                  type="button"
                  class="shrink-0 text-muted"
                  :aria-label="`${t('common.remove')} ${set.title}`"
                  :disabled="busy || isWebPreview"
                  @click="removeSelected(set.id)"
                >
                  {{ t('common.remove') }}
                </AppButton>
              </li>
            </ul>
            <p v-if="formError" class="text-sm text-red-700 dark:text-red-300">{{ formError }}</p>
          </section>
        </aside>
      </div>

      <section
        v-if="rawOutput"
        class="tracer-panel grid gap-3 p-4"
        aria-label="AI output"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-base font-semibold">{{ t('create.aiOutput') }}</h2>

          <div class="shrink-0 flex flex-wrap gap-2">
            <AppButton ui
              type="button"
              class="inline-flex items-center bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
              :disabled="!rawOutput"
              @click="copyRaw"
            >
              <AppIcon name="copy" class="mr-1 inline-block align-middle" />{{ t('common.copy') }}
            </AppButton>
            <AppButton ui
              type="button"

              :disabled="!rawOutput"
              @click="selectAllRaw"
             size="md">
              {{ t('common.selectAll') }}
            </AppButton>
          </div>
        </div>

        <p v-if="rawMessage" class="text-sm text-muted">
          {{ rawMessage }}
        </p>

        <div>
          <label class="sr-only" for="ai-raw-output">{{ t('create.rawOutput') }}</label>
          <UTextarea
            id="ai-raw-output"
            ref="rawTextareaEl"
            readonly
            :rows="10"
            class="w-full"
            :value="rawOutput"
            @focus="selectAllRaw"
          />
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { isWebPreviewRuntime } from "~/src/composables/platform/web";
import { lockGetStatus } from '~/src/composables/lock'
import {
  createProfileRepo,
  createSettingsRepo,
  createSetsRepo,
  useTracerDb,
  type FlashcardSet,
  type FlashcardSetListItem,
  type Uuid
} from '~/src/composables/db'
import { syncPrivateSets } from '~/src/composables/private-set-sync'
import { useLockSession } from '~/src/composables/lock-session'
import { parseTermsDelimited, TsvParseError, normalizeTerms, TermsValidationError } from '~/src/composables/db/validators'
import { normalizeAiError, aiErrorForMissingDefaultModel, type AiErrorUx } from '~/src/composables/ai/ux-errors'
import { hasTauriRuntime } from '~/src/composables/tauri'
import { filterSetSearch } from '~/src/composables/search/set-search'
import { useAppLanguage } from '~/src/composables/language'

const router = useRouter()
const { t } = useAppLanguage()
const { unlockedThisSession, markLocked, markUnlocked } = useLockSession()

const hasTauriInternals = hasTauriRuntime()

const isWebPreview = computed(() => isWebPreviewRuntime())

const loading = ref(false)
const loadError = ref<string | null>(null)
const sets = ref<FlashcardSetListItem[]>([])

const query = ref('')
const theme = ref('')
const selectedIds = ref<Uuid[]>([])

const busy = ref(false)
const formError = ref<string | null>(null)

const rawOutput = ref<string | null>(null)
const rawMessage = ref<string | null>(null)
const rawTextareaEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)

const aiError = ref<AiErrorUx | null>(null)
const aiErrorOpen = ref(false)

function showAiError(err: unknown) {
  aiError.value = normalizeAiError(err)
  aiErrorOpen.value = true
}

function closeAiError() {
  aiErrorOpen.value = false
}

const filteredSets = computed(() => {
  return filterSetSearch(sets.value, query.value)
})

function isSelected(id: Uuid) {
  return selectedIds.value.includes(id)
}

function toggleSelected(id: Uuid) {
  if (isSelected(id)) {
    selectedIds.value = selectedIds.value.filter((x) => x !== id)
    return
  }
  selectedIds.value = [...selectedIds.value, id]
}

function removeSelected(id: Uuid) {
  selectedIds.value = selectedIds.value.filter((x) => x !== id)
}

const selectedSets = computed(() => {
  const byId = new Map(sets.value.map((s) => [s.id, s] as const))
  return selectedIds.value.map((id) => byId.get(id)).filter((v): v is FlashcardSetListItem => !!v)
})

const createDisabled = computed(() => busy.value || isWebPreview.value || selectedIds.value.length === 0)

async function loadSets() {
  loading.value = true
  loadError.value = null
  try {
    const db = await useTracerDb()
    const repo = createSetsRepo(db)
    sets.value = await repo.list()
  } catch {
    loadError.value = 'Failed to load sets.'
  } finally {
    loading.value = false
  }
}

function tsvCell(s: string) {
  return s.split('\r').join('').split('\n').join('\\n').split('\t').join(' ').trim()
}

function buildInputTsv(sourceSets: FlashcardSet[]) {
  const header = ['term', 'definition'].join('\t')
  const rows: string[] = []
  for (const s of sourceSets) {
    for (const t of s.terms) {
      rows.push([tsvCell(t.front), tsvCell(t.back)].join('\t'))
    }
  }
  return [header, ...rows].join('\n')
}

function combineSourceTerms(sourceSets: FlashcardSet[]) {
  return normalizeTerms(sourceSets.flatMap((set) => set.terms.map((term) => ({
    front: term.front,
    back: term.back,
    frontImage: term.frontImage ?? null,
    backImage: term.backImage ?? null
  }))))
}

function synthesisTitle() {
  const t = theme.value.trim()
  if (t) return `Synthesis · ${t}`
  return 'Synthesis'
}

function synthesisDescription(sourceSets: FlashcardSetListItem[]) {
  const titles = sourceSets.map((s) => s.title).filter(Boolean)
  if (titles.length === 0) return null
  const list = titles.slice(0, 8).join(', ')
  const suffix = titles.length > 8 ? ` (+${titles.length - 8} more)` : ''
  return `Synthesized from: ${list}${suffix}`
}

function buildPrompt(args: { theme: string | null; inputTsv: string }) {
  const themeLine = args.theme ? `Theme: ${args.theme}\n` : ''
  return [
    'You are combining existing flashcards into one new set.',
    'Return ONLY TSV lines in the form: term<TAB>definition',
    'Rules:',
    '- Output TSV only. No prose, no markdown, no code fences.',
    '- One card per line.',
    '- Each line must contain exactly one tab separator.',
    '- Every line must have a non-empty term and a non-empty definition.',
    '- Do not include a header row.',
    '- Do not include numbering or bullets.',
    '- Do not include tabs inside term or definition (use spaces instead).',
    '- For math/science expressions, use LaTeX delimiters like $...$ or $$...$$.',
    '- Keep every supplied card. Do not turn a set title, category, or metadata into a card.',
    themeLine.trimEnd(),
    'Input TSV (term<TAB>definition):',
    args.inputTsv
  ]
    .filter((x) => x.length > 0)
    .join('\n')
}

function selectAllRaw() {
  const el = rawTextareaEl.value
  if (!el) return
  el.focus()
  el.select()
}

async function copyRaw() {
  rawMessage.value = null
  const text = rawOutput.value
  if (!text) return

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      rawMessage.value = 'Copied to clipboard.'
      return
    }
  } catch {
  }

  selectAllRaw()
  rawMessage.value = 'Select the text and copy it manually.'
}

async function onCreate() {
  formError.value = null
  rawMessage.value = null
  rawOutput.value = null
  aiError.value = null
  aiErrorOpen.value = false
  if (busy.value) return

  if (isWebPreview.value) {
    formError.value = 'Synthesize is not available in web preview.'
    return
  }

  if (selectedIds.value.length === 0) {
    formError.value = 'Select at least one set.'
    return
  }

  busy.value = true
  try {
    const db = await useTracerDb()
    const settingsPromise = createSettingsRepo(db).get()
    const setsRepo = createSetsRepo(db)
    const sourceSetsPromise = Promise.all(selectedIds.value.map((id) => setsRepo.get(id)))

    const settings = await settingsPromise
    const sourceSets = (await sourceSetsPromise).filter((s): s is FlashcardSet => !!s)
    if (sourceSets.length === 0) {
      throw new Error('Selected sets could not be loaded.')
    }

    const selectedTheme = theme.value.trim()
    let terms = combineSourceTerms(sourceSets)

    if (selectedTheme) {
      if (!settings.defaultModelId) {
        aiError.value = aiErrorForMissingDefaultModel()
        aiErrorOpen.value = true
        return
      }

      const inputTsv = buildInputTsv(sourceSets)
      const prompt = buildPrompt({ theme: selectedTheme, inputTsv })
      const [{ resolveAiModel }, { generateText }] = await Promise.all([
        import('~/src/composables/ai/registry'), import('ai')
      ])
      const modelPromise = resolveAiModel([settings.defaultModelId, ...settings.fallbackModelIds])
      const model = await modelPromise
      const res = settings.defaultModelId === 'builtin:auto'
        ? { text: await (await import('~/src/composables/ai/builtin/client')).builtinGenerate({ operation: 'synthesize', input: { inputTsv, theme: selectedTheme } }) }
        : await generateText({ model, prompt })
      const text = (res.text ?? '').trim()

      rawOutput.value = res.text ?? ''

      let termInputs = parseTermsDelimited(text, {
        delimiter: 'tab',
        allowContinuationLines: true
      })
      termInputs = termInputs.map((t) => ({
        front: t.front.split('\t').join(' ').trim(),
        back: t.back.split('\t').join(' ').trim()
      }))
      terms = normalizeTerms(termInputs)
    }

    const id = crypto.randomUUID() as Uuid
    await setsRepo.create({
      id,
      title: synthesisTitle(),
      description: synthesisDescription(selectedSets.value),
      terms
    })
    void syncPrivateSets().catch(() => false)

    await router.replace(`/set/${id}`)
  } catch (e: unknown) {
    if (e instanceof TsvParseError || e instanceof TermsValidationError) {
      showAiError(e)
    } else {
      showAiError(e)
    }
  } finally {
    busy.value = false
    await nextTick()
    if (rawOutput.value) rawTextareaEl.value?.textareaRef?.focus()
  }
}

onMounted(async () => {
  if (isWebPreview.value) {
    sets.value = []
    loading.value = false
    loadError.value = null
    return
  }
  try {
    const status = await lockGetStatus()
    const db = await useTracerDb()

    const profile = await createProfileRepo(db).get()
    if (!profile || !status.has_verifier) {
      markLocked()
      await router.replace('/first-run')
      return
    }

    const settings = await createSettingsRepo(db).get()

    if (settings.startupLockEnabled && status.requires_unlock) {
      if (!unlockedThisSession.value) {
        markLocked()
        await router.replace('/unlock')
        return
      }
    } else if (status.can_auto_unlock) {
      markUnlocked()
    }

    await loadSets()
    return
  } catch {
    markLocked()
    await router.replace('/unlock')
  }
})
</script>

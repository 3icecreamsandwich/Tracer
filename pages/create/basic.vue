<template>
  <main>
    <CreateModeSwitcher />
    <AiErrorModal
      :open="factCheckAiErrorOpen"
      :error="factCheckAiError"
      :from="'/create/basic'"
      :show-retry="true"
      @close="closeFactCheckAiError"
      @retry="retryFactCheck"
    />
    <div class="tracer-content tracer-content-form grid gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <CreateModeIcon name="basic" class="h-10 w-10 shrink-0" />
          <h1 class="tracer-page-title">{{ t('home.basic') }}</h1>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <AppButton color="secondary" aria-label="Delete all inputs" :disabled="busy || factCheckBusy" @click="clearInputsOpen = true"><AppIcon name="trash" /></AppButton>
          <AppButton color="secondary" aria-label="Import" :disabled="busy || factCheckBusy" @click="openImport"><AppIcon name="file-input" /></AppButton>
          <AppButton color="secondary" :aria-label="t('factCheck.title')" :title="t('factCheck.title')" :disabled="busy || factCheckBusy" @click="onFactCheck">
            <LoadingSpinner v-if="factCheckBusy" size="sm" :label="t('factCheck.loading')" />
            <template v-else>
              <AppIcon name="certificate" class="md:hidden" />
              <span class="hidden md:inline">{{ t('factCheck.title') }}</span>
            </template>
          </AppButton>
          <AppButton ui variant="solid"
            type="button"

            :disabled="busy || factCheckBusy"
            @click="onCreate"
           size="md">
            <LoadingSpinner v-if="busy" size="sm" />
            <template v-else><MobileActionLabel icon="check">{{ t('common.create') }}</MobileActionLabel></template>
          </AppButton>
        </div>
      </div>

      <div class="basic-metadata tracer-panel grid gap-3 p-3">
        <div>
          <label class="mb-1.5 block text-sm font-bold" for="set-title">{{ t('create.title') }}</label>
          <UInput
            id="set-title"
            ref="titleEl"
            v-model="title"
            type="text"
            autocomplete="off"
            class="w-full"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-bold" for="set-description">{{ t('create.description') }}</label>
          <UTextarea
            id="set-description"
            v-model="description"
            :rows="2"
            autoresize
            :ui="{ base: 'min-h-16 resize-none [field-sizing:content]' }"
            class="w-full"
          />
        </div>
      </div>

      <AppDialog :open="clearInputsOpen" title="Delete all inputs?" close-label="Cancel" @close="clearInputsOpen = false"><p>Your current Basic draft will be cleared.</p><div class="mt-4 flex gap-2"><AppButton color="secondary" @click="clearInputsOpen = false">Cancel</AppButton><AppButton @click="clearInputs">Delete all inputs</AppButton></div></AppDialog>

      <LazyFactCheckPanel
        v-if="factCheckBusy || factCheckResponse"
        :busy="factCheckBusy"
        :response="factCheckResponse"
      />

      <section class="grid gap-3" aria-labelledby="basic-cards-heading">
        <h2 id="basic-cards-heading" class="text-base font-semibold">{{ t('create.cards') }}</h2>

        <p v-if="formError" class="text-sm text-red-700 dark:text-red-300">
          {{ formError }}
        </p>

        <article
          v-for="(card, idx) in cards"
          :key="card.key"
          class="basic-card tracer-panel grid gap-1.5 p-3"
        >
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm text-muted">{{ t('create.card', { number: idx + 1 }) }}</h3>
            <AppButton
              v-if="cards.length > 1"
              ui
              variant="ghost"
              type="button"
              class="text-muted"
              :disabled="busy"
              :aria-label="t('common.remove')"
              :title="t('common.remove')"
              @click="removeCard(idx)"
            >
              <AppIcon name="trash" />
            </AppButton>
          </div>

          <DraftCardFields
            :model-value="card"
            @update:model-value="cards[idx] = $event"
            :card-number="idx + 1"
            :busy="busy"
            @insert-card="appendCardAndFocus(idx + 1)"
            @open-image-picker="openImagePicker"
            @image-picked="onImagePicked"
          />
        </article>

        <AppButton
          ui
          type="button"
          class="justify-self-start"
          :disabled="busy"
          @click="appendCardAndFocus(cards.length)"
        >
          <AppIcon name="plus" />
          <span class="max-md:sr-only">{{ t('create.addCard') }}</span>
        </AppButton>
      </section>
    </div>

    <BaseModal
      :open="Boolean(isImportOpen)"
      title="Import cards"
      title-class="text-3xl font-semibold"
      panel-class="max-w-2xl"
      :close-label="t('common.close')"
      @close="closeImport"
    >
      <div class="mt-3">
        <label class="sr-only" for="import-cards">{{ t('create.cards') }} · {{ t('common.import') }}</label>
        <UTextarea
          id="import-cards"
          ref="importTextareaEl"
          v-model="importText"
          :rows="10"
          :placeholder="'term\tdefinition\nterm\tdefinition'"
          class="w-full"
        />
      </div>
      <p v-if="importError" class="mt-3 text-sm text-red-700 dark:text-red-300">
        {{ importError }}
      </p>
      <div v-else-if="importPreview" class="mt-3 rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <p class="font-medium text-slate-900 dark:text-white">{{ importPreview.rows.length }} card{{ importPreview.rows.length === 1 ? '' : 's' }} ready to import</p>
        <ul class="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
          <li v-for="row in importPreview.rows.slice(0, 3)" :key="`${row.front}\u0000${row.back}`" class="truncate">
            <span class="font-medium">{{ row.front }}</span><span aria-hidden="true"> — </span>{{ row.back }}
          </li>
        </ul>
      </div>
      <div class="mt-4 flex flex-wrap gap-2">
        <AppButton ui
          type="button"
          class="inline-flex items-center bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
          :disabled="busy || !importText.trim()"
          @click="importFromText"
        >
          {{ t('common.import') }} {{ t('create.cards') }}
        </AppButton>
      </div>
    </BaseModal>

    <DuplicateCardsDialog
      :open="duplicateReviewOpen"
      :issues="duplicateIssues"
      @cancel="closeDuplicateReview"
      @confirm="confirmDuplicateReview"
    />
  </main>
</template>

<script setup lang="ts">
import { toErrorMessage } from '~/src/utils/error-message'
import { lockGetStatus } from '~/src/composables/lock'
import { useLockSession } from '~/src/composables/lock-session'
import { createProfileRepo, createSettingsRepo, createSetsRepo, useTracerDb } from '~/src/composables/db'
import { syncPrivateSets } from '~/src/composables/private-set-sync'
import { useAppLanguage } from '~/src/composables/language'
import { normalizeTerms, parseTermsDelimited, type TermInput, TermsValidationError } from '~/src/composables/db/validators'
import { createBlankDraftCard, useDraftCards } from '~/src/composables/cards/draft-cards'
import { useFactCheck } from '~/src/composables/ai/use-fact-check'

const { language, t } = useAppLanguage()

const router = useRouter()
const { unlockedThisSession, markLocked, markUnlocked } = useLockSession()

const clearInputsOpen = ref(false)
function clearInputs() {
  title.value = ''; description.value = ''
  cards.value = [createBlankDraftCard()]
  formError.value = null; clearInputsOpen.value = false
}
const title = ref('')
const description = ref('')

const busy = ref(false)
const defaultModelId = ref<string | null>(null)
const fallbackModelIds = ref<string[]>([])
const formError = ref<string | null>(null)
const {
  cards,
  appendCardAndFocus,
  removeCard,
  duplicateReviewOpen,
  duplicateIssues,
  requestDuplicateReview,
  closeDuplicateReview,
  confirmDuplicateReview,
  openImagePicker,
  onImagePicked,
} = useDraftCards(formError)
const isImportOpen = ref(false)
const importText = ref('')
const importError = ref<string | null>(null)

const titleEl = ref<{ inputRef: HTMLInputElement } | null>(null)
const importTextareaEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)

const {
  busy: factCheckBusy,
  response: factCheckResponse,
  aiError: factCheckAiError,
  aiErrorOpen: factCheckAiErrorOpen,
  run: runFactCheck,
  retry: retryFactCheck,
  closeAiError: closeFactCheckAiError
} = useFactCheck({ language, defaultModelId, fallbackModelIds })

async function onFactCheck() {
  await runFactCheck({
    title: title.value,
    description: description.value,
    cards: cards.value.map((card) => ({ front: card.front, back: card.back }))
  })
}

function appendImportedCards(termInputs: TermInput[]) {
  const existingCards = cards.value.filter(
    (card) => card.front.trim() || card.back.trim() || card.frontImage || card.backImage
  )
  cards.value = [
    ...existingCards,
    ...termInputs.map((term) => ({
      key: crypto.randomUUID(),
      front: term.front,
      back: term.back,
      frontImage: term.frontImage ?? null,
      backImage: term.backImage ?? null
    }))
  ]
}

function openImport() {
  importError.value = null
  isImportOpen.value = true
  nextTick(() => importTextareaEl.value?.textareaRef?.focus())
}

function closeImport() {
  isImportOpen.value = false
  importError.value = null
}

const importPreview = computed(() => {
  const raw = importText.value.trim()
  if (!raw) return null
  try {
    return { rows: parseTermsDelimited(raw, { delimiter: 'auto' }) }
  } catch {
    return null
  }
})

function importCardsFromRawText(raw: string) {
  const rows = parseTermsDelimited(raw, { delimiter: 'auto' })
  appendImportedCards(rows)
  importText.value = ''
  closeImport()
  requestDuplicateReview()
}

function importFromText() {
  importError.value = null
  try {
    importCardsFromRawText(importText.value)
  } catch (e) {
    importError.value = toErrorMessage(e, 'Failed to import cards.')
  }
}

function validateInputs(): { title: string; description: string | null; termInputs: TermInput[] } {
  const t = title.value.trim()
  if (!t) {
    throw new Error('Title is required.')
  }

  const d = description.value.trim()
  const desc = d ? d : null

  const termInputs: TermInput[] = cards.value
    .filter((c) => c.front.trim() || c.back.trim() || c.frontImage || c.backImage)
    .map((c) => ({
      front: c.front,
      back: c.back,
      frontImage: c.frontImage ?? null,
      backImage: c.backImage ?? null
    }))

  if (termInputs.length === 0) {
    throw new Error('Add at least one card.')
  }

  // Normalize trims + validates non-empty + assigns ids.
  // We still keep the original drafts; normalized terms are for persistence.
  normalizeTerms(termInputs)

  return { title: t, description: desc, termInputs }
}

async function onCreate(skipDuplicateReview = false) {
  formError.value = null
  if (busy.value) return
  try {
    const { title: t, description: desc, termInputs } = validateInputs()
    if (!skipDuplicateReview && requestDuplicateReview(() => void onCreate(true))) return
    busy.value = true
    const terms = normalizeTerms(termInputs)
    const db = await useTracerDb()
    const repo = createSetsRepo(db)
    const id = crypto.randomUUID()
    await repo.create({ id, title: t, description: desc, terms })
    void syncPrivateSets().catch(() => false)
    await router.replace(`/set/${id}`)
  } catch (e: unknown) {
    if (e instanceof TermsValidationError) {
      formError.value = e.message
    } else {
      formError.value = toErrorMessage(e, 'Failed to create set.')
    }
  } finally {
    busy.value = false
  }
}

function focusTitleIfUntouched() {
  // Startup can finish after the user has already begun entering cards.
  if (document.activeElement === document.body && !title.value) titleEl.value?.inputRef?.focus()
}

onMounted(async () => {
  // Preserve the startup lock gate pattern used by other pages.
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
    defaultModelId.value = settings.defaultModelId
    fallbackModelIds.value = settings.fallbackModelIds
    if (settings.startupLockEnabled && status.requires_unlock) {
      if (!unlockedThisSession.value) {
        markLocked()
        await router.replace('/unlock')
        return
      }
      await nextTick()
      focusTitleIfUntouched()
      return
    }

    if (status.can_auto_unlock) {
      markUnlocked()
    }

    await nextTick()
    focusTitleIfUntouched()
  } catch {
    markLocked()
    await router.replace('/unlock')
  }
})
</script>

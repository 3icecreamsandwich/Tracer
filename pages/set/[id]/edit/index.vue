<template>
  <main>
    <BaseModal :open="unpublishOpen" title="Unpublish set?" close-label="Close" :busy="unpublishBusy" @close="unpublishOpen = false">
      <p class="text-sm text-slate-600 dark:text-slate-300">This removes the set from the public catalog.</p>
      <p v-if="unpublishError" role="alert" class="mt-3 text-sm text-red-600">{{ unpublishError }}</p>
      <div class="mt-5 flex justify-end gap-2"><AppButton variant="white" :disabled="unpublishBusy" @click="unpublishOpen = false">Cancel</AppButton><AppButton variant="danger" :busy="unpublishBusy" @click="confirmUnpublish">Unpublish</AppButton></div>
    </BaseModal>
    <AiErrorModal
      :open="factCheckAiErrorOpen"
      :error="factCheckAiError"
      :from="route.fullPath"
      :show-retry="true"
      @close="closeFactCheckAiError"
      @retry="retryFactCheck"
    />
    <div class="tracer-content tracer-content-form">
      <div class="tracer-page-toolbar flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="tracer-page-title">{{ t('common.edit') }} {{ t('home.setKind') }}</h1>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-1.5">
          <AppButton
            v-if="(publication || isPublishedEdit) && !isWebPreview"
            ui
            color="secondary"
            class="edit-icon-button"
            :disabled="busy || initialLoading"
            aria-label="Unpublish"
            title="Unpublish"
            @click="unpublishOpen = true"
          >
            <AppIcon name="publish" :size="22" />
          </AppButton>
          <AppButton
            v-if="!isPublishedEdit"
            ui
            color="secondary"
            class="edit-icon-button"
            :disabled="busy || factCheckBusy || initialLoading || !setId"
            :aria-label="t('factCheck.title')"
            :title="t('factCheck.title')"
            @click="onFactCheck"
          >
            <LoadingSpinner v-if="factCheckBusy" size="sm" :label="t('factCheck.loading')" />
            <AppIcon v-else name="check" :size="22" />
          </AppButton>
          <AppButton
            v-if="!isPublishedEdit"
            ui
            color="secondary"
            class="edit-icon-button"
            :disabled="busy || factCheckBusy || initialLoading || !setId"
            :aria-label="t('common.delete')"
            :title="t('common.delete')"
            @click="openDelete"
          >
            <AppIcon name="trash" :size="22" />
          </AppButton>
          <AppButton
            color="primary"
            class="edit-update-button"
            :busy="busy"
            :disabled="factCheckBusy || initialLoading || Boolean(loadError) || !setId"
            @click="onUpdate()"
          >
            {{ t('common.update') }}
          </AppButton>
        </div>
      </div>

      <p v-if="draftRecovered" role="status" class="mt-4 text-sm text-amber-700 dark:text-amber-300">
        Recovered an unsaved draft. Review it before saving.
        <AppButton ui type="button" class="underline" :disabled="busy" @click="discardRecoveredDraft">Discard draft</AppButton>
      </p>
      <p v-if="publicationMessage" role="status" class="mt-4 text-sm">{{ publicationMessage }}</p>
      <p v-if="publicationLookupFailed" role="status" class="mt-4 text-sm text-slate-500">{{ t('public.loadFailed') }} <AppButton ui type="button" class="underline" @click="loadPublication">{{ t('common.retry') }}</AppButton></p>

      <p v-if="loadError" class="mt-6 text-sm text-red-700 dark:text-red-300">
        {{ loadError }}
      </p>

      <LoadingSpinner v-else-if="initialLoading" screen />
      <fieldset v-else :disabled="busy || factCheckBusy" class="mt-6 min-w-0 space-y-4">
        <p
          v-if="isWebPreview"
          class="rounded-[var(--tracer-radius-control)] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100"
        >
          Changes in this demo are not saved.
        </p>

        <div>
          <label class="block text-sm font-bold" for="set-title">{{ t('create.title') }}</label>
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
          <label class="block text-sm font-bold" for="set-description">{{ t('create.description') }}</label>
          <UTextarea
            id="set-description"
            ref="descriptionEl"
            v-model="description"
            :rows="2"
            class="w-full"
          />
        </div>

        <FactCheckPanel
          :busy="factCheckBusy"
          :response="factCheckResponse"
        />

        <div class="pt-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-sm font-bold text-slate-700 dark:text-slate-200">{{ t('create.cards') }}</h2>
            <span class="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {{ cards.length }}
            </span>
          </div>

          <p v-if="formError" class="mt-3 text-sm text-red-700 dark:text-red-300">
            {{ formError }}
          </p>

          <div class="mt-4 space-y-4">
            <div
              v-for="(card, idx) in cards"
              :key="card.key"
              class="tracer-panel p-4"
            >
              <div class="flex items-start justify-between gap-3">
                <p class="text-xs font-medium text-slate-500 dark:text-slate-400">{{ t('create.card', { number: idx + 1 }) }}</p>
                <AppButton
                  v-if="cards.length > 1"
                  ui
                  variant="ghost"
                  size="sm"
                  :disabled="busy"
                  :aria-label="t('common.remove')"
                  :title="t('common.remove')"
                  @click="removeCard(idx)"
                >
                  {{ t('common.remove') }}
                </AppButton>
              </div>

              <DraftCardFields
                v-model="cards[idx]"
                :card-number="idx + 1"
                :busy="busy"
                class="mt-3"
                editable-images
                @insert-card="appendCardAndFocus(idx + 1)"
                @open-image-picker="openImagePicker"
                @image-picked="onImagePicked"
                @remove-image="removeImage"
              />
            </div>
          </div>

          <div class="pt-4">
            <AppButton
              ui
              class="edit-icon-button"
              :disabled="busy"
              :aria-label="t('create.addCard')"
              :title="t('create.addCard')"
              @click="appendCardAndFocus(cards.length)"
            >
              <AppIcon name="plus" :size="22" />
            </AppButton>
          </div>
        </div>
      </fieldset>
    </div>

    <BaseModal
      :open="Boolean(deleteOpen)"
      :title="(t('edit.deleteSet'))"
      panel-class="max-w-lg"
      :close-label="t('common.close')"
      @close="closeDelete"
    >
      <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
        This deletes the set and its study guide from your account on all devices.
      </p>
      <div class="mt-4 flex flex-wrap justify-end gap-2">
        <AppButton ui
          type="button"
          class="inline-flex items-center border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
          :disabled="busy"
          @click="closeDelete"
        >
          {{ t('common.cancel') }}
        </AppButton>
        <AppButton ui
          type="button"
          class="inline-flex items-center border border-red-600 bg-white px-4 py-2.5 text-sm font-medium text-red-700 shadow-sm transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950/30 dark:focus-visible:ring-offset-slate-950"
          :disabled="busy"
          @click="onDelete"
        >
          {{ t('common.delete') }}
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
import { isWebPreviewRuntime } from "~/src/composables/platform/web";
import {
  getOwnedPublishedSet,
  getPublicationSettings,
  updateOwnedPublishedSet,
  updatePublishedSet,
  unpublishSet,
  type PublicationSettings,
} from '~/src/composables/published-sets'

import { readCache, writeCache } from '~/src/composables/cloud-library/cache'
import { libraryOwner } from '~/src/composables/cloud-library/client'
import { lockGetStatus } from '~/src/composables/lock'
import { useLockSession } from '~/src/composables/lock-session'
import { createProfileRepo, createSettingsRepo, createSetsRepo, useTracerDb } from '~/src/composables/db'
import { normalizeTerms, type TermInput, TermsValidationError } from '~/src/composables/db/validators'
import type { FlashcardSet, Uuid } from '~/src/composables/db/types'
import { hasTauriRuntime } from '~/src/composables/tauri'
import { useAppLanguage } from '~/src/composables/language'
import { createWebPreviewDemoSet } from '~/src/composables/demo-content'
import { useFactCheck } from '~/src/composables/ai/use-fact-check'
import { normalizeSetIconKey, normalizeSetIconTone, type SetIconKey, type SetIconTone } from '~/src/composables/set-icons'
import { createBlankDraftCard, useDraftCards, type DraftCard } from '~/src/composables/cards/draft-cards'

const route = useRoute()
const router = useRouter()
const { language, t } = useAppLanguage()
const { unlockedThisSession, markLocked, markUnlocked } = useLockSession()
const isWebPreview = computed(() => isWebPreviewRuntime() || route.params.id === 'demo')
const isPublishedEdit = computed(() => route.query.published === '1')

const setId = computed<Uuid | null>(() => {
  const raw = route.params.id
  return typeof raw === 'string' && raw.trim() ? (raw as Uuid) : null
})

const unpublishOpen = ref(false), unpublishBusy = ref(false), unpublishError = ref('')
async function confirmUnpublish() {
  const id = isPublishedEdit.value ? setId.value : publication.value?.id
  if (!id || unpublishBusy.value) return
  unpublishBusy.value = true; unpublishError.value = ''
  try {
    await unpublishSet(id)
    unpublishOpen.value = false; publication.value = null
    if (isPublishedEdit.value) await router.push('/public-sets')
    else publicationMessage.value = 'Set unpublished.'
  } catch (error) { unpublishError.value = error instanceof Error ? error.message : 'Could not unpublish the set.' }
  finally { unpublishBusy.value = false }
}
const publication = ref<PublicationSettings | null>(null)
const publicationMessage = ref('')
const publicationLookupFailed = ref(false)
async function loadPublication() {
  if (!setId.value) return
  publicationLookupFailed.value = false
  try { publication.value = await getPublicationSettings(setId.value) }
  catch { publicationLookupFailed.value = true }
}
const cloudRevision = ref<number | undefined>()
const linkedPersonalSetId = ref<Uuid | null>(null)
const draftRecovered = ref(false)
let draftOwner: string | null = null
let draftWrites = Promise.resolve()
let savedDraft = ''
const title = ref('')
const description = ref('')
const descriptionEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)
function resizeDescription() {
  const el = descriptionEl.value?.textareaRef
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
}
watch(description, () => nextTick(resizeDescription), { flush: 'post' })
onMounted(() => {
  nextTick(resizeDescription)
  window.addEventListener('resize', resizeDescription)
})
onBeforeUnmount(() => window.removeEventListener('resize', resizeDescription))
const iconKey = ref<SetIconKey>('default')
const iconTone = ref<SetIconTone>('original')
const busy = ref(true)
const initialLoading = ref(true)
const defaultModelId = ref<string | null>(null)
const fallbackModelIds = ref<string[]>([])
const loadError = ref<string | null>(null)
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
  removeImage,
} = useDraftCards(formError)
const deleteOpen = ref(false)
const titleEl = ref<{ inputRef: HTMLInputElement } | null>(null)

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

function editorDraft() {
  return JSON.parse(JSON.stringify({
    title: title.value, description: description.value, iconKey: iconKey.value,
    iconTone: iconTone.value, cards: cards.value, cloudRevision: cloudRevision.value,
  }))
}
function draftFingerprint() {
  const draft = editorDraft()
  return JSON.stringify({ ...draft, cards: draft.cards.map(({ key, ...card }: DraftCard) => card) })
}
watch([title, description, iconKey, iconTone, cards], () => {
  if (initialLoading.value || isWebPreview.value || isPublishedEdit.value || !draftOwner || !setId.value) return
  const owner = draftOwner, key = `editor-draft:${setId.value}`
  const draft = draftFingerprint() === savedDraft ? null : editorDraft()
  draftWrites = draftWrites.then(() => writeCache(owner, key, draft)).catch(() => {})
}, { deep: true })
async function discardRecoveredDraft() {
  if (!draftOwner || !setId.value) return
  await draftWrites
  await writeCache(draftOwner, `editor-draft:${setId.value}`, null)
  window.location.reload()
}

function setDraftFromSet(s: FlashcardSet) {
  cloudRevision.value = s.cloudRevision
  title.value = s.title
  description.value = s.description ?? ''
  iconKey.value = normalizeSetIconKey(s.iconKey)
  iconTone.value = normalizeSetIconTone(s.iconTone)
  cards.value = s.terms.length
    ? s.terms.map((term) => ({
        key: crypto.randomUUID(),
        id: term.id as Uuid,
        front: term.front,
        back: term.back,
        frontImage: term.frontImage ?? null,
        backImage: term.backImage ?? null
      }))
    : [createBlankDraftCard()]
}

function validateInputs(): { title: string; description: string | null; termInputs: TermInput[] } {
  const t = title.value.trim()
  if (!t) throw new Error('Title is required.')

  const d = description.value.trim()
  const termInputs = cards.value
    .filter((c) => c.front.trim() || c.back.trim() || c.frontImage || c.backImage)
    .map((c) => ({
      id: c.id ?? null,
      front: c.front,
      back: c.back,
      frontImage: c.frontImage ?? null,
      backImage: c.backImage ?? null
    }))

  if (termInputs.length === 0) throw new Error('Add at least one card.')
  normalizeTerms(termInputs)

  return { title: t, description: d ? d : null, termInputs }
}

function notifySearchItemsChanged() {
  window.dispatchEvent(new CustomEvent('tracer:search-items-changed'))
}

function openDelete() {
  deleteOpen.value = true
}

function closeDelete() {
  if (busy.value) return
  deleteOpen.value = false
}

async function loadSet() {
  const id = setId.value
  if (!id) {
    loadError.value = 'Missing set id.'
    return
  }

  busy.value = true
  loadError.value = null
  try {
    const db = await useTracerDb()
    const set = await createSetsRepo(db).get(id)
    if (!set) {
      loadError.value = 'Set not found.'
      return
    }
    setDraftFromSet(set)
    savedDraft = draftFingerprint()
    draftOwner = await libraryOwner(db).catch(() => null)
    const draft = draftOwner ? await readCache<ReturnType<typeof editorDraft>>(draftOwner, `editor-draft:${id}`) : null
    if (draft) {
      title.value = draft.title
      description.value = draft.description
      iconKey.value = draft.iconKey
      iconTone.value = draft.iconTone
      cards.value = draft.cards
      cloudRevision.value = draft.cloudRevision
      draftRecovered.value = true
    }
    initialLoading.value = false
    await nextTick()
    titleEl.value?.inputRef?.focus()
  } catch (err) {
    loadError.value = toErrorMessage(err, 'Failed to load set.')
  } finally {
    busy.value = false
  }
}
async function loadPublishedSet() {
  const id = setId.value

  if (!id) {
    loadError.value = 'Missing published set id.'
    return
  }

  busy.value = true
  loadError.value = null

  try {
    const published = await getOwnedPublishedSet(id)
    const personal = published.source_set_id
      ? await createSetsRepo(await useTracerDb()).get(published.source_set_id)
      : null
    linkedPersonalSetId.value = personal?.id ?? null

    setDraftFromSet({
      cloudRevision: personal?.cloudRevision,
      id: published.id as Uuid,
      folderId: null,
      title: published.title,
      description: published.description,
      terms: published.terms,
      iconKey: published.icon_key,
      iconTone: published.icon_tone,
      createdAt: published.created_at,
      updatedAt: published.updated_at,
    })

    initialLoading.value = false
    await nextTick()
    titleEl.value?.inputRef?.focus()
  } catch (err) {
    loadError.value = toErrorMessage(
      err,
      'You can only edit catalog sets you published.',
    )
  } finally {
    busy.value = false
  }
}
async function initWebDemoSet() {
  const id = setId.value ?? ('demo' as Uuid)
  setDraftFromSet(createWebPreviewDemoSet(t, {
    id,
    descriptionKey: 'demo.editDescription'
  }))
  loadError.value = null
  busy.value = false
  initialLoading.value = false
  await nextTick()
  titleEl.value?.inputRef?.focus()
}

watch(language, async () => {
  if (!isWebPreview.value || isPublishedEdit.value) return;
  await initWebDemoSet()
})

async function onUpdate(skipDuplicateReview = false) {
  formError.value = null
  publicationMessage.value = ''
  const id = setId.value
  if (!id || busy.value) return
  let localSaved = false

  try {
    const validated = validateInputs()
    if (!skipDuplicateReview && requestDuplicateReview(() => void onUpdate(true))) return
    busy.value = true
    const terms = normalizeTerms(validated.termInputs)
    const snapshot = {
      id, folderId: null, title: validated.title, description: validated.description,
      iconKey: iconKey.value, iconTone: iconTone.value, terms,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
    const personalId = isPublishedEdit.value ? linkedPersonalSetId.value : isWebPreview.value ? null : id
    if (personalId) {
      const repo = createSetsRepo(await useTracerDb())
      const saved = await repo.update({ ...snapshot, id: personalId, cloudRevision: cloudRevision.value })
      cloudRevision.value = saved.cloudRevision
      // Reuse the saved term IDs if only the public update has to be retried.
      const editedCards = cards.value.filter(card => card.front.trim() || card.back.trim() || card.frontImage || card.backImage)
      saved.terms.forEach((term, index) => { if (editedCards[index]) editedCards[index].id = term.id })
      snapshot.terms = saved.terms
      localSaved = true
      notifySearchItemsChanged()
    }
    if (isPublishedEdit.value) {
      await updateOwnedPublishedSet(id, snapshot)
    } else if (personalId) {
      publication.value = await getPublicationSettings(personalId, { fresh: true })
      publicationLookupFailed.value = false
      if (publication.value) await updatePublishedSet(snapshot)
      savedDraft = draftFingerprint()
      if (draftOwner) {
        await draftWrites
        await writeCache(draftOwner, `editor-draft:${id}`, null)
      }
      draftRecovered.value = false
    }
    notifySearchItemsChanged()
    await router.replace(isPublishedEdit.value ? `/public-sets/${id}` : `/set/${id}`)
  } catch (err) {
    if (localSaved) publicationMessage.value = t('public.updateFailedLocalSaved')
    formError.value =
      err instanceof TermsValidationError
        ? err.message
        : toErrorMessage(err, 'Failed to update set.')
  } finally {
    busy.value = false
  }
}

async function onDelete() {
  const id = setId.value
  if (!id || busy.value) return

  formError.value = null
  busy.value = true
  try {
    if (isWebPreview.value) {
      notifySearchItemsChanged()
      await router.replace('/')
      return
    }

    const db = await useTracerDb()
    await createSetsRepo(db).delete(id)
    notifySearchItemsChanged()
    await router.replace('/')
  } catch (err) {
    formError.value = toErrorMessage(err, 'Failed to delete set.')
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  try {
    if (isPublishedEdit.value) {
      await loadPublishedSet()
      return
    }
    if (isWebPreview.value) {
      await initWebDemoSet()
      void loadPublication()
      return
    }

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
    } else if (status.can_auto_unlock) {
      markUnlocked()
    }

    await loadSet()
    void loadPublication()
  } catch (err) {
    busy.value = false
    loadError.value = toErrorMessage(err, 'Failed to open edit page.')
  }
})
</script>


<style scoped>
.edit-icon-button[data-slot="base"][aria-label] {
  width: 36px;
  min-width: 36px;
  min-height: 36px;
  justify-content: center;
  padding: 0;
}
.edit-icon-button[data-slot="base"] :deep(svg) {
  width: 22px;
  height: 22px;
}
.edit-update-button[data-slot="base"] {
  min-height: 36px;
  padding-block: 6px;
}
</style>

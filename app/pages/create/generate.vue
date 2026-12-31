<template>
  <main>
    <CreateModeSwitcher />
    <AiErrorModal
      :open="aiErrorOpen"
      :error="aiError"
      from="/create/generate"
      @close="closeAiError"
    />
    <GenerateParseFailureDialog
      :open="parseFailureOpen"
      :failures="parseFailures"
      :can-continue="parseFailureCanContinue"
      :busy="busy || parseBusy"
      @close="abortParseFailures"
      @continue="continueAfterParseFailures"
    />
    <div class="tracer-content tracer-content-form">
      <div
        class="tracer-page-toolbar sticky top-16 z-20 flex flex-wrap items-center justify-between gap-4 bg-default/95 py-2 backdrop-blur"
      >
        <h1 class="tracer-page-title min-w-0">{{ t("home.generate") }}</h1>

        <div class="shrink-0 flex flex-wrap items-center justify-end gap-2">
          <AppButton
            v-if="canLinkFolder"
            color="secondary"
            type="button"
            :disabled="operationBusy || ingestBusy"
            @click="onLinkFolder"
          >
            <MobileActionLabel icon="folder">{{
              t("create.linkFolder")
            }}</MobileActionLabel>
          </AppButton>
          <AppButton
            ui
            variant="solid"
            color="primary"
            class="generate-submit"
            type="button"
            :disabled="generateDisabled"
            @click="onGenerate"
            size="md"
          >
            <LoadingSpinner
              v-if="busy || parseBusy"
              size="sm"
              :label="generateButtonLabel"
              :show-label="false"
            />
            <MobileActionLabel icon="generate">{{
              generateButtonLabel
            }}</MobileActionLabel>
          </AppButton>
          <p
            v-if="generateProgressLabel"
            class="w-full text-right text-xs text-slate-500 dark:text-slate-400"
            role="status"
            aria-live="polite"
          >
            {{ generateProgressLabel }}
          </p>
        </div>
      </div>

      <p class="mt-4 text-sm text-slate-600 dark:text-slate-400">
        Ran out of usage?
        <a
          href="https://docs.google.com/forms/d/1CH-rdYNHYnsAdiDxbdfZIoAkVE6pYZ0tzP8t0fcyn00/"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium underline underline-offset-2"
          >Request a set.</a
        >
      </p>

      <div
        v-if="isWebPreview"
        class="mt-4 rounded-(--tracer-radius-surface) border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
        role="status"
        aria-live="polite"
      >
        Generate is unavailable in preview.
      </div>

      <div class="mt-5 space-y-5">
        <CreationNote label="Dismiss AI provider note"
          >Prompts and files are sent to your selected AI
          provider.</CreationNote
        >
        <section class="tracer-panel p-4" aria-label="Generate inputs">
          <div class="grid gap-4">
            <div>
              <label class="block text-sm font-bold" for="gen-title"
                >{{ t("create.title") }} ({{ t("common.optional") }})</label
              >
              <UInput
                id="gen-title"
                v-model="title"
                type="text"
                autocomplete="off"
                :placeholder="t('create.generatedSetPlaceholder')"
                class="w-full mt-1"
                :disabled="operationBusy || isWebPreview"
              />
            </div>

            <div>
              <label class="block text-sm font-bold" for="gen-instructions"
                >Prompt</label
              >
              <UTextarea
                id="gen-instructions"
                maxlength="4000"
                v-model="instructions"
                :rows="3"
                :placeholder="t('create.instructionsPlaceholder')"
                class="w-full mt-1 resize-y"
                :disabled="operationBusy || isWebPreview"
              />
            </div>

            <div>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p
                    class="text-lg font-semibold text-slate-900 dark:text-slate-50"
                  >
                    {{ t("create.sources") }}
                  </p>
                </div>

                <div class="shrink-0 flex flex-wrap gap-2">
                  <AppButton
                    :color="pickedAny ? 'secondary' : undefined"
                    type="button"
                    :disabled="operationBusy || isWebPreview || ingestBusy"
                    @click="openPicker"
                    size="md"
                  >
                    <LoadingSpinner
                      v-if="ingestBusy"
                      size="sm"
                      :label="t('create.checking')"
                    />
                    <template v-else
                      ><AppIcon
                        name="file-input"
                        class="mobile-action-icon md:hidden"
                      /><span class="max-md:sr-only">{{
                        t("create.chooseFiles")
                      }}</span></template
                    >
                  </AppButton>
                  <AppButton
                    v-if="pickedAny"
                    type="button"
                    :disabled="operationBusy || isWebPreview || ingestBusy"
                    @click="clearPicked"
                    size="md"
                  >
                    <AppIcon
                      name="trash"
                      class="mobile-action-icon md:hidden"
                    /><span class="max-md:sr-only">{{
                      t("common.clear")
                    }}</span>
                  </AppButton>
                </div>
              </div>

              <label v-if="pickedAny && visionModel" class="mt-4 flex items-start gap-3 rounded-(--tracer-radius-control) bg-muted p-3 text-sm">
                <input v-model="useVision" type="checkbox" class="mt-1" :disabled="operationBusy" />
                <span>Read handwriting with {{ visionModel }}
                  <span class="block text-xs text-muted">Sends each photo and every PDF page to this model. Your provider may charge per page. Leave unchecked for local OCR.</span>
                </span>
              </label>
              <input
                ref="fileInputEl"
                class="sr-only"
                type="file"
                multiple
                accept=".pdf,application/pdf,image/*"
                @change="onPicked"
              />

              <div class="mt-4 grid gap-3 sm:grid-cols-3">
                <div
                  class="rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <p
                    class="text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {{ t("create.pdfPages") }}
                  </p>
                  <p class="mt-1 font-medium">
                    {{ totalPdfPages }}/{{ sourceLimits.pdfPages }}
                  </p>
                </div>
                <div
                  class="rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <p
                    class="text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {{ t("create.images") }}
                  </p>
                  <p class="mt-1 font-medium">
                    {{ pickedImages.length }}/{{ sourceLimits.images }}
                  </p>
                </div>
                <div
                  class="rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <p
                    class="text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {{ t("create.files") }}
                  </p>
                  <p class="mt-1 font-medium">{{ pickedCount }}</p>
                </div>
              </div>

              <p
                v-if="formError"
                class="mt-4 text-sm text-red-700 dark:text-red-300"
              >
                {{ formError }}
              </p>
            </div>
          </div>
        </section>

        <section
          v-if="rawOutput"
          class="tracer-panel p-4"
          aria-label="AI output"
        >
          <div class="flex items-start justify-between gap-4">
            <h2 class="text-xl font-semibold text-slate-900 dark:text-slate-50">
              {{ t("create.aiOutput") }}
            </h2>

            <div class="shrink-0 flex flex-wrap gap-2">
              <AppButton
                color="secondary"
                type="button"
                :disabled="!rawOutput"
                @click="copyRaw"
              >
                <AppIcon
                  name="copy"
                  class="mobile-action-icon md:mr-1 inline-block align-middle"
                /><span class="max-md:sr-only">{{ t("common.copy") }}</span>
              </AppButton>
              <AppButton
                type="button"
                :disabled="!rawOutput"
                @click="selectAllRaw"
                size="md"
              >
                <AppIcon
                  name="select"
                  class="mobile-action-icon md:hidden"
                /><span class="max-md:sr-only">{{
                  t("common.selectAll")
                }}</span>
              </AppButton>
            </div>
          </div>

          <p
            v-if="rawMessage"
            class="mt-3 text-sm text-slate-700 dark:text-slate-200"
          >
            {{ rawMessage }}
          </p>

          <div class="mt-4">
            <label class="sr-only" for="gen-raw-output">{{
              t("create.rawOutput")
            }}</label>
            <UTextarea
              id="gen-raw-output"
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
    </div>
  </main>
</template>

<script setup lang="ts">
import { toErrorMessage } from "~/utils/error-message"
import { isWebPreviewRuntime } from "~/composables/platform/web"
import {
  createProfileRepo,
  createSettingsRepo,
  useTracerDb,
} from "~/composables/db"
import { saveGeneratedStudyMaterial } from "~/composables/generate/save-study-material"
import { useLockSession } from "~/composables/lock-session"
import {
  normalizeAiError,
  aiErrorForMissingDefaultModel,
  type AiErrorUx,
} from "~/composables/ai/ux-errors"
import { normalizeGenerateRequestError } from "~/composables/ai/generate-request"
import {
  assertGenerateSourceLimits,
  createGenerateParseDecision,
  extractGenerateSources,
  type ExtractedGenerateSource,
  type FailedGenerateSource,
} from "~/composables/generate/source-extraction"
import { useAppLanguage } from "~/composables/language"

import { loadGeneratePlan } from "~/composables/generate/subscription"
import { useGenerateSources } from "~/composables/generate/use-generate-sources"

import { useAssignmentCreation } from "~/composables/classroom/create-assignment"
const { finishCreation } = useAssignmentCreation()
const router = useRouter()
const { t } = useAppLanguage()
const { markLocked, markUnlocked } = useLockSession()

const isWebPreview = computed(() => isWebPreviewRuntime())

const title = ref("")
const instructions = ref("")

const parseBusy = ref(false)
const busy = ref(false)
const linkBusy = ref(false)
const canLinkFolder = ref(false)
const generationStartedAt = ref<number | null>(null)
const visionModel = ref("")
const useVision = ref(false)
const readingStage = ref("")
const generationClock = ref(Date.now())
const formError = ref<string | null>(null)

const rawOutput = ref<string | null>(null)
const rawMessage = ref<string | null>(null)
const rawTextareaEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)
const aiError = ref<AiErrorUx | null>(null)
const aiErrorOpen = ref(false)

const parseFailureOpen = ref(false)
const parseFailures = ref<FailedGenerateSource[]>([])
const pendingExtractedSources = ref<ExtractedGenerateSource[]>([])
const parseFailureCanContinue = computed(
  () =>
    parseFailures.value.length > 0 && pendingExtractedSources.value.length > 0,
)
type GenerateModelContext = {
  db: Awaited<ReturnType<typeof useTracerDb>>
  model: any
  primaryId: string
  resolveRepairModel: () => Promise<any>
}
const pendingGenerateModelContext = shallowRef<Promise<
  GenerateModelContext | Error
> | null>(null)

function showAiError(err: unknown) {
  aiError.value = normalizeAiError(err)
  aiErrorOpen.value = true
}

function closeAiError() {
  aiErrorOpen.value = false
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
      rawMessage.value = "Copied to clipboard."
      return
    }
  } catch {}

  selectAllRaw()
  rawMessage.value = "Select the text and copy it manually."
}

const operationBusy = computed(
  () => busy.value || parseBusy.value || linkBusy.value,
)

const {
  plan,
  sourceLimits,
  pickedPdfs,
  pickedImages,
  ingestBusy,
  fileInputEl,
  totalPdfPages,
  pickedCount,
  pickedAny,
  pickedSummary,
  openPicker,
  onPicked,
  resetSources,
  selectedGenerateSources,
} = useGenerateSources({ isWebPreview, operationBusy, formError })

const generateButtonLabel = computed(() => {
  if (parseBusy.value) return t("create.generating")
  if (busy.value) return t("create.generating")
  return t("home.generate")
})

const generateProgressLabel = computed(() => {
  if (!operationBusy.value || generationStartedAt.value === null) return ""
  const elapsed = Math.floor((generationClock.value - generationStartedAt.value) / 1000)
  return `${parseBusy.value ? readingStage.value : "Generating cards"} · ${elapsed}s`
})

const generateDisabled = computed(() => {
  if (operationBusy.value || ingestBusy.value || isWebPreview.value) return true
  if (!pickedAny.value && !instructions.value.trim()) return true
  if (totalPdfPages.value > sourceLimits.value.pdfPages) return true
  if (pickedImages.value.length > sourceLimits.value.images) return true
  return false
})

async function onLinkFolder() {
  if (operationBusy.value || ingestBusy.value || isWebPreview.value) return
  formError.value = null
  aiError.value = null
  aiErrorOpen.value = false

  try {
    linkBusy.value = true
    const { createSetFromBrowserLinkedFolder } =
      await import("~/composables/generate/linked-folders/browser")
    const result = await createSetFromBrowserLinkedFolder({
      title: title.value,
      instructions: instructions.value,
    })
    if (!result) return
    rawOutput.value = result.rawOutput
    if (result.warning) formError.value = result.warning
    completedGenerationNavigation = true
    await finishCreation(result.setId)
  } catch (error) {
    showAiError(normalizeGenerateRequestError(error))
  } finally {
    linkBusy.value = false
  }
}

function clearParseFailureState() {
  parseFailureOpen.value = false
  parseFailures.value = []
  pendingExtractedSources.value = []
  pendingGenerateModelContext.value = null
}

function clearPicked() {
  resetSources()
  formError.value = null
  clearParseFailureState()
}

function generateTitleFromFiles() {
  const t = title.value.trim()
  if (t) return t
  const first =
    pickedPdfs.value[0]?.file?.name ?? pickedImages.value[0]?.file?.name
  if (first) return `Generated · ${first}`
  return "Generated"
}

async function prepareGenerateModelContext(): Promise<GenerateModelContext> {
  const db = await useTracerDb()
  const settings = await createSettingsRepo(db).get()
  if (!settings.defaultModelId) {
    throw new Error("Choose a Default AI Model to use Generate.")
  }
  const { resolveAiModel } = await import("~/composables/ai/registry")
  const model = await resolveAiModel([
    settings.defaultModelId,
    ...settings.fallbackModelIds,
  ])
  return {
    db,
    model,
    primaryId: settings.defaultModelId,
    resolveRepairModel: () => resolveAiModel(settings.defaultModelId!),
  }
}

async function saveGeneratedOutput(
  sourceTexts: ExtractedGenerateSource[],
  modelContextPromise: Promise<
    GenerateModelContext | Error
  > = prepareGenerateModelContext(),
) {
  busy.value = true
  try {
    const modelContext = await modelContextPromise
    if (modelContext instanceof Error) {
      throw modelContext
    }

    const { db, model, resolveRepairModel } = modelContext
    if (!model) {
      aiError.value = aiErrorForMissingDefaultModel()
      aiErrorOpen.value = true
      return
    }

    const { generateLinkedFolderContent } =
      await import("~/composables/generate/linked-folders/generate")
    const generated = await generateLinkedFolderContent({
      model,
      resolveRepairModel,
      instructions: instructions.value,
      sources: sourceTexts,
      onRawOutput: (raw) => {
        rawOutput.value = raw
      },
    })
    rawOutput.value = generated.rawOutput
    const setId = await saveGeneratedStudyMaterial(
      db,
      generateTitleFromFiles(),
      generated,
    )

    completedGenerationNavigation = true
    await finishCreation(setId)
  } catch (e: unknown) {
    showAiError(normalizeGenerateRequestError(e))
  } finally {
    busy.value = false
    await nextTick()
    if (rawOutput.value) rawTextareaEl.value?.textareaRef?.focus()
  }

  return
}

function validateGenerateInput() {
  if (isWebPreview.value) {
    formError.value = "Generate is not available in web preview."
    return false
  }

  if (!pickedAny.value && !instructions.value.trim()) {
    formError.value = "Enter a prompt or choose a PDF or image."
    return false
  }

  if (totalPdfPages.value > sourceLimits.value.pdfPages) {
    formError.value = `PDF page limit exceeded. Max is ${sourceLimits.value.pdfPages} pages total; selected PDFs contain ${totalPdfPages.value} pages.`
    return false
  }

  if (pickedImages.value.length > sourceLimits.value.images) {
    formError.value = `Too many images selected. Max is ${sourceLimits.value.images}; you selected ${pickedImages.value.length}.`
    return false
  }

  return true
}

async function onGenerate() {
  completedGenerationNavigation = false
  formError.value = null
  rawMessage.value = null
  rawOutput.value = null
  aiError.value = null
  aiErrorOpen.value = false
  clearParseFailureState()

  if (operationBusy.value) return
  readingStage.value = "Preparing files"
  generationStartedAt.value = Date.now()
  generationClock.value = generationStartedAt.value
  parseBusy.value = true
  plan.value = await loadGeneratePlan()
  if (!validateGenerateInput()) {
    parseBusy.value = false
    return
  }

  pendingGenerateModelContext.value = prepareGenerateModelContext().catch(
    (err) =>
      err instanceof Error
        ? err
        : new Error(toErrorMessage(err, "Failed to prepare AI model.")),
  )
  parseBusy.value = true
  try {
    if (!pickedAny.value) {
      parseBusy.value = false
      await saveGeneratedOutput([], pendingGenerateModelContext.value)
      pendingGenerateModelContext.value = null
      return
    }
    const context = await pendingGenerateModelContext.value
    if (context instanceof Error) throw context
    const adapters: import("~/composables/generate/source-extraction").SourceExtractionAdapters = {}
    readingStage.value = "Reading files"
    if (useVision.value) {
      if (!visionModel.value || visionModel.value !== context.primaryId) {
        throw new Error("The selected model changed. Reload before sending page images.")
      }
      const { visionReader } = await import("~/composables/generate/source-extraction/vision")
      const { createDefaultPdfAdapter } = await import("~/composables/generate/source-extraction")
      adapters.pdf = createDefaultPdfAdapter(true)
      adapters.ocr = visionReader(await context.resolveRepairModel(), page => {
        readingStage.value = `Transcribing image ${page} of ${totalPdfPages.value + pickedImages.value.length}`
      })
    }
    const result = await extractGenerateSources(selectedGenerateSources(), adapters, {
      requireAllPages: true,
      onProgress: percent => { readingStage.value = `Reading text · ${percent}%` },
    })
    parseBusy.value = false
    const decision = createGenerateParseDecision(result)

    if (decision.action === "generate") {
      await saveGeneratedOutput(
        decision.extracted,
        pendingGenerateModelContext.value,
      )
      pendingGenerateModelContext.value = null
      return
    }

    if (decision.action === "block") {
      pendingGenerateModelContext.value = null
    }

    parseFailures.value = decision.failed
    pendingExtractedSources.value = decision.extracted
    parseFailureOpen.value = true
  } catch (err) {
    formError.value = toErrorMessage(err, "Failed to parse selected files.")
  } finally {
    parseBusy.value = false
    generationStartedAt.value = null
  }
}

async function continueAfterParseFailures() {
  if (!parseFailureCanContinue.value || operationBusy.value) return
  parseBusy.value = true
  plan.value = await loadGeneratePlan()
  parseBusy.value = false
  if (!validateGenerateInput()) return
  const sources = [...pendingExtractedSources.value]
  const modelContext =
    pendingGenerateModelContext.value ?? prepareGenerateModelContext()
  clearParseFailureState()
  await saveGeneratedOutput(sources, modelContext)
}

function abortParseFailures() {
  if (operationBusy.value) return
  clearParseFailureState()
}

let completedGenerationNavigation = false

function confirmLeaveWhileGenerating() {
  if (completedGenerationNavigation) return true
  if (!operationBusy.value || typeof window === "undefined") return true
  return window.confirm(
    "Generation is still running. Leave this page? It will keep running in the background.",
  )
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!operationBusy.value) return
  event.preventDefault()
  event.returnValue = ""
}

let generationClockTimer: ReturnType<typeof setInterval> | null = null

onBeforeRouteLeave(() => confirmLeaveWhileGenerating())

onMounted(async () => {
  canLinkFolder.value = !isWebPreview.value && "showDirectoryPicker" in window
  generationClockTimer = setInterval(() => {
    generationClock.value = Date.now()
  }, 1_000)
  window.addEventListener("beforeunload", warnBeforeUnload)
  try {
    if (isWebPreview.value) {
      return
    }
    const db = await useTracerDb()

    const profile = await createProfileRepo(db).get()
    if (!profile) {
      markLocked()
      await router.replace("/first-run")
      return
    }

    const settings = await createSettingsRepo(db).get()

    if (/^(openai|anthropic|gemini):/.test(settings.defaultModelId ?? "")) {
      visionModel.value = settings.defaultModelId!
    }
    markUnlocked()

    // Opening the form does not require a network entitlement check or a model.
    // Generation validates both again when the user submits.
    void loadGeneratePlan().then((nextPlan) => {
      plan.value = nextPlan
    })

    return
  } catch {
    markLocked()
    await router.replace("/first-run")
  }
})

onBeforeUnmount(() => {
  if (generationClockTimer) clearInterval(generationClockTimer)
  window.removeEventListener("beforeunload", warnBeforeUnload)
})
</script>

import { usePracticeRun } from "./study/use-practice-run"
import { createStudyModelResolver } from "./study/study-model-resolver"
import Copy from "@lucide/vue/dist/esm/icons/copy.mjs"
import Dumbbell from "@lucide/vue/dist/esm/icons/dumbbell.mjs"
import Grid2X2 from "@lucide/vue/dist/esm/icons/grid-2x2.mjs"
import MessageSquare from "@lucide/vue/dist/esm/icons/message-square.mjs"
import BookOpen from "@lucide/vue/dist/esm/icons/book-open.mjs"

import { studyStorageOwner } from "~/src/composables/platform/web"

import { isWebPreviewRuntime } from "~/src/composables/platform/web"
import {
  getPublishedSet,
  updateOwnedPublishedSet,
  canReportPublishedSet,
  isPublishedSetOwner,
  publishedSetToStudySet,
  type PublishedSet,
} from "~/src/composables/published-sets"
import { lockGetStatus } from "~/src/composables/lock"
import { loadAppProfileOnce } from "~/src/composables/app-profile-cache"
import { loadAppSettingsOnce } from "~/src/composables/app-settings-cache"
import { navigateBack } from "~/src/composables/navigation/app-navigation"
import { useLockSession } from "~/src/composables/lock-session"
import {
  createFlashcardProgressRepo,
  createLinkedFoldersRepo,
  createSettingsRepo,
  createSetsRepo,
  createStarsRepo,
  createStudyGuidesRepo,
  useTracerDb,
} from "~/src/composables/db"
import type {
  FlashcardSet,
  LinkedFolder,
  Term,
  Uuid,
} from "~/src/composables/db/types"
import { hasTauriRuntime } from "~/src/composables/tauri"
import { useSetChat } from "./study/use-set-chat"
import { useMatchRun } from "./study/use-match-run"
import {
  normalizeAiError,
  aiErrorForMissingDefaultModel,
  type AiErrorUx,
} from "~/src/composables/ai/ux-errors"
import { useAppLanguage } from "~/src/composables/language"
import { createWebPreviewDemoSet } from "~/src/composables/demo-content"
import {
  LINKED_FOLDER_STATUS_EVENT,
  syncLinkedFolder,
  unlinkFolder,
} from "~/src/composables/generate/linked-folders/sync"
import { parseAssignedAssignmentId } from "~/src/composables/assignment-progress"
import { useStudySession } from "./study/use-study-session"
import { createRandomSeed } from "~/src/composables/random"
import {
  readWebFlashcardFrontPreference,
  readWebFlashcardProgress,
  saveWebFlashcardFrontPreference,
  saveWebFlashcardProgress,
  type SavedFlashcardProgress,
} from "~/src/composables/cards/web-flashcard-state"
import {
  createFlashcardMotion,
  createFlashcardSwipe,
} from "~/src/composables/cards/flashcard-motion"
import { createFlashcardRun } from "~/src/composables/cards/flashcard-run"
import {
  getCardReviews,
  getGlobalSmartReviewEnabled,
  isFlashcardShuffleEnabled,
  recordCardReview,
  reviewBucket,
  saveFlashcardShuffleEnabled,
  saveGlobalSmartReviewEnabled,
  saveSmartReviewEnabled,
  resolveSmartReviewEnabled,
  type CardReview,
  type ReviewBucket,
} from "~/src/composables/cards/spaced-repetition"
import {
  DEFAULT_FLASHCARD_STUDY_FILTER,
  flashcardStudyGroup,
  updateFlashcardMastery,
  type FlashcardMasteryByTermId,
  type FlashcardStudyFilter,
} from "~/src/composables/cards/flashcard-mastery"


type SetMode = "flashcards" | "learn" | "match" | "chat"

export interface SetViewerProps {
  publicSetId?: string
  fullscreenMode?: SetMode
}

export function useSetViewer(props: SetViewerProps) {
  const route = useRoute()
  const fullscreen = computed(() => Boolean(props.fullscreenMode))
  const publicSetId = computed(() =>
    props.publicSetId ??
    (fullscreen.value && route.query.published === "1" && typeof route.params.id === "string"
      ? route.params.id
      : undefined),
  )
  const isPublicSet = computed(() => Boolean(publicSetId.value))
  const canEditPublishedSet = ref(false)
  const publicSetReportable = ref(false)
  const publishedSet = ref<PublishedSet | null>(null)
  const router = useRouter()
  const { language, t, translateAppGeneratedText } = useAppLanguage()
  const { unlockedThisSession, markLocked, markUnlocked } = useLockSession()

  // Nuxt delays useRoute updates until page navigation finishes. The child outlet
  // must follow the router immediately so opening Edit never waits on its own outlet.
  const isNestedSetRoute = computed(() =>
    router.currentRoute.value.matched.some((match) =>
      /\/(edit|results)(?:\/|$)/.test(match.path),
    ),
  )
  const isWebPreview = computed(
    () =>
      isPublicSet.value || isWebPreviewRuntime() || route.params.id === "demo",
  )

  const assignedAssignmentId = computed(() =>
    isPublicSet.value ? null : parseAssignedAssignmentId(route.query.assignment),
  )
  const assignedClassId = computed(() =>
    !isPublicSet.value && typeof route.query.class === "string"
      ? route.query.class
      : null,
  )

  function assignedQuery(extra: Record<string, string> = {}) {
    const query = new URLSearchParams(extra)
    if (assignedAssignmentId.value)
      query.set("assignment", assignedAssignmentId.value)
    if (assignedClassId.value) query.set("class", assignedClassId.value)
    const encoded = query.toString()
    return encoded ? `?${encoded}` : ""
  }

  function setModePath(nextMode: SetMode) {
    return `${isPublicSet.value ? "/public-sets" : "/set"}/${set.value?.id ?? route.params.id}${assignedQuery({ mode: nextMode })}`
  }

  function fullscreenModePath(nextMode: SetMode) {
    const setId = set.value?.id ?? route.params.id
    const query: Record<string, string> = {}
    if (isPublicSet.value) query.published = "1"
    if (typeof route.query.seed === "string") query.seed = route.query.seed
    return `/set/${setId}-${nextMode}${assignedQuery(query)}`
  }

  function backFromFullscreen() {
    const path = route.path
    if (!isPublicSet.value && !assignedAssignmentId.value && !assignedClassId.value) {
      navigateBack(router, path, window.history.state)
      return
    }
    const target = setModePath(mode.value)
    const previous = window.history.state?.back
    if (typeof previous === "string" && previous.split("?")[0] === target.split("?")[0]) {
      router.back()
      return
    }
    void router.push(target)
  }

  const mode = computed<SetMode>(() => {
    if (props.fullscreenMode) return props.fullscreenMode
    const m =
      typeof route.query.mode === "string" ? route.query.mode : "flashcards"
    if (m === "flashcards" || m === "learn" || m === "match" || m === "chat")
      return m
    return "flashcards"
  })

  const modeOptions = [
    { key: "flashcards", icon: Copy, tone: "yellow", label: "set.flashcards" },
    { key: "learn", icon: Dumbbell, tone: "red", label: "set.learn" },
    { key: "match", icon: Grid2X2, tone: "orange", label: "set.match" },
    { key: "chat", icon: MessageSquare, tone: "green", label: "set.chat" },
  ] as const

  const studyModes = computed(() => [
    ...modeOptions.map((option) => ({
      ...option,
      to: setModePath(option.key),
      title: t(option.label),
      active: mode.value === option.key,
      replace: true,
    })),
    {
      key: "study-guide",
      icon: BookOpen,
      tone: "purple",
      to: studyGuideUrl.value,
      title: t("set.studyGuide"),
      active: false,
      replace: false,
    },
  ])

  const masteryGroups = [
    { value: "learning", tone: "learning", label: "set.learning" },
    { value: "gettingBetter", tone: "improving", label: "set.gettingBetter" },
    { value: "mastered", tone: "mastered", label: "set.mastered" },
  ] as const

  const busy = ref(true)
  const loadError = ref<string | null>(null)
  const set = ref<FlashcardSet | null>(null)
  const editingTermId = ref<Uuid | null>(null)
  const termEditFront = ref("")
  const termEditBack = ref("")
  const termEditBusy = ref(false)
  const termEditError = ref<string | null>(null)

  function beginTermEdit(term: Term) {
    editingTermId.value = term.id
    termEditFront.value = term.front
    termEditBack.value = term.back
    termEditError.value = null
  }
  function cancelTermEdit() {
    if (termEditBusy.value) return
    editingTermId.value = null
    termEditError.value = null
  }
  async function saveTermEdit() {
    const current = set.value
    const id = editingTermId.value
    if (!current || !id || termEditBusy.value) return
    const original = current.terms.find((term) => term.id === id)
    if (!original) {
      termEditError.value = "This term is no longer available."
      return
    }
    if (
      !termEditFront.value.trim() &&
      !termEditBack.value.trim() &&
      !original.frontImage &&
      !original.backImage
    ) {
      termEditError.value = "Enter a term or definition."
      return
    }
    const terms = current.terms.map((term) =>
      term.id === id
        ? { ...term, front: termEditFront.value, back: termEditBack.value }
        : term,
    )
    termEditBusy.value = true
    termEditError.value = null
    try {
      if (isPublicSet.value) {
        if (!canEditPublishedSet.value || !props.publicSetId)
          throw new Error("You cannot edit this set.")
        await updateOwnedPublishedSet(props.publicSetId, { ...current, terms })
        set.value = { ...current, terms }
      } else if (isWebPreview.value) {
        set.value = { ...current, terms }
      } else {
        set.value = await createSetsRepo(await useTracerDb()).update({
          id: current.id,
          terms,
          cloudRevision: current.cloudRevision,
        })
      }
      editingTermId.value = null
    } catch (error) {
      termEditError.value =
        error instanceof Error ? error.message : "Could not save this term."
    } finally {
      termEditBusy.value = false
    }
  }

  const {
    matchLeaderboard,
    matchLeaderboardLoading,
    matchLeaderboardError,
    loadMatchLeaderboard,
    finishInlineAssignedMode,
    beginInlineAssignedMode: beginStudySession,
    recordInlineAssignedAnswer,
    onAssignedPageHide,
  } = useStudySession(set, assignedAssignmentId)

  function beginInlineAssignedMode(nextMode: SetMode) {
    if (nextMode === "chat") return
    if (nextMode === "match" && matchStartedAtMs.value === null) return
    beginStudySession(nextMode)
  }

  const studyGuideSetId = ref<Uuid | null>(null)
  const studyGuideUrl = computed(
    () =>
      `/study-guide/${set.value?.id ?? studyGuideSetId.value}${isPublicSet.value ? "?published=1" : ""}`,
  )
  const linkedFolder = ref<LinkedFolder | null>(null)
  const linkedFolderBusy = ref(false)
  const linkedFolderName = computed(() => {
    const path = linkedFolder.value?.path ?? ""
    return path.split(/[\\/]/).filter(Boolean).at(-1) || t("create.linkFolder")
  })
  const linkedFolderStatusLabel = computed(() =>
    t(`linkedFolder.status.${linkedFolder.value?.status ?? "synced"}`),
  )
  const linkedFolderStatusClass = computed(() => {
    const status = linkedFolder.value?.status
    if (status === "error")
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
    if (status === "pending" || status === "syncing")
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
  })
  const defaultModelId = ref<string | null>(null)
  const fallbackModelIds = ref<string[]>([])
  const resolveStudyModel = createStudyModelResolver(fallbackModelIds)
  const learnHybridEnabled = ref(false)

  const isFlipped = ref(false)
  const isFlipping = ref(false)
  const isNavigating = ref<"prev" | "next" | null>(null)

  type FlashcardsAnswer = "correct" | "incorrect"
  const flashcardAnswerFeedback = ref<FlashcardsAnswer | null>(null)
  const flashcardAnswerBusy = ref(false)
  const flashcardAnswerTransitionId = ref(0)

  const runCounter = ref(0)
  const cursorIndex = ref(0)
  const order = ref<Uuid[]>([])
  const lastOrder = ref<Uuid[]>([])
  const answersByTermId = ref<Record<Uuid, FlashcardsAnswer>>({})
  const completedTermIds = ref<Set<Uuid>>(new Set())
  const answerAttemptsCount = ref(0)
  const correctAttemptsCount = ref(0)
  const retryTermIds = ref<Set<Uuid>>(new Set())

  const starredTermIds = ref<Set<Uuid>>(new Set())
  const starBusy = ref(false)
  const starredOnly = ref(false)
  const flashcardStudyFilter = ref<FlashcardStudyFilter>(
    DEFAULT_FLASHCARD_STUDY_FILTER,
  )
  const flashcardSettingsOpen = ref(false)
  const flashcardSettingsMenuRoot = ref<HTMLElement | null>(null)
  const flashcardSettingsButtonEl = ref<{
    $el: HTMLButtonElement
    focus: () => void
  } | null>(null)
  const flashcardsDefinitionFirst = ref(false)
  const flashcardFrontPreferenceBusy = ref(false)
  const smartReviewEnabled = ref(false)
  const shuffleEnabled = ref(false)
  const reviewOwnerId = ref<Uuid | null>(null)
  const reviewFilter = ref<"all" | ReviewBucket>("all")
  const cardReviews = ref<Record<Uuid, CardReview>>({})
  const reviewClock = ref(Date.now())
  let reviewClockTimer: ReturnType<typeof setInterval> | null = null
  type ReviewRunSnapshot = {
    order: Uuid[]
    cursorIndex: number
    answers: Record<Uuid, FlashcardsAnswer>
    completed: Uuid[]
    attempts: number
    correctAttempts: number
    retries: Uuid[]
  }
  const reviewRunSnapshots = ref<
    Partial<Record<"all" | ReviewBucket, ReviewRunSnapshot>>
  >({})
  const savedFlashcardTermId = ref<Uuid | null>(null)
  const savedFlashcardCorrectTermIds = ref<Uuid[]>([])
  const masteryByTermId = ref<FlashcardMasteryByTermId>({})
  const savedFlashcardProgressSignature = ref<string | null>(null)

  const preferredFlashcardFrontOptionLabel = computed(() =>
    flashcardsDefinitionFirst.value
      ? t("set.termAtFront")
      : t("set.definitionAtFront"),
  )

  async function loadSavedFlashcardProgress(setId: Uuid) {
    if (isWebPreview.value) return readWebFlashcardProgress(setId)
    try {
      const db = await useTracerDb()
      return await createFlashcardProgressRepo(db).get(setId)
    } catch {
      return null
    }
  }

  let flashcardProgressWrite = Promise.resolve()

  function persistFlashcardProgress(termId: Uuid, resetRun = false) {
    const setId = set.value?.id as Uuid | undefined
    if (!setId) return
    const correctTermIds = resetRun
      ? []
      : allStudyTermIds.value.filter(
          (id) => answersByTermId.value[id] === "correct",
        )
    const progress = {
      currentTermId: termId,
      correctTermIds,
      masteryByTermId: { ...masteryByTermId.value },
    }
    const signature = JSON.stringify(progress)
    if (savedFlashcardProgressSignature.value === signature) return
    savedFlashcardTermId.value = termId
    savedFlashcardCorrectTermIds.value = correctTermIds
    savedFlashcardProgressSignature.value = signature
    if (isWebPreview.value) {
      saveWebFlashcardProgress(setId, progress)
      return
    }
    flashcardProgressWrite = flashcardProgressWrite
      .then(async () => {
        const db = await useTracerDb()
        await createFlashcardProgressRepo(db).save(setId, progress)
      })
      .catch(() => {})
  }

  async function togglePreferredFlashcardFront() {
    if (flashcardFrontPreferenceBusy.value) return
    const previous = flashcardsDefinitionFirst.value
    const next = !previous
    flashcardSettingsOpen.value = false
    flashcardsDefinitionFirst.value = next
    isFlipped.value = false
    flashcardFrontPreferenceBusy.value = true
    try {
      if (isWebPreview.value) {
        saveWebFlashcardFrontPreference(next)
      } else {
        const db = await useTracerDb()
        await createSettingsRepo(db).set({
          flashcardsDefinitionFirst: next,
        })
      }
    } catch {
      flashcardsDefinitionFirst.value = previous
    } finally {
      flashcardFrontPreferenceBusy.value = false
      nextTick(() => flashcardSettingsButtonEl.value?.focus())
    }
  }

  function onDocumentFlashcardSettingsPointerDown(event: PointerEvent) {
    const target = event.target
    if (!(target instanceof Node)) return
    if (flashcardSettingsMenuRoot.value?.contains(target)) return
    flashcardSettingsOpen.value = false
  }

  type TermsFilter =
    "all" | "starred" | "unstarred" | "learning" | "gettingBetter" | "mastered"
  const termsFilter = ref<TermsFilter>("all")
  const termsFilterMenuOpen = ref(false)
  const termsFilterMenuRoot = ref<HTMLElement | null>(null)
  const termsFilterButtonEl = ref<{
    $el: HTMLButtonElement
    focus: () => void
  } | null>(null)
  const termsFilterOptions: Array<{
    value: TermsFilter
    labelKey: string
  }> = [
    { value: "all", labelKey: "set.filterAll" },
    { value: "starred", labelKey: "set.filterStarred" },
    { value: "unstarred", labelKey: "set.filterUnstarred" },
    { value: "learning", labelKey: "set.learning" },
    { value: "gettingBetter", labelKey: "set.gettingBetter" },
    { value: "mastered", labelKey: "set.mastered" },
  ]

  const filteredTerms = computed(() => {
    const terms = set.value?.terms ?? []
    const rank = { learning: 0, gettingBetter: 1, mastered: 2 }
    const sorted = [...terms].sort(
      (left, right) =>
        rank[termStudyGroup(left.id as Uuid)] -
        rank[termStudyGroup(right.id as Uuid)],
    )
    if (termsFilter.value === "all") return sorted
    if (termsFilter.value === "learning")
      return sorted.filter(
        (term) => termStudyGroup(term.id as Uuid) === "learning",
      )
    if (termsFilter.value === "gettingBetter")
      return sorted.filter(
        (term) => termStudyGroup(term.id as Uuid) === "gettingBetter",
      )
    if (termsFilter.value === "mastered")
      return sorted.filter(
        (term) => termStudyGroup(term.id as Uuid) === "mastered",
      )
    const showStarred = termsFilter.value === "starred"
    return sorted.filter(
      (term) => starredTermIds.value.has(term.id as Uuid) === showStarred,
    )
  })

  function isTermMastered(termId: Uuid) {
    return masteryByTermId.value[termId]?.mastered === true
  }

  function termStudyGroup(termId: Uuid) {
    const currentAnswer = answersByTermId.value[termId]
    if (currentAnswer === "incorrect") return "learning"
    if (currentAnswer === "correct" && !isTermMastered(termId)) {
      return "gettingBetter"
    }
    return flashcardStudyGroup(masteryByTermId.value[termId])
  }

  const termStudyGroupCounts = computed(() => {
    const counts = { learning: 0, gettingBetter: 0, mastered: 0 }
    for (const term of set.value?.terms ?? []) {
      counts[termStudyGroup(term.id as Uuid)] += 1
    }
    return counts
  })

  function selectTermsFilter(filter: TermsFilter) {
    termsFilter.value = filter
    const wasMenuOpen = termsFilterMenuOpen.value
    termsFilterMenuOpen.value = false
    if (wasMenuOpen) nextTick(() => termsFilterButtonEl.value?.focus())
  }

  function onDocumentTermsFilterPointerDown(event: PointerEvent) {
    const target = event.target
    if (!(target instanceof Node)) return
    if (termsFilterMenuRoot.value?.contains(target)) return
    termsFilterMenuOpen.value = false
  }

  const baseSeed = computed(() => {
    const raw = route.query.seed
    if (typeof raw !== "string") return null
    const n = Number.parseInt(raw, 10)
    return Number.isFinite(n) ? n : null
  })

  let swipeDistance = 0
  let swipeDirection = 0
  let swipeHandled = false
  let swipeReset: ReturnType<typeof setTimeout> | undefined
  onBeforeUnmount(() => clearTimeout(swipeReset))

  function handleFlashcardWheel(event: WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
    const scale =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerWidth
          : 1
    event.preventDefault()
    const direction = Math.sign(event.deltaX)
    if (swipeDirection && direction !== swipeDirection) {
      swipeDistance = 0
      swipeHandled = false
    }
    swipeDirection = direction
    if (swipeReset) clearTimeout(swipeReset)
    swipeReset = setTimeout(() => {
      swipeDistance = 0
      swipeHandled = false
      swipeDirection = 0
    }, 100)
    if (swipeHandled) return
    swipeDistance += event.deltaX * scale
    if (Math.abs(swipeDistance) >= 50) {
      if (swipeDistance > 0) goNext()
      else goPrev()
      swipeHandled = true
    }
  }

  const viewerButtonEl = ref<{
    $el: HTMLButtonElement
    focus: () => void
  } | null>(null)
  function focusFlashcardViewer() {
    viewerButtonEl.value?.focus()
  }

  const aiError = ref<AiErrorUx | null>(null)
  const aiErrorOpen = ref(false)
  const aiRetryAction = ref<"chat" | "written">("chat")
  const {
    chatView,
    persistActiveSavedChat,
    resetChat,
    stopChatStream,
    flushChatRevealJobs,
    retryChat,
    warmChatModel,
    scrollChatToBottom,
  } = useSetChat({
    set,
    isWebPreview,
    isPublicSet,
    defaultModelId,
    resolveModel: resolveStudyModel,
    showError: showAiError,
    dismissError: closeAiError,
    clearError: () => {
      aiRetryAction.value = "chat"
      aiError.value = null
      aiErrorOpen.value = false
    },
    showMissingModelError: () => {
      aiError.value = aiErrorForMissingDefaultModel()
      aiErrorOpen.value = true
    },
  })
  const { chatTextareaEl } = chatView

  function showAiError(err: unknown, retryAction: "chat" | "written" = "chat") {
    aiRetryAction.value = retryAction
    aiError.value = normalizeAiError(err)
    aiErrorOpen.value = true
  }

  function closeAiError() {
    aiErrorOpen.value = false
  }

  async function retryAiRequest() {
    if (aiRetryAction.value === "written") {
      closeAiError()
      await retryPracticeWrittenAnswer()
      return
    }
    await retryChat()
  }

  const {
    learnView,
    practiceProgressReady,
    handlePracticeEnter,
    retryPracticeWrittenAnswer,
    cancelPracticeAnswerFeedback,
    clearPracticeTimer,
  } = usePracticeRun({
    set,
    baseSeed,
    defaultModelId,
    fallbackModelIds,
    learnHybridEnabled,
    isPublicSet,
    isWebPreview,
    assignedQuery,
    resolveModel: resolveStudyModel,
    onAnswer: (correct) => recordInlineAssignedAnswer("learn", correct),
    onRestart: () => {
      if (fullscreen.value) beginInlineAssignedMode("learn")
    },
    showError: (error) => showAiError(error, "written"),
    showMissingModelError: () => {
      aiRetryAction.value = "written"
      aiError.value = aiErrorForMissingDefaultModel()
      aiErrorOpen.value = true
    },
  })
  const { initializePracticeRun, learnIsFinished, practiceWrittenFeedback } = learnView

  const {
    matchView,
    matchStartedAtMs,
    matchMemoryMode,
    clearMatchTimer,
    resetMatchStateForRun,
    matchPrepareTiles,
    onDocumentMatchPointerDown,
  } = useMatchRun({
    set,
    baseSeed,
    onStart: () => beginInlineAssignedMode("match"),
    onAnswer: (correct) => recordInlineAssignedAnswer("match", correct),
    onFinish: finishInlineAssignedMode,
  })

  const isExportOpen = ref(false)

  async function loadSet(setId: Uuid) {
    busy.value = true
    loadError.value = null
    try {
      const db = await useTracerDb()
      const [loadedSet, loadedLinkedFolder, guide] = await Promise.all([
        createSetsRepo(db).get(setId),
        createLinkedFoldersRepo(db).getBySetId(setId),
        createStudyGuidesRepo(db).getBySetId(setId),
      ])
      set.value = loadedSet
      linkedFolder.value = loadedLinkedFolder
      studyGuideSetId.value = loadedSet && guide ? setId : null
    } catch {
      loadError.value = "Failed to load set."
    } finally {
      busy.value = false
    }
  }

  async function syncLinkedFolderNow() {
    const setId = set.value?.id
    if (!setId || linkedFolderBusy.value) return
    linkedFolderBusy.value = true
    try {
      await syncLinkedFolder(setId, { explicit: true })
      await loadSet(setId)
    } catch {
    } finally {
      linkedFolderBusy.value = false
    }
  }

  async function unlinkCurrentFolder() {
    const setId = set.value?.id
    if (!setId || linkedFolderBusy.value) return
    linkedFolderBusy.value = true
    try {
      await unlinkFolder(setId)
      linkedFolder.value = null
    } finally {
      linkedFolderBusy.value = false
    }
  }

  async function onLinkedFolderStatus(event: Event) {
    const detail = (
      event as CustomEvent<{ setId: Uuid; linkedFolder: LinkedFolder | null }>
    ).detail
    if (!set.value || detail?.setId !== set.value.id) return
    const previousStatus = linkedFolder.value?.status
    linkedFolder.value = detail.linkedFolder
    if (
      detail.linkedFolder &&
      (detail.linkedFolder.status === "synced" ||
        detail.linkedFolder.status === "error") &&
      (previousStatus === "pending" || previousStatus === "syncing")
    ) {
      const db = await useTracerDb()
      const refreshed = await createSetsRepo(db).get(detail.setId)
      if (refreshed) set.value = refreshed
      const guide = await createStudyGuidesRepo(db).getBySetId(detail.setId)
      studyGuideSetId.value = guide ? detail.setId : null
    }
  }

  async function initWebDemoSet(options?: { forceNewPractice?: boolean }) {
    const demoId =
      typeof route.params.id === "string" && route.params.id.trim()
        ? route.params.id
        : "demo"
    if (publicSetId.value) {
      const id = publicSetId.value
      publishedSet.value = await getPublishedSet(id)
      void isPublishedSetOwner(id)
        .then((ownsSet) => (canEditPublishedSet.value = ownsSet))
        .catch(() => (canEditPublishedSet.value = false))
      void canReportPublishedSet(id)
        .then((allowed) => (publicSetReportable.value = allowed))
        .catch(() => (publicSetReportable.value = false))
      set.value = publishedSetToStudySet(publishedSet.value)
      if (hasTauriRuntime()) {
        void loadAppSettingsOnce()
          .then((settings) => {
            defaultModelId.value = settings.defaultModelId
            fallbackModelIds.value = settings.fallbackModelIds
          })
          .catch(() => {})
      }
    } else set.value = createWebPreviewDemoSet(t, { id: demoId as Uuid })
    // Web preview fallback: allow E2E validation of study guide navigation.
    studyGuideSetId.value = isPublicSet.value
      ? publishedSet.value?.study_guide_markdown?.trim()
        ? set.value.id
        : null
      : set.value.id
    busy.value = false
    isFlipped.value = false
    flashcardsDefinitionFirst.value = readWebFlashcardFrontPreference()
    reviewOwnerId.value =
      studyStorageOwner({ id: "web-preview" }) ?? "web-preview"
    await loadStars(set.value.id)
    const savedProgress = await loadSavedFlashcardProgress(set.value.id)
    savedFlashcardTermId.value = savedProgress?.currentTermId ?? null
    savedFlashcardCorrectTermIds.value = savedProgress?.correctTermIds ?? []
    masteryByTermId.value = savedProgress?.masteryByTermId ?? {}
    savedFlashcardProgressSignature.value = savedProgress
      ? JSON.stringify(savedProgress)
      : null
    if (mode.value === "flashcards") {
      startRun({
        resetCounter: true,
        resumeTermId: savedProgress?.currentTermId,
        resumeCorrectTermIds: savedProgress?.correctTermIds,
      })
    }
    if (mode.value === "learn") {
      await initializePracticeRun({ forceNew: options?.forceNewPractice })
    }
    resetMatchStateForRun()
    if (mode.value === "match") matchPrepareTiles(set.value)
    await nextTick()
    if (mode.value === "chat") {
      chatTextareaEl.value?.textareaRef?.focus()
    }
    window.addEventListener("keydown", onKeydown)
    document.addEventListener("pointerdown", onDocumentMatchPointerDown)
    document.addEventListener("pointerdown", onDocumentTermsFilterPointerDown)
    document.addEventListener(
      "pointerdown",
      onDocumentFlashcardSettingsPointerDown,
    )
  }

  const allStudyTermIds = computed(() => {
    const s = set.value
    if (!s) return []
    return s.terms.map((t) => t.id as Uuid)
  })

  const reviewFilters = computed(() => {
    void reviewClock.value
    return [
      {
        value: "all" as const,
        label: "All",
        count: allStudyTermIds.value.length,
      },
      {
        value: "due" as const,
        label: t("set.reviewReady"),
        count: allStudyTermIds.value.filter(
          (id) => reviewBucket(cardReviews.value[id]) === "due",
        ).length,
      },
      {
        value: "learning" as const,
        label: "Learning",
        count: allStudyTermIds.value.filter(
          (id) => reviewBucket(cardReviews.value[id]) === "learning",
        ).length,
      },
      {
        value: "strong" as const,
        label: "Strong",
        count: allStudyTermIds.value.filter(
          (id) => reviewBucket(cardReviews.value[id]) === "strong",
        ).length,
      },
    ]
  })

  const studyTermIds = computed(() => {
    if (smartReviewEnabled.value) void reviewClock.value
    let ids = allStudyTermIds.value.filter((id) =>
      flashcardStudyFilter.value === "all"
        ? true
        : flashcardStudyFilter.value === "mastered"
          ? isTermMastered(id)
          : !isTermMastered(id),
    )
    if (smartReviewEnabled.value && reviewFilter.value !== "all") {
      ids = ids.filter(
        (id) => reviewBucket(cardReviews.value[id]) === reviewFilter.value,
      )
    } else if (smartReviewEnabled.value) {
      const rank: Record<ReviewBucket, number> = {
        due: 0,
        learning: 1,
        strong: 2,
      }
      ids = [...ids].sort(
        (a, b) =>
          rank[reviewBucket(cardReviews.value[a])] -
          rank[reviewBucket(cardReviews.value[b])],
      )
    }
    if (starredOnly.value) ids = ids.filter((id) => starredTermIds.value.has(id))
    return ids
  })

  const starredStudyCount = computed(
    () =>
      allStudyTermIds.value.filter((id) => starredTermIds.value.has(id)).length,
  )

  const isStarredOnlyEmpty = computed(
    () => starredOnly.value && starredStudyCount.value === 0,
  )

  // Freeze completion to the cards that were present when this run began. Live
  // Smart Review category changes must not make Results appear or disappear.
  const totalCount = computed(() => new Set(order.value).size)

  const dueCount = computed(
    () => (
      reviewClock.value,
      allStudyTermIds.value.filter(
        (id) => reviewBucket(cardReviews.value[id]) === "due",
      ).length
    ),
  )
  const nextReviewText = computed(() => {
    const now = reviewClock.value
    const next = Object.values(cardReviews.value)
      .map((review) => review.nextReviewAt)
      .filter((time) => time > now)
      .sort((a, b) => a - b)[0]
    if (!next) return null
    const date = new Date(next)
    const remaining = next - now
    if (remaining < 60 * 60 * 1000) {
      return `in ${Math.max(1, Math.ceil(remaining / 60_000))} min`
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const day = new Date(date)
    day.setHours(0, 0, 0, 0)
    const dayOffset = Math.round((day.getTime() - today.getTime()) / 86_400_000)
    if (dayOffset === 0) return `in ${Math.ceil(remaining / 3_600_000)} hr`
    if (dayOffset === 1) return "tomorrow"
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    }).format(date)
  })

  const termById = computed(() => {
    const m = new Map<Uuid, FlashcardSet["terms"][number] & { id: Uuid }>()
    const s = set.value
    if (!s) return m
    for (const t of s.terms) m.set(t.id as Uuid, t as any)
    return m
  })

  const attemptedCount = computed(() => answerAttemptsCount.value)
  const correctCount = computed(() => correctAttemptsCount.value)
  const isFinished = computed(
    () => order.value.length > 0 && cursorIndex.value >= order.value.length,
  )
  const hasIncorrectCards = computed(() => retryTermIds.value.size > 0)
  const ratioText = computed(() => {
    const total = totalCount.value
    if (total === 0) return "0/0"
    return `${isFinished.value ? total : Math.min(cursorIndex.value + 1, total)}/${total}`
  })

  const currentTerm = computed(() => {
    if (isFinished.value) return null
    const id = order.value[cursorIndex.value]
    if (!id) return null
    return termById.value.get(id) ?? null
  })

  const showingDefinition = computed(
    () => flashcardsDefinitionFirst.value !== isFlipped.value,
  )

  const viewerText = computed(() => {
    const t = currentTerm.value
    if (!t) return "No cards."
    return showingDefinition.value ? t.back : t.front
  })

  const viewerHasText = computed(() => viewerText.value.trim().length > 0)

  const viewerImage = computed(() => {
    const t = currentTerm.value
    if (!t) return null
    return showingDefinition.value
      ? (t.backImage ?? null)
      : (t.frontImage ?? null)
  })

  const isCurrentStarred = computed(() => {
    const t = currentTerm.value
    if (!t) return false
    return starredTermIds.value.has(t.id as Uuid)
  })

  const accuracyText = computed(() => {
    const attempted = attemptedCount.value
    if (attempted <= 0) return "0%"
    const pct = Math.round((correctAttemptsCount.value / attempted) * 100)
    return `${pct}% (${correctAttemptsCount.value}/${attempted})`
  })

  const {
    toggleFlip,
    goPrev,
    goNext,
    cancel: cancelFlashcardMotion,
  } = createFlashcardMotion({
    getFlipCardCount: () => totalCount.value,
    getNavigationCardCount: () => order.value.length,
    getCursorIndex: () => cursorIndex.value,
    setCursorIndex: (index) => (cursorIndex.value = index),
    getFlipped: () => isFlipped.value,
    setFlipped: (flipped) => (isFlipped.value = flipped),
    getFlipping: () => isFlipping.value,
    setFlipping: (flipping) => (isFlipping.value = flipping),
    setNavigating: (direction) => (isNavigating.value = direction),
    onNavigate: (direction) => {
      if (direction !== "next") return
      const id = order.value[cursorIndex.value]
      if (id) completedTermIds.value = new Set(completedTermIds.value).add(id)
    },
    onFinish: () => {
      completedTermIds.value = new Set(order.value)
      cursorIndex.value = order.value.length
    },
    isBusy: () => flashcardAnswerBusy.value,
  })

  const flashcardSwipe = createFlashcardSwipe({
    goPrev,
    goNext,
    flip: toggleFlip,
  })

  const {
    shuffleRun,
    startRun,
    restartRun,
    resumeIncorrect,
    toggleStarredOnly,
    cancelFlashcardAnswerFeedback,
    waitForAnswer,
    markRating,
    markCorrect,
    markIncorrect,
  } = createFlashcardRun({
    state: {
      runCounter,
      cursorIndex,
      order,
      lastOrder,
      answersByTermId,
      completedTermIds,
      answerAttemptsCount,
      correctAttemptsCount,
      retryTermIds,
      starredOnly,
      isFlipped,
      isNavigating,
      answerFeedback: flashcardAnswerFeedback,
      answerBusy: flashcardAnswerBusy,
      answerTransitionId: flashcardAnswerTransitionId,
    },
    hasSet: () => set.value !== null,
    getStudyTermIds: () => studyTermIds.value,
    getCurrentTermId: () => (currentTerm.value?.id as Uuid | undefined) ?? null,
    getBaseSeed: () => baseSeed.value,
    getStarredStudyCount: () => starredStudyCount.value,
    onAnswer: (answer, termId, rating) => {
      masteryByTermId.value = {
        ...masteryByTermId.value,
        [termId]: updateFlashcardMastery(masteryByTermId.value[termId], answer),
      }
      recordInlineAssignedAnswer("flashcards", answer === "correct")
      const setId = set.value?.id as Uuid | undefined
      if (setId && termId && smartReviewEnabled.value) {
        cardReviews.value = {
          ...cardReviews.value,
          [termId]: recordCardReview(
            setId,
            termId,
            rating ?? answer === "correct",
            reviewOwnerId.value,
          ),
        }
      }
    },
    onRestart: () => {
      if (fullscreen.value) beginInlineAssignedMode("flashcards")
    },
    focusViewer: () => nextTick(focusFlashcardViewer),
  })

  function shuffleFromFlashcardSettings() {
    flashcardSettingsOpen.value = false
    const setId = set.value?.id as Uuid | undefined
    if (!setId) return
    shuffleEnabled.value = !shuffleEnabled.value
    saveFlashcardShuffleEnabled(setId, shuffleEnabled.value, reviewOwnerId.value)
    if (shuffleEnabled.value) {
      shuffleRun()
      return
    }
    const currentId = currentTerm.value?.id as Uuid | undefined
    const normalOrder = [...studyTermIds.value]
    order.value = normalOrder
    lastOrder.value = normalOrder
    cursorIndex.value = currentId
      ? Math.max(0, normalOrder.indexOf(currentId))
      : 0
    isFlipped.value = false
    nextTick(focusFlashcardViewer)
  }

  function toggleStarredOnlyFromFlashcardSettings() {
    flashcardSettingsOpen.value = false
    toggleStarredOnly()
  }

  function restartFromFlashcardSettings() {
    flashcardSettingsOpen.value = false
    restartAllFlashcards()
  }

  function startConfiguredRun() {
    if (shuffleEnabled.value) shuffleRun()
    else startRun()
  }

  function restartConfiguredRun() {
    delete reviewRunSnapshots.value[reviewFilter.value]
    restartRun()
    if (shuffleEnabled.value) shuffleRun()
  }

  function selectFlashcardStudyFilter(filter: FlashcardStudyFilter) {
    flashcardStudyFilter.value = filter
    flashcardSettingsOpen.value = false
    restartRun()
  }

  function restartAllFlashcards() {
    cancelFlashcardMotion()
    flashcardStudyFilter.value = "all"
    starredOnly.value = false
    reviewFilter.value = "all"
    reviewRunSnapshots.value = {}
    restartConfiguredRun()
  }

  function toggleSmartReview() {
    const setId = set.value?.id as Uuid | undefined
    if (!setId) return
    smartReviewEnabled.value = !smartReviewEnabled.value
    saveSmartReviewEnabled(setId, smartReviewEnabled.value, reviewOwnerId.value)
    flashcardSettingsOpen.value = false
    reviewRunSnapshots.value = {}
    reviewFilter.value = "all"
    startConfiguredRun()
  }

  function setReviewFilter(filter: "all" | ReviewBucket) {
    if (filter === reviewFilter.value) return
    reviewRunSnapshots.value[reviewFilter.value] = {
      order: [...order.value],
      cursorIndex: cursorIndex.value,
      answers: { ...answersByTermId.value },
      completed: [...completedTermIds.value],
      attempts: answerAttemptsCount.value,
      correctAttempts: correctAttemptsCount.value,
      retries: [...retryTermIds.value],
    }
    if (filter !== "all" && !smartReviewEnabled.value) {
      const setId = set.value?.id as Uuid | undefined
      if (setId) {
        smartReviewEnabled.value = true
        saveSmartReviewEnabled(setId, true, reviewOwnerId.value)
      }
    }
    reviewFilter.value = filter
    const saved = reviewRunSnapshots.value[filter]
    // Empty snapshots have no progress to restore; cards may have become ready
    // since this filter was last opened. Preserve nonempty runs as-is.
    if (!saved || saved.order.length === 0) {
      startConfiguredRun()
      return
    }
    order.value = [...saved.order]
    cursorIndex.value = saved.cursorIndex
    answersByTermId.value = { ...saved.answers }
    completedTermIds.value = new Set(
      saved.completed ?? Object.keys(saved.answers),
    )
    answerAttemptsCount.value = saved.attempts
    correctAttemptsCount.value = saved.correctAttempts
    retryTermIds.value = new Set(saved.retries)
    isFlipped.value = false
    nextTick(focusFlashcardViewer)
  }

  async function loadStars(setId: Uuid) {
    const storedGlobal = getGlobalSmartReviewEnabled(reviewOwnerId.value)
    const globalEnabled =
      storedGlobal ??
      (isWebPreview.value
        ? false
        : (await loadAppSettingsOnce()).smartReviewEnabled)
    if (storedGlobal === null)
      saveGlobalSmartReviewEnabled(globalEnabled, reviewOwnerId.value)
    smartReviewEnabled.value = resolveSmartReviewEnabled(
      setId,
      globalEnabled,
      reviewOwnerId.value,
    )
    shuffleEnabled.value = isFlashcardShuffleEnabled(setId, reviewOwnerId.value)
    cardReviews.value = getCardReviews(setId, reviewOwnerId.value)
    if (isWebPreview.value) {
      starredTermIds.value = new Set()
      return
    }
    try {
      const db = await useTracerDb()
      const ids = await createStarsRepo(db).listTermIds(setId)
      starredTermIds.value = new Set(ids)
    } catch {
      starredTermIds.value = new Set()
    }
  }

  function toggleStar() {
    const term = currentTerm.value
    if (term) return toggleTermStar(term.id as Uuid, false)
  }

  async function toggleTermStar(termId: Uuid, restartOnAdd = true) {
    const s = set.value
    if (!s || starBusy.value) return

    const next = !starredTermIds.value.has(termId)
    starBusy.value = true
    try {
      if (!isWebPreview.value) {
        const db = await useTracerDb()
        await createStarsRepo(db).setStarred(s.id as Uuid, termId, next)
      }
      const updated = new Set(starredTermIds.value)
      if (next) updated.add(termId)
      else updated.delete(termId)
      starredTermIds.value = updated
      if (starredOnly.value && (restartOnAdd || !next)) {
        startRun()
      }
    } finally {
      starBusy.value = false
    }
  }

  function shouldIgnoreKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return true
    const el = e.target
    if (!(el instanceof HTMLElement)) return false
    const tag = el.tagName.toLowerCase()
    if (tag === "input" || tag === "textarea" || tag === "select") return true
    if (el.isContentEditable) return true
    return false
  }

  function onKeydown(e: KeyboardEvent) {
    if (
      mode.value === "learn" &&
      e.key === "Enter" &&
      (practiceWrittenFeedback.value ||
        (e.target instanceof HTMLTextAreaElement &&
          (e.target.id === "practice-written-answer" ||
            e.target.id === "fullscreen-written-answer")))
    ) {
      handlePracticeEnter(e)
      return
    }
    if (e.key === "Escape" && flashcardSettingsOpen.value) {
      flashcardSettingsOpen.value = false
      flashcardSettingsButtonEl.value?.focus()
      return
    }
    if (e.key === "Escape" && termsFilterMenuOpen.value) {
      termsFilterMenuOpen.value = false
      termsFilterButtonEl.value?.focus()
      return
    }
    if (shouldIgnoreKey(e)) return
    if (isExportOpen.value) return
    if (termsFilterMenuOpen.value || flashcardSettingsOpen.value) return
    if (mode.value !== "flashcards" || isFinished.value) return

    if (
      (e.key === " " || e.code === "Space") &&
      e.target instanceof HTMLButtonElement &&
      e.target !== viewerButtonEl.value?.$el
    )
      return

    if (e.key === " " || e.code === "Space") {
      e.preventDefault()
      toggleFlip()
      return
    }
    if (
      smartReviewEnabled.value &&
      /^[1-5]$/.test(e.key) &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      if (e.repeat) return
      e.preventDefault()
      markRating(Number(e.key) as 1 | 2 | 3 | 4 | 5)
      return
    }
    if (
      !e.repeat &&
      (e.key === "," ||
        e.key.toLowerCase() === "g" ||
        e.key === "." ||
        e.key.toLowerCase() === "m")
    ) {
      e.preventDefault()
      if (e.key === "." || e.key.toLowerCase() === "g") markCorrect()
      else markIncorrect()
      return
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault()
      goPrev()
      return
    }
    if (e.key === "ArrowRight") {
      e.preventDefault()
      goNext()
      return
    }
  }

  function openExport() {
    isExportOpen.value = true
  }
  function closeExport() {
    isExportOpen.value = false
  }

  async function openSetPage() {
    let lockGateEvaluated = false
    let lockGateRequiresUnlock = false
    let lockGateStartupLockEnabled = false
    let lockGateUnlockedThisSession = false
    try {
      if (isNestedSetRoute.value) {
        busy.value = false
        return
      }

      busy.value = true
      loadError.value = null

      if (isWebPreview.value) {
        await initWebDemoSet()
        return
      }

      const idParam = route.params.id
      if (typeof idParam !== "string" || !idParam.trim()) {
        busy.value = false
        loadError.value = "Missing set id."
        return
      }

      const setId = idParam as Uuid
      const db = await useTracerDb()
      const [
        status,
        profile,
        settings,
        loadedSet,
        loadedLinkedFolder,
        guide,
        starredIds,
        savedProgress,
      ] = await Promise.all([
        lockGetStatus(),
        loadAppProfileOnce(),
        loadAppSettingsOnce(),
        createSetsRepo(db).get(setId),
        createLinkedFoldersRepo(db).getBySetId(setId),
        createStudyGuidesRepo(db).getBySetId(setId),
        createStarsRepo(db)
          .listTermIds(setId)
          .catch(() => []),
        createFlashcardProgressRepo(db)
          .get(setId)
          .catch(() => null),
      ])
      if (!profile || !status.has_verifier) {
        markLocked()
        await router.replace("/first-run")
        return
      }
      reviewOwnerId.value = studyStorageOwner(profile) ?? profile.id

      defaultModelId.value = settings.defaultModelId
      fallbackModelIds.value = settings.fallbackModelIds
      learnHybridEnabled.value = settings.learnHybridEnabled
      flashcardsDefinitionFirst.value = settings.flashcardsDefinitionFirst

      lockGateEvaluated = true
      lockGateRequiresUnlock = status.requires_unlock
      lockGateStartupLockEnabled = settings.startupLockEnabled
      lockGateUnlockedThisSession = unlockedThisSession.value
      if (settings.startupLockEnabled && status.requires_unlock) {
        if (!unlockedThisSession.value) {
          markLocked()
          await router.replace("/unlock")
          return
        }
      } else if (status.can_auto_unlock) {
        markUnlocked()
      }

      if (mode.value === "chat" && !settings.defaultModelId) {
        await router.replace({
          path: "/settings",
          query: {
            reason: "missing-default-model",
            from: route.fullPath,
          },
        })
        return
      }
      if (mode.value === "chat") warmChatModel()

      set.value = loadedSet
      linkedFolder.value = loadedLinkedFolder
      studyGuideSetId.value = loadedSet && guide ? setId : null
      busy.value = false

      if (loadedSet) {
        smartReviewEnabled.value = resolveSmartReviewEnabled(
          setId,
          settings.smartReviewEnabled,
          reviewOwnerId.value,
        )
        saveGlobalSmartReviewEnabled(
          settings.smartReviewEnabled,
          reviewOwnerId.value,
        )
        shuffleEnabled.value = isFlashcardShuffleEnabled(
          setId,
          reviewOwnerId.value,
        )
        cardReviews.value = getCardReviews(setId, reviewOwnerId.value)
        starredTermIds.value = new Set(starredIds)
        savedFlashcardTermId.value = savedProgress?.currentTermId ?? null
        savedFlashcardCorrectTermIds.value = savedProgress?.correctTermIds ?? []
        masteryByTermId.value = savedProgress?.masteryByTermId ?? {}
        savedFlashcardProgressSignature.value = savedProgress
          ? JSON.stringify(savedProgress)
          : null
        if (mode.value === "flashcards") {
          startRun({
            resetCounter: true,
            resumeTermId: savedProgress?.currentTermId,
            resumeCorrectTermIds: savedProgress?.correctTermIds,
          })
        }
        if (mode.value === "learn") await initializePracticeRun()
        resetMatchStateForRun()
        if (mode.value === "match") matchPrepareTiles(loadedSet)
      }
      await nextTick()
      if (mode.value === "chat") {
        chatTextareaEl.value?.textareaRef?.focus()
      }

      window.addEventListener("keydown", onKeydown)
      window.addEventListener(LINKED_FOLDER_STATUS_EVENT, onLinkedFolderStatus)
      document.addEventListener("pointerdown", onDocumentMatchPointerDown)
      document.addEventListener("pointerdown", onDocumentTermsFilterPointerDown)
      document.addEventListener(
        "pointerdown",
        onDocumentFlashcardSettingsPointerDown,
      )
    } catch {
      if (isPublicSet.value) {
        busy.value = false
        loadError.value = t("public.loadFailed")
        return
      }
      if (
        lockGateEvaluated &&
        lockGateStartupLockEnabled &&
        lockGateRequiresUnlock &&
        !lockGateUnlockedThisSession
      ) {
        markLocked()
        await router.replace("/unlock")
        return
      }

      busy.value = false
      if (!loadError.value) loadError.value = "Failed to open set."
    }
  }

  async function onCloudSetChanged(event: Event) {
    const detail = (event as CustomEvent<{ kind?: string; id?: string }>).detail
    if (
      isPublicSet.value ||
      isNestedSetRoute.value ||
      !set.value ||
      detail?.kind !== "set"
    )
      return
    if (detail.id && detail.id !== set.value.id) return
    try {
      const current = await createSetsRepo(await useTracerDb()).get(set.value.id)
      if (!current) {
        set.value = null
        loadError.value = "This set is no longer available."
      } else if (current.cloudRevision !== set.value?.cloudRevision)
        set.value = current
    } catch {
      /* Continue studying the last readable cached version. */
    }
  }

  onMounted(async () => {
    window.addEventListener("tracer:cloud-library-changed", onCloudSetChanged)
    reviewClockTimer = setInterval(() => {
      reviewClock.value = Date.now()
      // Fill an empty Ready queue without changing the cards in an active pass.
      if (
        mode.value === "flashcards" &&
        smartReviewEnabled.value &&
        reviewFilter.value === "due" &&
        order.value.length === 0 &&
        studyTermIds.value.length > 0
      ) {
        startConfiguredRun()
      }
    }, 30_000)
    window.addEventListener("pagehide", onAssignedPageHide)
    await openSetPage()
    beginInlineAssignedMode(mode.value)
  })

  watch(mode, (next, previous) => {
    if (next === previous || isNestedSetRoute.value) return
    finishInlineAssignedMode()
    beginInlineAssignedMode(next)
  })

  onBeforeRouteLeave(async () => {
    await waitForAnswer()
    await flashcardProgressWrite
    await finishInlineAssignedMode()
  })

  watch(
    mode,
    async (next, prev) => {
      if (isNestedSetRoute.value) return

      flashcardSettingsOpen.value = false

      if (prev === "chat" && next !== "chat") {
        stopChatStream()
        await persistActiveSavedChat()
        resetChat()
      }
      if (next === "chat") warmChatModel()

      if (prev === "flashcards" && next !== "flashcards" && isFinished.value) {
        restartAllFlashcards()
      }
      if (next === "flashcards" && prev !== "flashcards") {
        startRun({
          resetCounter: true,
          resumeTermId: savedFlashcardTermId.value,
          resumeCorrectTermIds: savedFlashcardCorrectTermIds.value,
        })
      }
      if (next === "learn" && prev !== "learn" && !practiceProgressReady.value) {
        await initializePracticeRun()
      }
      if (prev === "learn" && next !== "learn") {
        if (learnIsFinished.value) await initializePracticeRun({ forceNew: true })
        clearPracticeTimer()
      }
      if (next === "match" && prev !== "match") {
        resetMatchStateForRun()
        if (set.value) matchPrepareTiles(set.value)
      }
      // Reset match state and stopwatch when navigating away from match mode
      if (prev === "match" && next !== "match") {
        resetMatchStateForRun()
        matchMemoryMode.value = false
      }
      await nextTick()
      if (next === "chat") {
        chatTextareaEl.value?.textareaRef?.focus()
        scrollChatToBottom()
      }
    },
    { flush: "post" },
  )

  watch(
    isFinished,
    (finished) => {
      const firstId = allStudyTermIds.value[0]
      if (finished && firstId) persistFlashcardProgress(firstId, true)
    },
    { flush: "sync" },
  )

  watch(
    () =>
      [
        order.value[cursorIndex.value] ?? null,
        allStudyTermIds.value
          .filter((id) => answersByTermId.value[id] === "correct")
          .join("\u0000"),
        JSON.stringify(masteryByTermId.value),
      ] as const,
    ([termId]) => {
      if (!termId || mode.value !== "flashcards") return
      persistFlashcardProgress(termId as Uuid)
    },
    { flush: "post" },
  )

  watch(language, async () => {
    if (isPublicSet.value || !isWebPreview.value || isNestedSetRoute.value) return
    await initWebDemoSet({ forceNewPractice: true })
  })

  watch(
    isNestedSetRoute,
    async (isNested, wasNested) => {
      if (isNested || !wasNested) return
      await openSetPage()
    },
    { flush: "post" },
  )

  onBeforeUnmount(() => {
    window.removeEventListener("tracer:cloud-library-changed", onCloudSetChanged)
    if (reviewClockTimer) clearInterval(reviewClockTimer)
    finishInlineAssignedMode()
    window.removeEventListener("pagehide", onAssignedPageHide)
    cancelFlashcardMotion()
    cancelFlashcardAnswerFeedback()
    cancelPracticeAnswerFeedback()
    flushChatRevealJobs()
    void persistActiveSavedChat()
    resetChat()
    clearPracticeTimer()
    clearMatchTimer()
    window.removeEventListener("keydown", onKeydown)
    window.removeEventListener(LINKED_FOLDER_STATUS_EVENT, onLinkedFolderStatus)
    document.removeEventListener("pointerdown", onDocumentMatchPointerDown)
    document.removeEventListener("pointerdown", onDocumentTermsFilterPointerDown)
    document.removeEventListener(
      "pointerdown",
      onDocumentFlashcardSettingsPointerDown,
    )
  })

  return {
    aiError,
    aiErrorOpen,
    backFromFullscreen,
    beginTermEdit,
    busy,
    canEditPublishedSet,
    cancelTermEdit,
    closeAiError,
    closeExport,
    editingTermId,
    filteredTerms,
    fullscreen,
    isExportOpen,
    isPublicSet,
    linkedFolder,
    linkedFolderBusy,
    linkedFolderName,
    linkedFolderStatusClass,
    linkedFolderStatusLabel,
    loadError,
    masteryGroups,
    mode,
    openExport,
    openSetPage,
    publicSetReportable,
    publishedSet,
    retryAiRequest,
    route,
    router,
    saveTermEdit,
    selectTermsFilter,
    set,
    starBusy,
    starredTermIds,
    studyModes,
    syncLinkedFolderNow,
    t,
    termEditBack,
    termEditBusy,
    termEditError,
    termEditFront,
    termStudyGroupCounts,
    termsFilter,
    termsFilterButtonEl,
    termsFilterMenuOpen,
    termsFilterMenuRoot,
    termsFilterOptions,
    toggleTermStar,
    translateAppGeneratedText,
    unlinkCurrentFolder,
    flashcardsView: {
      allStudyTermIds,
      answersByTermId,
      currentTerm,
      cursorIndex,
      dueCount,
      flashcardAnswerBusy,
      flashcardAnswerFeedback,
      flashcardFrontPreferenceBusy,
      flashcardSettingsButtonEl,
      flashcardSettingsMenuRoot,
      flashcardSettingsOpen,
      flashcardStudyFilter,
      flashcardSwipe,
      fullscreenModePath,
      goNext,
      goPrev,
      handleFlashcardWheel,
      hasIncorrectCards,
      isCurrentStarred,
      isFinished,
      isFlipping,
      isNavigating,
      isPublicSet,
      isStarredOnlyEmpty,
      markCorrect,
      markIncorrect,
      markRating,
      nextReviewText,
      order,
      preferredFlashcardFrontOptionLabel,
      ratioText,
      restartAllFlashcards,
      restartFromFlashcardSettings,
      resumeIncorrect,
      reviewFilter,
      reviewFilters,
      selectFlashcardStudyFilter,
      set,
      setReviewFilter,
      showingDefinition,
      shuffleEnabled,
      shuffleFromFlashcardSettings,
      smartReviewEnabled,
      starBusy,
      starredOnly,
      starredStudyCount,
      togglePreferredFlashcardFront,
      toggleSmartReview,
      toggleStar,
      toggleStarredOnlyFromFlashcardSettings,
      totalCount,
      viewerButtonEl,
      viewerHasText,
      viewerImage,
      viewerText,
    },
    learnView: {
      ...learnView,
      defaultModelId,
      fullscreenModePath,
      isPublicSet,
      set,
    },
    chatView: {
      ...chatView,
      isWebPreview,
      set,
      fullscreenModePath,
    },
    matchView: {
      ...matchView,
      assignedAssignmentId,
      fullscreenModePath,
      isPublicSet,
      loadMatchLeaderboard,
      matchLeaderboard,
      matchLeaderboardError,
      matchLeaderboardLoading,
      set,
    },
  }
}

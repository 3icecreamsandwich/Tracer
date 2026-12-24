import Copy from "@lucide/vue/dist/esm/icons/copy.mjs"
import Dumbbell from "@lucide/vue/dist/esm/icons/dumbbell.mjs"
import Grid2X2 from "@lucide/vue/dist/esm/icons/grid-2x2.mjs"
import MessageSquare from "@lucide/vue/dist/esm/icons/message-square.mjs"
import BookOpen from "@lucide/vue/dist/esm/icons/book-open.mjs"

import {
  generatePracticeQuestionsText,
  mixPracticeQuestions,
} from "~/src/composables/ai/practice"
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
  createChatsRepo,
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
  SavedChatListItem,
  SavedChatPayload,
  Uuid,
} from "~/src/composables/db/types"
import { hasTauriRuntime } from "~/src/composables/tauri"
import {
  loadPracticeProgress,
  savePracticeProgress,
  type PracticeProgress,
} from "~/src/composables/practice-progress"
import {
  generateLearnQuestionsWithFallback,
  type LearnQuestion,
  type LearnQuestionKind,
} from "~/src/composables/learn/generator"
import {
  createPracticePresentation,
  practiceQuestionPrompt,
  type PracticeChoiceFeedback,
  type PracticeChoiceValue,
} from "~/src/composables/learn/presentation"
import {
  buildGroundedChatSystemPrompt,
  normalizeGeneratedChatTitle,
  streamGroundedChatText,
  streamWebPreviewMockChatAnswer,
  takeRecentChatMessages,
  type ChatMessage,
} from "~/src/composables/ai/chat"
import { createChatRevealQueue } from "~/src/composables/ai/chat-reveal"
import {
  generateMatchTiles,
  type MatchTile,
} from "~/src/composables/match/generator"
import {
  formatMatchTime,
  MATCH_DURATION_MS,
} from "~/src/composables/match/timer"
import {
  normalizeAiError,
  aiErrorForMissingDefaultModel,
  isAiErrorCandidate,
  type AiErrorUx,
} from "~/src/composables/ai/ux-errors"
import {
  gradeWebPreviewWrittenAnswer,
  gradeWrittenAnswer,
  type WrittenAnswerGrade,
  type WrittenAnswerGradeInput,
} from "~/src/composables/ai/written-answer-grader"
import { useAppLanguage } from "~/src/composables/language"
import { createWebPreviewDemoSet } from "~/src/composables/demo-content"
import {
  LINKED_FOLDER_STATUS_EVENT,
  syncLinkedFolder,
  unlinkFolder,
} from "~/src/composables/generate/linked-folders/sync"
import {
  beginAssignedAttempt,
  completeAssignedAttempt,
  parseAssignedAssignmentId,
} from "~/src/composables/assignment-progress"
import { type AssignedMatchLeaderboardEntry } from "~/src/composables/classrooms"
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
import { recordStudySession } from "~/src/composables/study-insights"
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

  type TrackedSetMode = Exclude<SetMode, "chat">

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

  const assignedScores = reactive<
    Record<TrackedSetMode, { correct: number; attempted: number }>
  >({
    flashcards: { correct: 0, attempted: 0 },
    learn: { correct: 0, attempted: 0 },
    match: { correct: 0, attempted: 0 },
  })
  let activeAssignedMode: TrackedSetMode | null = null
  let inlineInsightStartedAt = ""
  let inlineInsightWrite: Promise<unknown> = Promise.resolve()
  const matchLeaderboard = ref<AssignedMatchLeaderboardEntry[]>([])
  const matchLeaderboardLoading = ref(false)
  const matchLeaderboardError = ref(false)

  async function loadMatchLeaderboard() {
    const assignmentId = assignedAssignmentId.value
    if (!assignmentId) return
    matchLeaderboardLoading.value = true
    matchLeaderboardError.value = false
    try {
      const { listAssignedMatchLeaderboard } =
        await import("~/src/composables/classrooms")
      matchLeaderboard.value = await listAssignedMatchLeaderboard(assignmentId)
    } catch {
      matchLeaderboardError.value = true
    } finally {
      matchLeaderboardLoading.value = false
    }
  }

  async function finishInlineAssignedMode(
    options: {
      completed?: boolean
      durationMs?: number
    } = {},
  ) {
    const setId = set.value?.id
    if (!activeAssignedMode || !setId) return inlineInsightWrite
    const assignmentId = assignedAssignmentId.value
    const active = activeAssignedMode
    activeAssignedMode = null
    const score = assignedScores[active]
    const startedAt = inlineInsightStartedAt
    inlineInsightStartedAt = ""
    const insightWrite = startedAt
      ? recordStudySession({
          setId,
          mode: active === "learn" ? "practice" : active,
          startedAt,
          correct: score.correct,
          attempted: score.attempted,
        }).catch((error) => console.warn("Could not save study session", error))
      : undefined
    if (insightWrite) {
      const pending = Promise.all([inlineInsightWrite, insightWrite])
      inlineInsightWrite = pending
      void pending.then(() => {
        if (inlineInsightWrite === pending) inlineInsightWrite = Promise.resolve()
      })
    }
    void completeAssignedAttempt({
      assignmentId,
      setId,
      mode: active === "learn" ? "practice" : active,
      scoreEarned: score.correct,
      scorePossible: score.attempted,
      durationMs: active === "match" ? options.durationMs : undefined,
      completed: active === "match" ? options.completed === true : true,
    })
      .then(() => {
        if (active === "match" && options.completed) void loadMatchLeaderboard()
      })
      .catch((error) => console.warn("Could not submit assigned attempt", error))
    await inlineInsightWrite
  }

  function beginInlineAssignedMode(nextMode: SetMode) {
    if (!set.value || nextMode === "chat") return
    if (nextMode === "match" && matchStartedAtMs.value === null) return
    const trackedMode = nextMode
    assignedScores[trackedMode] = { correct: 0, attempted: 0 }
    activeAssignedMode = trackedMode
    inlineInsightStartedAt = new Date().toISOString()
    beginAssignedAttempt({
      assignmentId: assignedAssignmentId.value,
      setId: set.value.id,
      mode: trackedMode === "learn" ? "practice" : trackedMode,
    })
  }

  function recordInlineAssignedAnswer(
    trackedMode: TrackedSetMode,
    correct: boolean,
  ) {
    if (activeAssignedMode !== trackedMode) return
    assignedScores[trackedMode].attempted += 1
    if (correct) assignedScores[trackedMode].correct += 1
  }

  function onAssignedPageHide() {
    finishInlineAssignedMode()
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
  const chatSystemPrompt = computed(() =>
    set.value ? buildGroundedChatSystemPrompt(set.value) : "",
  )

  const defaultModelId = ref<string | null>(null)
  const fallbackModelIds = ref<string[]>([])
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

  type UiChatMessage = ChatMessage & { id: string; fullContent?: string }

  const chatMessages = ref<UiChatMessage[]>([])
  const chatInput = ref("")
  const chatBusy = ref(false)
  const chatError = ref<string | null>(null)
  const chatAbort = shallowRef<AbortController | null>(null)
  const chatLogEl = ref<HTMLDivElement | null>(null)
  const chatTextareaEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)
  const activeSavedChatId = ref<Uuid | null>(null)
  const chatSaveBusy = ref(false)
  let chatSessionVersion = 0
  const chatHistoryOpen = ref(false)
  const chatHistoryBusy = ref(false)
  const chatHistoryError = ref<string | null>(null)
  const savedChats = ref<SavedChatListItem[]>([])
  const chatDeleteTarget = ref<SavedChatListItem | null>(null)
  const chatDeleteBusy = ref(false)

  const firstChatQuestion = computed(
    () =>
      chatMessages.value
        .find((message) => message.role === "user" && message.content.trim())
        ?.content.trim() ?? "",
  )
  const aiError = ref<AiErrorUx | null>(null)
  const aiErrorOpen = ref(false)
  const aiRetryAction = ref<"chat" | "written">("chat")
  const lastChatText = ref<string | null>(null)
  const cachedChatModel = shallowRef<{ id: string; model: any } | null>(null)
  const cachedChatModelPromise = shallowRef<{
    id: string
    promise: Promise<any>
  } | null>(null)

  function updateChatMessage(
    messageId: string,
    update: (message: UiChatMessage) => UiChatMessage,
  ) {
    const index = chatMessages.value.findIndex(
      (message) => message.id === messageId,
    )
    if (index < 0) return false
    const current = chatMessages.value[index]
    if (!current) return false
    const next = update(current)
    chatMessages.value = [
      ...chatMessages.value.slice(0, index),
      next,
      ...chatMessages.value.slice(index + 1),
    ]
    return true
  }

  const {
    enqueue: enqueueChatReveal,
    finish: finishChatRevealStream,
    flush: flushChatRevealJobs,
    cancelAll: cancelChatRevealJobs,
  } = createChatRevealQueue<UiChatMessage>({
    getMessage: (messageId) =>
      chatMessages.value.find((message) => message.id === messageId),
    updateMessage: updateChatMessage,
    onReveal: () => void nextTick().then(scrollChatToBottom),
  })

  async function getCachedChatModel(modelId: string) {
    const route = [modelId, ...fallbackModelIds.value]
    const cacheId = route.join("\n")
    const cached = cachedChatModel.value
    if (cached?.id === cacheId) return cached.model
    const existing = cachedChatModelPromise.value
    const promise =
      existing?.id === cacheId
        ? existing.promise
        : import("~/src/composables/ai/registry")
            .then(({ resolveAiModel }) => resolveAiModel(route))
            .finally(() => {
              if (cachedChatModelPromise.value?.id === cacheId) {
                cachedChatModelPromise.value = null
              }
            })
    if (existing?.id !== cacheId) {
      cachedChatModelPromise.value = { id: cacheId, promise }
    }
    const model = await promise
    cachedChatModel.value = { id: cacheId, model }
    return model
  }

  function warmChatModel() {
    if (isWebPreview.value) return
    const id = defaultModelId.value
    if (!id) return
    void getCachedChatModel(id).catch(() => {})
  }

  function showAiError(err: unknown, retryAction: "chat" | "written" = "chat") {
    aiRetryAction.value = retryAction
    aiError.value = normalizeAiError(err)
    aiErrorOpen.value = true
  }

  function closeAiError() {
    aiErrorOpen.value = false
  }

  async function retryChat() {
    closeAiError()
    const text = lastChatText.value
    if (!text) return
    chatInput.value = text
    await sendChat()
  }

  async function retryAiRequest() {
    if (aiRetryAction.value === "written") {
      closeAiError()
      await retryPracticeWrittenAnswer()
      return
    }
    await retryChat()
  }

  const learnBusy = ref(false)
  const learnError = ref<string | null>(null)

  const learnRunCounter = ref(0)
  const learnCursorIndex = ref(0)
  const learnQuestions = ref<LearnQuestion[]>([])
  const learnAnswersByQuestionId = ref<Record<string, boolean>>({})
  const practiceProgressReady = ref(false)
  const savedPracticeProgressSignature = ref<string | null>(null)
  const practiceSettingsOpen = ref(false)
  const practiceSessionChoices = ["practice", "test"] as const
  const practiceQuestionTypeChoices: {
    kind: LearnQuestionKind
    label: string
  }[] = [
    { kind: "multiple_choice", label: "Multiple choice" },
    { kind: "true_false", label: "True / false" },
    { kind: "written", label: "Written" },
  ]
  const practiceSessionMode = ref<"practice" | "test">("practice")
  const practiceQuestionTypes = reactive<Record<LearnQuestionKind, boolean>>({
    multiple_choice: true,
    true_false: true,
    written: true,
  })
  const practiceQuestionCount = ref(10)
  const practiceShuffle = ref(true)
  const practiceTimed = ref(false)
  const practiceTimeLimitMinutes = ref(10)
  const practiceSecondsRemaining = ref(10 * 60)
  const practiceTimedOut = ref(false)
  const practiceWrittenAnswer = ref("")
  const practiceTimerHandle = shallowRef<number | null>(null)
  const practiceAnswerFeedback = ref<PracticeChoiceFeedback | null>(null)
  type PracticeWrittenFeedback = WrittenAnswerGrade & {
    questionId: string
  }
  const practiceWrittenFeedback = ref<PracticeWrittenFeedback | null>(null)
  const lastPracticeWrittenInput = ref<
    (WrittenAnswerGradeInput & { questionId: string }) | null
  >(null)
  const practiceWrittenAbort = shallowRef<AbortController | null>(null)
  const practiceAnswerBusy = ref(false)
  const learnIsNavigating = ref(false)
  const practiceAnswerTransitionId = ref(0)

  const matchPairsRequested = 8
  const matchBusy = ref(false)
  const matchError = ref<string | null>(null)
  const matchRunCounter = ref(0)
  const matchTiles = ref<MatchTile[]>([])
  const matchStartedAtMs = ref<number | null>(null)
  const matchEndedAtMs = ref<number | null>(null)
  const matchElapsedTimeMs = ref(0)
  const matchTimerHandle = shallowRef<number | null>(null)
  const matchSelectedTileIds = ref<string[]>([])
  const matchMatchedPairIds = ref<Set<Uuid>>(new Set())
  const matchAttemptsCount = ref(0)
  const matchMissedCounts = ref<Record<string, number>>({})
  const matchCorrectAttemptsCount = ref(0)
  const matchMemoryMode = ref(false)

  const matchPairsTarget = computed(() => {
    const s = set.value
    const available = s?.terms?.length ?? 0
    return Math.min(matchPairsRequested, available)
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

  function matchSeed() {
    const s = baseSeed.value
    if (s !== null) return s + matchRunCounter.value
    return createRandomSeed() ^ (matchRunCounter.value * 2654435761)
  }

  function clearMatchTimer() {
    const handle = matchTimerHandle.value
    if (handle !== null) {
      window.clearInterval(handle)
      matchTimerHandle.value = null
    }
  }

  function matchComputeElapsedMs(nowMs: number) {
    const start = matchStartedAtMs.value
    if (start === null) return 0
    return Math.max(0, nowMs - start)
  }

  function matchStop(reason: "completed" | "timeout") {
    if (matchEndedAtMs.value !== null) return
    const now = Date.now()
    matchEndedAtMs.value = now
    matchElapsedTimeMs.value = matchComputeElapsedMs(now)
    clearMatchTimer()

    matchSelectedTileIds.value = []
    matchBusy.value = false
    void finishInlineAssignedMode({
      completed: reason === "completed",
      durationMs: matchElapsedTimeMs.value,
    })
    if (reason === "timeout") {
      // Results should still show in a calm state.
    }
  }

  function startMatchTimer() {
    clearMatchTimer()
    matchTimerHandle.value = window.setInterval(() => {
      const now = Date.now()
      matchElapsedTimeMs.value = matchComputeElapsedMs(now)
      // Stop if elapsed time reaches 10 minutes
      if (matchElapsedTimeMs.value >= MATCH_DURATION_MS) {
        matchElapsedTimeMs.value = MATCH_DURATION_MS
        matchStop("timeout")
      }
    }, 16)
  }

  function resetMatchStateForRun() {
    matchError.value = null
    matchBusy.value = false
    matchSelectedTileIds.value = []
    matchMatchedPairIds.value = new Set()
    matchMissedCounts.value = {}
    matchAttemptsCount.value = 0
    matchCorrectAttemptsCount.value = 0
    matchStartedAtMs.value = null
    matchEndedAtMs.value = null
    matchElapsedTimeMs.value = 0
    clearMatchTimer()
  }

  function matchPrepareTiles(s: FlashcardSet) {
    const seed = matchSeed()
    matchTiles.value = generateMatchTiles(s.terms, {
      seed,
      pairCount: matchPairsTarget.value,
    })
  }

  function startMatch() {
    const s = set.value
    if (!s) return
    resetMatchStateForRun()
    matchPrepareTiles(s)
    if (matchTiles.value.length === 0) {
      matchError.value = "No cards available."
      return
    }
    matchStartedAtMs.value = Date.now()
    matchElapsedTimeMs.value = 0
    beginInlineAssignedMode("match")
    startMatchTimer()
  }

  function restartMatchRun() {
    void finishInlineAssignedMode({ durationMs: matchElapsedTimeMs.value })
    matchRunCounter.value += 1
    resetMatchStateForRun()
    if (set.value) matchPrepareTiles(set.value)
  }

  function matchIsTileRevealed(tile: MatchTile) {
    // If memory mode is off, always reveal (show content)
    if (!matchMemoryMode.value) {
      return true
    }
    // In memory mode, only reveal if matched or selected
    if (matchMatchedPairIds.value.has(tile.pairId)) return true
    if (matchSelectedTileIds.value.includes(tile.id)) return true
    return false
  }

  function matchTileDisabled(tile: MatchTile) {
    if (!matchIsRunning.value) return true
    if (matchEndedAtMs.value !== null) return true
    if (matchMatchedPairIds.value.has(tile.pairId)) return true
    if (
      matchSelectedTileIds.value.length >= 2 &&
      !matchSelectedTileIds.value.includes(tile.id)
    )
      return true
    return false
  }

  function matchTileClass(tile: MatchTile) {
    const matched = matchMatchedPairIds.value.has(tile.pairId)
    const selected = matchSelectedTileIds.value.includes(tile.id)
    const revealed = matchIsTileRevealed(tile)
    if (matched) {
      return "!border-emerald-600 !bg-emerald-50 !text-emerald-950 !opacity-100 ring-2 ring-emerald-200 dark:!border-emerald-500 dark:!bg-emerald-950/40 dark:!text-emerald-100"
    }
    if (selected && matchBusy.value) {
      return "!border-red-600 !bg-red-50 !text-red-950 !opacity-100 ring-2 ring-red-200 dark:border-red-500 dark:bg-red-950/60 dark:text-red-50 dark:ring-red-700/80"
    }
    if (selected) {
      return "border-slate-400 bg-slate-100 text-slate-900 ring-1 ring-slate-400 dark:border-slate-500 dark:bg-slate-700 dark:text-slate-50 dark:ring-slate-500"
    }
    if (revealed) {
      return "border-transparent bg-muted text-default"
    }
    return "border-transparent bg-elevated text-transparent hover:bg-muted"
  }

  function matchFindTile(id: string) {
    return matchTiles.value.find((t) => t.id === id) ?? null
  }

  async function onMatchTileClick(tile: MatchTile) {
    if (!matchIsRunning.value) return
    if (matchEndedAtMs.value !== null) return
    if (matchMatchedPairIds.value.has(tile.pairId)) return
    if (matchSelectedTileIds.value.includes(tile.id)) {
      matchSelectedTileIds.value = matchSelectedTileIds.value.filter(
        (id) => id !== tile.id,
      )
      return
    }
    if (matchSelectedTileIds.value.length >= 2) return

    matchSelectedTileIds.value = [...matchSelectedTileIds.value, tile.id]
    if (matchSelectedTileIds.value.length < 2) return

    const [aId, bId] = matchSelectedTileIds.value
    const a = aId ? matchFindTile(aId) : null
    const b = bId ? matchFindTile(bId) : null
    if (!a || !b) {
      matchSelectedTileIds.value = []
      return
    }

    matchAttemptsCount.value += 1
    const isMatch = a.pairId === b.pairId && a.kind !== b.kind
    recordInlineAssignedAnswer("match", isMatch)
    if (isMatch) {
      matchCorrectAttemptsCount.value += 1
      matchMatchedPairIds.value = new Set([
        ...matchMatchedPairIds.value,
        a.pairId,
      ])
      matchSelectedTileIds.value = []
      if (
        matchMatchedPairIds.value.size >=
        Math.min(matchPairsTarget.value, Math.floor(matchTiles.value.length / 2))
      ) {
        matchBusy.value = true
        await new Promise((resolve) => window.setTimeout(resolve, 450))
        matchBusy.value = false
        matchStop("completed")
      }
      return
    }

    matchMissedCounts.value = {
      ...matchMissedCounts.value,
      [a.pairId]: (matchMissedCounts.value[a.pairId] ?? 0) + 1,
      [b.pairId]: (matchMissedCounts.value[b.pairId] ?? 0) + 1,
    }
    matchBusy.value = true
    await new Promise((r) => window.setTimeout(r, 550))
    matchBusy.value = false
    matchSelectedTileIds.value = []
  }

  function onDocumentMatchPointerDown(event: PointerEvent) {
    if (matchSelectedTileIds.value.length === 0) return
    const target = event.target
    if (!(target instanceof Element)) return
    if (target.closest('[data-match-tile="true"]')) return
    if (target.closest('button,a,input,textarea,select,[role="button"]')) return
    matchSelectedTileIds.value = []
  }

  function learnSeed() {
    const s = baseSeed.value
    if (s !== null) return s + learnRunCounter.value
    return createRandomSeed() ^ (learnRunCounter.value * 2654435761)
  }

  const learnAttemptedCount = computed(
    () => Object.keys(learnAnswersByQuestionId.value).length,
  )
  const learnCorrectCount = computed(
    () => Object.values(learnAnswersByQuestionId.value).filter((v) => v).length,
  )
  const learnIsFinished = computed(() => {
    const total = learnQuestions.value.length
    return total > 0 && learnAttemptedCount.value >= total
  })

  const learnRatioText = computed(() => {
    const total = learnQuestions.value.length
    if (total === 0) return "0/0"
    return `${Math.min(learnAttemptedCount.value + (learnIsFinished.value ? 0 : 1), total)}/${total}`
  })

  const learnAccuracyText = computed(() => {
    const attempted = learnAttemptedCount.value
    if (attempted <= 0) return "0%"
    const pct = Math.round((learnCorrectCount.value / attempted) * 100)
    return `${pct}% (${learnCorrectCount.value}/${attempted})`
  })

  const learnCurrentQuestion = computed(() => {
    if (learnIsFinished.value) return null
    return learnQuestions.value[learnCursorIndex.value] ?? null
  })

  const practiceQuestionLimit = computed(() => {
    const terms = set.value?.terms.length ?? 1
    return Math.max(1, terms)
  })

  const practiceTimerText = computed(() => {
    const seconds = Math.max(0, practiceSecondsRemaining.value)
    const minutes = Math.floor(seconds / 60)
    return `${minutes}:${String(seconds % 60).padStart(2, "0")}`
  })

  function enabledPracticeQuestionTypes(): LearnQuestionKind[] {
    return (Object.keys(practiceQuestionTypes) as LearnQuestionKind[]).filter(
      (kind) => practiceQuestionTypes[kind],
    )
  }

  function clampPracticeQuestionCount() {
    const next = Math.round(Number(practiceQuestionCount.value) || 1)
    practiceQuestionCount.value = Math.min(
      practiceQuestionLimit.value,
      Math.max(1, next),
    )
  }

  function togglePracticeQuestionType(kind: LearnQuestionKind) {
    if (
      practiceQuestionTypes[kind] &&
      enabledPracticeQuestionTypes().length === 1
    ) {
      learnError.value = "Choose at least one question type."
      return
    }
    practiceQuestionTypes[kind] = !practiceQuestionTypes[kind]
    learnError.value = null
    practiceQuestionCount.value = Math.min(
      practiceQuestionCount.value,
      practiceQuestionLimit.value,
    )
  }

  function openPracticeSettings() {
    practiceSettingsOpen.value = !practiceSettingsOpen.value
    if (practiceSettingsOpen.value) {
      clampPracticeQuestionCount()
    }
  }

  function clearPracticeTimer() {
    if (practiceTimerHandle.value !== null) {
      window.clearInterval(practiceTimerHandle.value)
      practiceTimerHandle.value = null
    }
  }

  function expirePracticeSession() {
    cancelPracticeAnswerFeedback()
    clearPracticeTimer()
    practiceTimedOut.value = true
    const answers = { ...learnAnswersByQuestionId.value }
    for (const question of learnQuestions.value) {
      if (answers[question.id] === undefined) answers[question.id] = false
    }
    learnAnswersByQuestionId.value = answers
  }

  function startPracticeTimer() {
    clearPracticeTimer()
    practiceTimedOut.value = false
    practiceSecondsRemaining.value = practiceTimeLimitMinutes.value * 60
    if (!practiceTimed.value) return
    practiceTimerHandle.value = window.setInterval(() => {
      practiceSecondsRemaining.value -= 1
      if (practiceSecondsRemaining.value <= 0) expirePracticeSession()
    }, 1000)
  }

  function learnFindNextUnattempted(fromIndex: number) {
    const list = learnQuestions.value
    if (list.length === 0) return null
    const answered = learnAnswersByQuestionId.value
    for (let step = 0; step < list.length; step += 1) {
      const idx = (fromIndex + step) % list.length
      const q = list[idx]
      if (!q) continue
      if (answered[q.id] === undefined) return idx
    }
    return null
  }

  function learnMarkAnswered(questionId: string, isCorrect: boolean) {
    if (learnAnswersByQuestionId.value[questionId] === undefined) {
      recordInlineAssignedAnswer("learn", isCorrect)
    }
    learnAnswersByQuestionId.value = {
      ...learnAnswersByQuestionId.value,
      [questionId]: isCorrect,
    }
    const next = learnFindNextUnattempted(learnCursorIndex.value + 1)
    if (next === null) {
      clearPracticeTimer()
      return
    }
    learnCursorIndex.value = next
  }

  const {
    practiceTrueFalseChoiceClass,
    practiceMultipleChoiceClass,
    practiceQuestionSurfaceClass,
  } = createPracticePresentation({
    neutralSurfaceClass:
      "border-slate-200 bg-[#fbfcfd] dark:border-slate-800 dark:bg-slate-900",
    getQuestion: () => learnCurrentQuestion.value,
    getChoiceFeedback: () => practiceAnswerFeedback.value,
    getWrittenFeedback: () => practiceWrittenFeedback.value,
  })

  function waitForFeedback(ms: number) {
    return new Promise<void>((resolve) => window.setTimeout(resolve, ms))
  }

  function cancelPracticeAnswerFeedback() {
    practiceAnswerTransitionId.value += 1
    practiceWrittenAbort.value?.abort()
    practiceWrittenAbort.value = null
    practiceAnswerFeedback.value = null
    practiceWrittenFeedback.value = null
    lastPracticeWrittenInput.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  async function submitPracticeChoice(
    questionId: string,
    selected: PracticeChoiceValue,
    correct: PracticeChoiceValue,
  ) {
    if (practiceAnswerBusy.value) return
    const transitionId = ++practiceAnswerTransitionId.value
    const isCorrect = selected === correct
    practiceAnswerFeedback.value = { questionId, selected, correct }
    practiceAnswerBusy.value = true

    if (!isCorrect) return
    await waitForFeedback(750)
    if (transitionId !== practiceAnswerTransitionId.value) return

    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return

    learnMarkAnswered(questionId, isCorrect)
    practiceAnswerFeedback.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  async function continueAfterWrongChoice() {
    const feedback = practiceAnswerFeedback.value
    if (
      !feedback ||
      feedback.selected === feedback.correct ||
      learnIsNavigating.value
    )
      return
    const transitionId = practiceAnswerTransitionId.value
    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return
    learnMarkAnswered(feedback.questionId, false)
    practiceAnswerFeedback.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  function answerLearnTrueFalse(value: boolean) {
    const q = learnCurrentQuestion.value
    if (!q || q.kind !== "true_false") return
    void submitPracticeChoice(q.id, value, q.answer)
  }

  function answerLearnMultipleChoice(selectedIndex: number) {
    const q = learnCurrentQuestion.value
    if (!q || q.kind !== "multiple_choice") return
    void submitPracticeChoice(q.id, selectedIndex, q.answerIndex)
  }

  async function answerLearnWritten(useAi = false) {
    const q = learnCurrentQuestion.value
    if (
      !q ||
      q.kind !== "written" ||
      !practiceWrittenAnswer.value.trim() ||
      practiceAnswerBusy.value
    )
      return
    const input = {
      questionId: q.id,
      question: q.prompt,
      referenceAnswer: q.answer,
      studentAnswer: practiceWrittenAnswer.value.trim(),
    }
    if (defaultModelId.value === "builtin:auto" && !useAi) {
      practiceWrittenFeedback.value = {
        questionId: input.questionId,
        ...gradeWebPreviewWrittenAnswer(input),
      }
      return
    }
    lastPracticeWrittenInput.value = input
    await runPracticeWrittenGrade(input)
  }

  async function runPracticeWrittenGrade(
    input: WrittenAnswerGradeInput & { questionId: string },
  ) {
    if (practiceAnswerBusy.value) return
    const question = learnCurrentQuestion.value
    if (
      !question ||
      question.kind !== "written" ||
      question.id !== input.questionId
    )
      return

    const transitionId = ++practiceAnswerTransitionId.value
    const controller = new AbortController()
    practiceWrittenAbort.value?.abort()
    practiceWrittenAbort.value = controller
    practiceAnswerBusy.value = true
    practiceWrittenFeedback.value = null
    learnError.value = null

    try {
      let grade: WrittenAnswerGrade
      if (isWebPreview.value) {
        await waitForFeedback(250)
        grade = gradeWebPreviewWrittenAnswer(input)
      } else {
        if (!defaultModelId.value) {
          aiRetryAction.value = "written"
          aiError.value = aiErrorForMissingDefaultModel()
          aiErrorOpen.value = true
          return
        }
        grade = await gradeWrittenAnswer({
          model: await getCachedChatModel(defaultModelId.value),
          input,
          abortSignal: controller.signal,
        })
      }

      if (
        controller.signal.aborted ||
        transitionId !== practiceAnswerTransitionId.value
      )
        return
      practiceWrittenFeedback.value = {
        questionId: input.questionId,
        ...grade,
      }
    } catch (error) {
      if (controller.signal.aborted) return
      aiRetryAction.value = "written"
      aiError.value = normalizeAiError(error)
      aiErrorOpen.value = true
    } finally {
      if (practiceWrittenAbort.value === controller) {
        practiceWrittenAbort.value = null
      }
      if (
        !controller.signal.aborted &&
        transitionId === practiceAnswerTransitionId.value
      ) {
        practiceAnswerBusy.value = false
      }
    }
  }

  async function retryPracticeWrittenAnswer() {
    const input = lastPracticeWrittenInput.value
    if (!input) return
    await runPracticeWrittenGrade(input)
  }

  function handlePracticeEnter(event: KeyboardEvent) {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing
    )
      return
    if (practiceWrittenFeedback.value && !practiceAnswerBusy.value) {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button,a,input,select")
      )
        return
      event.preventDefault()
      void continueAfterWrittenFeedback()
    } else if (
      event.target instanceof HTMLTextAreaElement &&
      !practiceAnswerBusy.value
    ) {
      event.preventDefault()
      void answerLearnWritten(defaultModelId.value === "builtin:auto")
    }
  }

  async function continueAfterWrittenFeedback() {
    const feedback = practiceWrittenFeedback.value
    if (!feedback || practiceAnswerBusy.value) return
    const transitionId = ++practiceAnswerTransitionId.value
    practiceAnswerBusy.value = true
    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return
    learnMarkAnswered(feedback.questionId, feedback.isCorrect)
    practiceWrittenAnswer.value = ""
    practiceWrittenFeedback.value = null
    lastPracticeWrittenInput.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  function parseLearnAugmentJson(raw: string): LearnQuestion[] {
    if (typeof raw !== "string") return []
    const text = raw.trim()
    if (!text) return []
    let data: any
    try {
      data = JSON.parse(text)
    } catch {
      return []
    }
    const list = Array.isArray(data?.questions) ? data.questions : []
    const out: LearnQuestion[] = []
    for (let i = 0; i < list.length; i += 1) {
      const q = list[i]
      if (!q || typeof q !== "object") continue
      if (q.kind === "true_false") {
        const term = typeof q.term === "string" ? q.term.trim() : ""
        const def = typeof q.definition === "string" ? q.definition.trim() : ""
        const ans = typeof q.answer === "boolean" ? q.answer : null
        if (!term || !def || ans === null) continue
        out.push({
          id: `ai:tf:${i}:${term}`,
          kind: "true_false",
          prompt: `${term}: ${def}`,
          answer: ans,
          termId: "ai" as Uuid,
        })
        continue
      }
      if (q.kind === "multiple_choice") {
        const term = typeof q.term === "string" ? q.term.trim() : ""
        const choices = Array.isArray(q.choices)
          ? q.choices
              .filter((c: any) => typeof c === "string")
              .map((c: string) => c.trim())
          : []
        const answerIndex = Number.isFinite(q.answerIndex)
          ? Math.floor(q.answerIndex)
          : -1
        const unique = new Set(choices)
        if (!term || choices.length !== 4) continue
        if (unique.size !== 4) continue
        if (answerIndex < 0 || answerIndex >= 4) continue

        out.push({
          id: `ai:mc:${i}:${term}`,
          kind: "multiple_choice",
          prompt: term,
          options: choices,
          answerIndex,
          termId: "ai" as Uuid,
        })
      }
    }
    return out
  }

  async function buildLearnQuestionsForSet(s: FlashcardSet) {
    const seed = learnSeed()
    const selectedTypes = enabledPracticeQuestionTypes()
    const baseline = generateLearnQuestionsWithFallback(s.terms, {
      seed,
      maxQuestions: Math.min(
        practiceQuestionCount.value,
        practiceQuestionLimit.value,
      ),
      questionTypes: selectedTypes,
      shuffle: practiceShuffle.value,
    })
    if (!learnHybridEnabled.value) return baseline
    if (!defaultModelId.value) return baseline
    if (isWebPreview.value) return baseline

    learnBusy.value = true
    try {
      const { resolveAiModel } = await import("~/src/composables/ai/registry")
      const model = await resolveAiModel([
        defaultModelId.value,
        ...fallbackModelIds.value,
      ])
      const generated = await generatePracticeQuestionsText(model, {
        title: s.title,
        description: s.description,
        terms: s.terms.map((t) => ({ front: t.front, back: t.back })),
        count: 10,
      })
      const extra = parseLearnAugmentJson(generated).filter((question) =>
        selectedTypes.includes(question.kind),
      )
      return mixPracticeQuestions(baseline, extra).slice(
        0,
        Math.min(practiceQuestionCount.value, practiceQuestionLimit.value),
      )
    } catch {
      return baseline
    } finally {
      learnBusy.value = false
    }
  }

  async function startLearnRun(options?: {
    resetCounter?: boolean
    startTimer?: boolean
  }) {
    cancelPracticeAnswerFeedback()
    const s = set.value
    if (!s) return
    if (options?.resetCounter) learnRunCounter.value = 0
    learnError.value = null
    learnBusy.value = true
    try {
      const list = await buildLearnQuestionsForSet(s)
      learnQuestions.value = list
      learnCursorIndex.value = 0
      learnAnswersByQuestionId.value = {}
      practiceWrittenAnswer.value = ""
      if (options?.startTimer && list.length > 0) startPracticeTimer()
    } catch {
      learnError.value = "Failed to generate questions."
      learnQuestions.value = []
      learnCursorIndex.value = 0
      learnAnswersByQuestionId.value = {}
    } finally {
      learnBusy.value = false
    }
  }

  function currentPracticeProgress(): PracticeProgress | null {
    const currentSet = set.value
    if (!currentSet || learnQuestions.value.length === 0) return null
    return {
      setUpdatedAt: currentSet.updatedAt,
      currentQuestionId: learnCurrentQuestion.value?.id ?? null,
      questions: learnQuestions.value,
      answersByQuestionId: learnAnswersByQuestionId.value,
    }
  }

  function persistPracticeRun() {
    if (!practiceProgressReady.value) return
    const currentSet = set.value
    const progress = currentPracticeProgress()
    if (!currentSet || !progress) return
    const signature = JSON.stringify(progress)
    if (signature === savedPracticeProgressSignature.value) return
    savedPracticeProgressSignature.value = signature
    void savePracticeProgress(currentSet.id, progress, isWebPreview.value).catch(
      () => {},
    )
  }

  function reviewMissedPractice() {
    const missed = learnQuestions.value.filter(
      (question) => learnAnswersByQuestionId.value[question.id] === false,
    )
    if (!missed.length) return
    cancelPracticeAnswerFeedback()
    clearPracticeTimer()
    practiceTimedOut.value = false
    learnQuestions.value = missed
    learnAnswersByQuestionId.value = {}
    learnCursorIndex.value = 0
    practiceWrittenAnswer.value = ""
    persistPracticeRun()
  }

  async function initializePracticeRun(options?: { forceNew?: boolean }) {
    const currentSet = set.value
    if (!currentSet) return
    practiceProgressReady.value = false
    const saved = await loadPracticeProgress(currentSet.id, isWebPreview.value)
    // The demo creates a fresh timestamp on load; published sets have a real revision.
    const allowUnversionedResume = isWebPreview.value && !isPublicSet.value
    if (
      !options?.forceNew &&
      saved &&
      (allowUnversionedResume || saved.setUpdatedAt === currentSet.updatedAt) &&
      saved.questions.length > 0 &&
      saved.questions.some(
        (question) => saved.answersByQuestionId[question.id] === undefined,
      )
    ) {
      const questionIds = new Set(saved.questions.map((question) => question.id))
      learnQuestions.value = saved.questions
      learnAnswersByQuestionId.value = Object.fromEntries(
        Object.entries(saved.answersByQuestionId).filter(([questionId]) =>
          questionIds.has(questionId),
        ),
      )
      const savedIndex = saved.currentQuestionId
        ? saved.questions.findIndex(
            (question) => question.id === saved.currentQuestionId,
          )
        : -1
      const firstUnansweredIndex = saved.questions.findIndex(
        (question) => learnAnswersByQuestionId.value[question.id] === undefined,
      )
      learnCursorIndex.value =
        savedIndex >= 0
          ? savedIndex
          : firstUnansweredIndex >= 0
            ? firstUnansweredIndex
            : 0
      savedPracticeProgressSignature.value = JSON.stringify(
        currentPracticeProgress(),
      )
      practiceProgressReady.value = true
      return
    }

    await startLearnRun({ resetCounter: true })
    savedPracticeProgressSignature.value = null
    practiceProgressReady.value = true
    persistPracticeRun()
  }

  function applyPracticeSettings() {
    practiceSettingsOpen.value = false
    if (practiceSessionMode.value === "test") {
      const currentSet = set.value
      if (!currentSet) return
      clampPracticeQuestionCount()
      const query = new URLSearchParams({
        types: enabledPracticeQuestionTypes().join(","),
        count: String(practiceQuestionCount.value),
        shuffle: practiceShuffle.value ? "1" : "0",
        timed: practiceTimed.value ? "1" : "0",
        minutes: String(practiceTimeLimitMinutes.value),
        seed: String(learnSeed()),
      })
      if (isPublicSet.value) query.set("published", "1")
      void router.push(`/set/${currentSet.id}-test${assignedQuery(Object.fromEntries(query))}`)
      return
    }
    learnRunCounter.value += 1
    if (fullscreen.value) beginInlineAssignedMode("learn")
    void startLearnRun({ startTimer: true })
  }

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

  const matchIsRunning = computed(
    () => matchStartedAtMs.value !== null && matchEndedAtMs.value === null,
  )
  const matchIsFinished = computed(
    () => matchStartedAtMs.value !== null && matchEndedAtMs.value !== null,
  )
  const matchMatchedPairsCount = computed(() => matchMatchedPairIds.value.size)

  const matchTopline = computed(() => {
    const pairs = `${matchMatchedPairsCount.value}/${matchPairsTarget.value}`
    return `Time: ${formatMatchTime(matchElapsedTimeMs.value)} · Matched: ${pairs}`
  })

  const matchAccuracyText = computed(() => {
    const attempts = matchAttemptsCount.value
    if (attempts <= 0) return "0% (0/0)"
    const pct = Math.round((matchCorrectAttemptsCount.value / attempts) * 100)
    return `${pct}% (${matchCorrectAttemptsCount.value}/${attempts})`
  })

  const matchTimeText = computed(() => {
    return formatMatchTime(matchElapsedTimeMs.value)
  })

  function newMsgId() {
    const fn = (globalThis as any)?.crypto?.randomUUID
    if (typeof fn === "function") return fn.call((globalThis as any).crypto)
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`
  }

  function scrollChatToBottom() {
    const el = chatLogEl.value
    if (!el) return
    el.scrollTop = el.scrollHeight
  }

  function currentSavedChatPayload(): SavedChatPayload {
    return {
      version: 1,
      messages: chatMessages.value
        .map((message) => ({
          role: message.role,
          content: message.fullContent ?? message.content,
        }))
        .filter((message) => message.content.trim().length > 0),
    }
  }

  async function ensureActiveChatSaved() {
    const s = set.value
    const firstQuestion = firstChatQuestion.value
    if (!s || !firstQuestion || activeSavedChatId.value || isWebPreview.value)
      return
    if (chatSaveBusy.value) return

    const sessionVersion = chatSessionVersion
    const payload = currentSavedChatPayload()
    chatSaveBusy.value = true
    try {
      const db = await useTracerDb()
      const saved = await createChatsRepo(db).create({
        id: newMsgId() as Uuid,
        setId: s.id,
        title: normalizeGeneratedChatTitle(firstQuestion) || firstQuestion,
        payload,
      })
      if (chatSessionVersion === sessionVersion) {
        activeSavedChatId.value = saved.id
      }
    } catch (err) {
      chatError.value = toErrorMessage(err, t("chat.saveFailed"))
    } finally {
      chatSaveBusy.value = false
    }
  }

  async function persistActiveSavedChat() {
    const id = activeSavedChatId.value
    if (!id || isWebPreview.value) return
    const payload = currentSavedChatPayload()
    try {
      const db = await useTracerDb()
      await createChatsRepo(db).updateMessages(id, payload)
    } catch (err) {
      chatError.value = toErrorMessage(err, t("chat.saveFailed"))
    }
  }

  function formatSavedChatDate(value: string) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat(language.value, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date)
  }

  async function loadSavedChats() {
    const s = set.value
    if (!s || isWebPreview.value) return
    chatHistoryBusy.value = true
    chatHistoryError.value = null
    try {
      const db = await useTracerDb()
      savedChats.value = await createChatsRepo(db).listBySet(s.id)
    } catch (err) {
      chatHistoryError.value = toErrorMessage(err, t("chat.historyFailed"))
    } finally {
      chatHistoryBusy.value = false
    }
  }

  async function openChatHistory() {
    if (!set.value || chatBusy.value || chatSaveBusy.value || isWebPreview.value)
      return
    chatHistoryOpen.value = true
    await loadSavedChats()
  }

  function closeChatHistory() {
    if (chatDeleteBusy.value) return
    chatHistoryOpen.value = false
    chatDeleteTarget.value = null
  }

  async function openSavedChat(id: Uuid) {
    if (chatHistoryBusy.value || chatDeleteBusy.value || isWebPreview.value)
      return
    chatHistoryBusy.value = true
    chatHistoryError.value = null
    try {
      const db = await useTracerDb()
      const repo = createChatsRepo(db)
      const saved = await repo.get(id)
      if (!saved) {
        await loadSavedChats()
        return
      }
      await repo.touchOpened(id)

      resetChat()
      chatMessages.value = saved.payload.messages.map((message) => ({
        id: newMsgId(),
        role: message.role,
        content: message.content,
        fullContent: message.content,
      }))
      activeSavedChatId.value = saved.id
      lastChatText.value =
        [...saved.payload.messages]
          .reverse()
          .find((message) => message.role === "user")?.content ?? null
      chatHistoryOpen.value = false
      await nextTick()
      scrollChatToBottom()
      chatTextareaEl.value?.textareaRef?.focus()
    } catch (err) {
      chatHistoryError.value = toErrorMessage(err, t("chat.openFailed"))
    } finally {
      chatHistoryBusy.value = false
    }
  }

  function requestDeleteChat(savedChat: SavedChatListItem) {
    chatDeleteTarget.value = savedChat
  }

  function cancelDeleteChat() {
    if (chatDeleteBusy.value) return
    chatDeleteTarget.value = null
  }

  async function confirmDeleteChat() {
    const target = chatDeleteTarget.value
    if (!target || chatDeleteBusy.value || isWebPreview.value) return
    chatDeleteBusy.value = true
    chatHistoryError.value = null
    try {
      const db = await useTracerDb()
      await createChatsRepo(db).delete(target.id)
      savedChats.value = savedChats.value.filter(
        (savedChat) => savedChat.id !== target.id,
      )
      if (activeSavedChatId.value === target.id) resetChat()
      chatDeleteTarget.value = null
    } catch (err) {
      chatHistoryError.value = toErrorMessage(err, t("chat.deleteFailed"))
      chatDeleteTarget.value = null
    } finally {
      chatDeleteBusy.value = false
    }
  }

  function resetChat() {
    chatSessionVersion += 1
    chatAbort.value?.abort()
    chatAbort.value = null
    cancelChatRevealJobs()
    chatMessages.value = []
    chatInput.value = ""
    chatBusy.value = false
    chatSaveBusy.value = false
    chatError.value = null
    activeSavedChatId.value = null
    lastChatText.value = null
  }

  function startNewChat() {
    if (chatBusy.value || chatSaveBusy.value) return
    resetChat()
    void nextTick(() => chatTextareaEl.value?.textareaRef?.focus())
  }

  async function clearCurrentChat() {
    if (chatBusy.value || chatSaveBusy.value) return
    const id = activeSavedChatId.value
    if (id && !isWebPreview.value) {
      chatSaveBusy.value = true
      chatError.value = null
      try {
        const db = await useTracerDb()
        await createChatsRepo(db).delete(id)
        savedChats.value = savedChats.value.filter((chat) => chat.id !== id)
      } catch (err) {
        chatError.value = toErrorMessage(err, t("chat.deleteFailed"))
        chatSaveBusy.value = false
        return
      }
      chatSaveBusy.value = false
    }
    resetChat()
    void nextTick(() => chatTextareaEl.value?.textareaRef?.focus())
  }

  function onChatInputKeydown(e: KeyboardEvent) {
    if (e.key !== "Enter") return
    if (e.shiftKey) return
    e.preventDefault()
    void sendChat()
  }

  function toErrorMessage(err: unknown, fallback: string) {
    if (typeof err === "string") return err
    if (err instanceof Error && typeof err.message === "string")
      return err.message
    const maybe = err as any
    if (maybe && typeof maybe.message === "string") return maybe.message
    return fallback
  }

  async function sendChat() {
    const s = set.value
    if (!s) return
    if (chatBusy.value) return

    const text = chatInput.value.trim()
    if (!text) return
    flushChatRevealJobs()

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.onLine === "boolean" &&
      navigator.onLine === false
    ) {
      lastChatText.value = text
      showAiError(new Error("Failed to fetch"))
      return
    }

    lastChatText.value = text
    chatInput.value = ""
    chatError.value = null
    aiRetryAction.value = "chat"
    aiError.value = null
    aiErrorOpen.value = false

    chatAbort.value?.abort()
    const controller = new AbortController()
    chatAbort.value = controller
    const modelPromise =
      !isWebPreview.value && defaultModelId.value
        ? getCachedChatModel(defaultModelId.value)
        : null

    const userMsg: UiChatMessage = {
      id: newMsgId(),
      role: "user",
      content: text,
      fullContent: text,
    }
    chatMessages.value = [...chatMessages.value, userMsg]
    const initialSavePromise = ensureActiveChatSaved()

    const assistantMsg: UiChatMessage = {
      id: newMsgId(),
      role: "assistant",
      content: "",
      fullContent: "",
    }
    chatMessages.value = [...chatMessages.value, assistantMsg]
    await nextTick()
    scrollChatToBottom()

    chatBusy.value = true
    try {
      const prior: ChatMessage[] = takeRecentChatMessages(
        chatMessages.value.slice(0, -1).map((m) => ({
          role: m.role,
          content: m.fullContent ?? m.content,
        })),
      )
      const system = chatSystemPrompt.value || buildGroundedChatSystemPrompt(s)

      if (isWebPreview.value && !isPublicSet.value) {
        for await (const chunk of streamWebPreviewMockChatAnswer({
          set: s,
          userMessage: text,
          abortSignal: controller.signal,
        })) {
          enqueueChatReveal(assistantMsg.id, chunk)
        }
        finishChatRevealStream(assistantMsg.id)
        return
      }

      if (!defaultModelId.value) {
        aiError.value = aiErrorForMissingDefaultModel()
        aiErrorOpen.value = true
        return
      }

      const model = await (modelPromise ??
        getCachedChatModel(defaultModelId.value))
      const result = await streamGroundedChatText({
        model,
        system,
        messages: prior,
        builtinContext: {
          context: JSON.stringify({
            title: s.title,
            description: s.description,
            terms: s.terms.map(({ front, back }) => ({ front, back })),
          }),
          title: s.title,
        },
        sessionId: activeSavedChatId.value ?? undefined,
        abortSignal: controller.signal,
      })

      for await (const chunk of result.textStream) {
        enqueueChatReveal(assistantMsg.id, chunk)
      }
      finishChatRevealStream(assistantMsg.id)
      await initialSavePromise
      await persistActiveSavedChat()
    } catch (err) {
      if (controller.signal.aborted) return
      finishChatRevealStream(assistantMsg.id)
      // Keep partial output, but do not persist an empty assistant bubble.
      if (
        !chatMessages.value
          .find((message) => message.id === assistantMsg.id)
          ?.fullContent?.trim()
      ) {
        chatMessages.value = chatMessages.value.filter(
          (message) => message.id !== assistantMsg.id,
        )
      }
      await initialSavePromise
      await persistActiveSavedChat()
      if (isAiErrorCandidate(err)) {
        showAiError(err)
        chatError.value = null
      } else {
        chatError.value = toErrorMessage(err, "Failed to send message.")
      }
    } finally {
      if (controller.signal.aborted) cancelChatRevealJobs()
      if (chatAbort.value === controller) chatAbort.value = null
      if (!controller.signal.aborted) {
        chatBusy.value = false
        await nextTick()
        scrollChatToBottom()
      }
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
        chatAbort.value?.abort()
        flushChatRevealJobs()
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

  watch(
    () => {
      const progress = currentPracticeProgress()
      return progress ? JSON.stringify(progress) : null
    },
    () => persistPracticeRun(),
    { flush: "post" },
  )

  watch(language, async () => {
    if (isPublicSet.value || !isWebPreview.value || isNestedSetRoute.value) return
    await initWebDemoSet({ forceNewPractice: true })
  })

  watch(learnCurrentQuestion, () => {
    practiceWrittenAnswer.value = ""
  })

  watch(practiceTimed, (enabled) => {
    if (!enabled) clearPracticeTimer()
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
      answerLearnMultipleChoice,
      answerLearnTrueFalse,
      answerLearnWritten,
      applyPracticeSettings,
      clampPracticeQuestionCount,
      continueAfterWrittenFeedback,
      continueAfterWrongChoice,
      defaultModelId,
      enabledPracticeQuestionTypes,
      fullscreenModePath,
      initializePracticeRun,
      isPublicSet,
      learnAnswersByQuestionId,
      learnAttemptedCount,
      learnBusy,
      learnCorrectCount,
      learnCurrentQuestion,
      learnError,
      learnIsFinished,
      learnIsNavigating,
      learnQuestions,
      learnRatioText,
      openPracticeSettings,
      practiceAnswerBusy,
      practiceAnswerFeedback,
      practiceMultipleChoiceClass,
      practiceQuestionCount,
      practiceQuestionLimit,
      practiceQuestionPrompt,
      practiceQuestionSurfaceClass,
      practiceQuestionTypeChoices,
      practiceQuestionTypes,
      practiceSessionMode,
      practiceSettingsOpen,
      practiceShuffle,
      practiceTimeLimitMinutes,
      practiceTimed,
      practiceTimedOut,
      practiceTimerText,
      practiceTimerHandle,
      practiceTrueFalseChoiceClass,
      practiceWrittenAnswer,
      practiceWrittenFeedback,
      reviewMissedPractice,
      set,
      togglePracticeQuestionType,
    },
    chatView: {
      cancelDeleteChat,
      chatBusy,
      chatDeleteBusy,
      chatDeleteTarget,
      chatError,
      chatHistoryBusy,
      chatHistoryError,
      chatHistoryOpen,
      chatInput,
      chatLogEl,
      chatMessages,
      chatSaveBusy,
      chatTextareaEl,
      clearCurrentChat,
      closeChatHistory,
      confirmDeleteChat,
      formatSavedChatDate,
      isWebPreview,
      onChatInputKeydown,
      openChatHistory,
      openSavedChat,
      requestDeleteChat,
      savedChats,
      sendChat,
      set,
      startNewChat,
      fullscreenModePath,
    },
    matchView: {
      assignedAssignmentId,
      fullscreenModePath,
      isPublicSet,
      loadMatchLeaderboard,
      matchAttemptsCount,
      matchBusy,
      matchCorrectAttemptsCount,
      matchError,
      matchIsFinished,
      matchIsRunning,
      matchIsTileRevealed,
      matchLeaderboard,
      matchLeaderboardError,
      matchLeaderboardLoading,
      matchMatchedPairsCount,
      matchMissedCounts,
      matchPairsTarget,
      matchTileClass,
      matchTileDisabled,
      matchTiles,
      matchTimeText,
      matchTopline,
      onMatchTileClick,
      restartMatchRun,
      set,
      startMatch,
    },
  }
}

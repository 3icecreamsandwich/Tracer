import { computed, nextTick, ref, shallowRef, type Ref } from "vue"
import { createChatsRepo, useTracerDb } from "../db"
import type { FlashcardSet, SavedChatListItem, SavedChatPayload, Uuid } from "../db/types"
import { isAiErrorCandidate } from "../ai/ux-errors"
import type { createStudyModelResolver } from "./study-model-resolver"
import { useAppLanguage } from "../language"
import {
  buildGroundedChatSystemPrompt,
  normalizeGeneratedChatTitle,
  streamGroundedChatText,
  streamWebPreviewMockChatAnswer,
  takeRecentChatMessages,
  type ChatMessage,
} from "../ai/chat"
import { createChatRevealQueue } from "../ai/chat-reveal"

type SetChatOptions = {
  set: Readonly<Ref<FlashcardSet | null>>
  isWebPreview: Readonly<Ref<boolean>>
  isPublicSet: Readonly<Ref<boolean>>
  defaultModelId: Readonly<Ref<string | null>>
  resolveModel: ReturnType<typeof createStudyModelResolver>
  showError: (error: unknown) => void
  dismissError: () => void
  clearError: () => void
  showMissingModelError: () => void
}

export function useSetChat({
  set,
  isWebPreview,
  isPublicSet,
  defaultModelId,
  resolveModel,
  showError,
  dismissError,
  clearError,
  showMissingModelError,
}: SetChatOptions) {
  const { language, t } = useAppLanguage()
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
  const chatSystemPrompt = computed(() =>
    set.value ? buildGroundedChatSystemPrompt(set.value) : "",
  )

  const lastChatText = ref<string | null>(null)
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

  function warmChatModel() {
    if (isWebPreview.value) return
    const id = defaultModelId.value
    if (!id) return
    void resolveModel(id).catch(() => {})
  }

  async function retryChat() {
    dismissError()
    const text = lastChatText.value
    if (!text) return
    chatInput.value = text
    await sendChat()
  }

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
      showError(new Error("Failed to fetch"))
      return
    }

    lastChatText.value = text
    chatInput.value = ""
    chatError.value = null
    clearError()

    chatAbort.value?.abort()
    const controller = new AbortController()
    chatAbort.value = controller
    const modelPromise =
      !isWebPreview.value && defaultModelId.value
        ? resolveModel(defaultModelId.value)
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
        showMissingModelError()
        return
      }

      const model = await (modelPromise ??
        resolveModel(defaultModelId.value))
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
        showError(err)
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

  function stopChatStream() {
    chatAbort.value?.abort()
    flushChatRevealJobs()
  }

  return {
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
      onChatInputKeydown,
      openChatHistory,
      openSavedChat,
      requestDeleteChat,
      savedChats,
      sendChat,
      startNewChat,
    },
    persistActiveSavedChat,
    resetChat,
    stopChatStream,
    flushChatRevealJobs,
    retryChat,
    warmChatModel,
    scrollChatToBottom,
  }
}

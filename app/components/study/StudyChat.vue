<template>
  <section
    aria-label="Chat"
    class="study-panel study-panel--chat flex flex-col"
    :class="{ 'chat-fullscreen': fullscreen }"
  >
    <div :class="fullscreen ? 'contents' : 'study-mode-header flex-wrap'">
      <div v-if="!fullscreen" class="flex min-w-0 items-center gap-3">
        <div>
          <p class="m-0 text-[21px] leading-7 font-semibold tracking-[-0.03em]">
            {{ t("set.chat") }}
          </p>
        </div>
      </div>
      <Teleport :to="headerTarget || 'body'" :disabled="!headerTarget">
        <div class="study-mode-tools flex flex-wrap items-center gap-2" :class="{ 'fullscreen-chat-tools': fullscreen }">
          <AppButton
            color="secondary"
            class="h-11 chat-toolbar-button"
            :aria-label="t('chat.history')"
            :title="t('chat.history')"
            :disabled="historyDisabled"
            @click="openChatHistory"
            size="md"
          >
            <RotateCcwClock
              :size="19"
              class="chat-toolbar-icon"
              aria-hidden="true"
            />
            <span class="chat-toolbar-label">{{
              t("chat.history")
            }}</span>
          </AppButton>
          <AppButton
            color="secondary"
            class="h-11 chat-toolbar-button"
            :aria-label="t('common.clear')"
            :title="t('common.clear')"
            :disabled="clearDisabled"
            @click="clearCurrentChat"
            size="md"
          >
            <Eraser
              :size="19"
              class="chat-toolbar-icon"
              aria-hidden="true"
            />
            <span class="chat-toolbar-label">{{
              t("common.clear")
            }}</span>
          </AppButton>
          <AppButton
            color="secondary"
            class="study-header-button size-11 justify-center"
            :disabled="chatBusy || chatSaveBusy || !set"
            :aria-label="t('chat.new')"
            :title="t('chat.new')"
            @click="startNewChat"
          >
            <AppIcon name="plus" :size="20" />
          </AppButton>
          <UDropdownMenu
            v-if="fullscreen"
            :content="{ align: 'end', sideOffset: 6 }"
            :ui="{ content: 'min-w-40', item: 'min-h-11 px-3' }"
            :items="[
              { label: t('chat.history'), disabled: historyDisabled, onSelect: () => openChatHistory() },
              { label: t('common.clear'), disabled: clearDisabled, onSelect: () => clearCurrentChat() },
            ]"
          >
            <AppButton color="secondary" class="chat-more size-11" type="button" aria-label="More chat options">
              <Ellipsis :size="20" aria-hidden="true" />
            </AppButton>
          </UDropdownMenu>
          <AppButton
            v-if="!fullscreen && set"
            color="secondary"
            :to="fullscreenModePath('chat')"
            class="size-11 shrink-0"
            :aria-label="t('set.fullscreen')"
            :title="t('set.fullscreen')"
          >
            <AppIcon name="fullscreen" :size="20" :stroke-width="1.7" />
          </AppButton>
        </div>
      </Teleport>
    </div>

    <div
      ref="chatLogEl"
      class="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-(--tracer-radius-control) bg-muted p-4 text-sm text-default"
      role="log"
      aria-live="polite"
    >
      <p v-if="chatError" class="text-sm text-red-700 dark:text-red-300">
        {{ chatError }}
      </p>

      <div
        v-for="m in chatMessages"
        :key="m.id"
        class="flex"
        :class="m.role === 'user' ? 'justify-end' : 'justify-start'"
      >
        <div
          class="max-w-[85%] rounded-xl px-4 py-3 leading-relaxed"
          :class="
            m.role === 'assistant' && chatBusy && !m.content
              ? ''
              : m.role === 'user'
                ? 'bg-elevated text-default'
                : 'bg-default text-default'
          "
        >
          <LoadingSpinner
            v-if="m.role === 'assistant' && chatBusy && !m.content"
            label="Loading response"
            :show-label="false"
          />
          <MarkdownRenderer v-else :markdown="m.content" variant="compact" />
        </div>
      </div>
    </div>

    <div class="study-chat-composer relative mt-2 shrink-0 p-1">
      <label class="sr-only" for="chat-input">{{ t("set.chat") }}</label>
      <UTextarea
        id="chat-input"
        ref="chatTextareaEl"
        v-model="chatInput"
        :rows="2"
        autocomplete="off"
        :placeholder="t('set.chatHint')"
        class="w-full"
        :disabled="chatBusy || chatSaveBusy || !set"
        @keydown="onChatInputKeydown"
      />
      <AppButton
        color="primary"
        type="button"
        aria-label="Send message"
        class="absolute bottom-2 right-2 size-9 justify-center"
        :disabled="chatBusy || chatSaveBusy || !set || !chatInput.trim()"
        @click="sendChat"
      >
        <AppIcon name="arrow-up" :size="20" />
      </AppButton>
    </div>
  </section>

  <BaseModal
    :open="Boolean(chatHistoryOpen)"
    :title="t('chat.history')"
    panel-class="max-w-xl rounded-xl bg-default"
    :close-label="t('common.close')"
    @close="closeChatHistory"
  >
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {{ set?.title }}
        </p>
      </div>
    </div>
    <div class="mt-4 max-h-104 overflow-y-auto">
      <p v-if="chatHistoryError" class="text-sm text-red-700 dark:text-red-300">
        {{ chatHistoryError }}
      </p>
      <LoadingSpinner
        v-else-if="chatHistoryBusy"
        class="text-sm text-slate-600 dark:text-slate-300"
      />
      <p
        v-else-if="savedChats.length === 0"
        class="rounded-xl bg-muted p-4 text-sm text-muted"
      >
        {{ t("chat.noHistory") }}
      </p>
      <ul v-else class="space-y-2">
        <li
          v-for="savedChat in savedChats"
          :key="savedChat.id"
          class="group relative"
        >
          <AppButton
            color="secondary"
            type="button"
            class="chat-history-entry w-full px-3 py-3 pr-12 text-left"
            :disabled="chatHistoryBusy || chatDeleteBusy"
            @click="openSavedChat(savedChat.id)"
          >
            <span
              class="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-slate-50"
            >
              {{ savedChat.title }}
            </span>
            <span
              class="min-w-0 truncate text-xs text-slate-500 dark:text-slate-400"
            >
              {{ set?.title }} ·
              {{ formatSavedChatDate(savedChat.lastOpenedAt) }}
            </span>
          </AppButton>
          <AppButton
            ui
            type="button"
            class="absolute top-1/2 right-3 inline-flex -translate-y-1/2 items-center justify-center p-2 text-slate-500 opacity-0 hover:bg-red-50 hover:text-red-700 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-300"
            :aria-label="
              t('chat.deleteNamed', {
                title: savedChat.title,
              })
            "
            :disabled="chatDeleteBusy"
            @click.stop="requestDeleteChat(savedChat)"
          >
            <AppIcon name="trash" :size="20" />
          </AppButton>
        </li>
      </ul>
    </div>
  </BaseModal>

  <BaseModal
    :open="Boolean(chatDeleteTarget)"
    :title="t('chat.deleteTitle')"
    panel-class="max-w-md"
    :close-label="t('common.close')"
    @close="cancelDeleteChat"
  >
    <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
      {{
        t("chat.deleteDescription", {
          title: chatDeleteTarget?.title ?? "",
        })
      }}
    </p>
    <div class="mt-5 flex justify-end gap-2">
      <AppButton
        ui
        type="button"
        :disabled="chatDeleteBusy"
        @click="cancelDeleteChat"
        size="md"
      >
        {{ t("common.cancel") }}
      </AppButton>
      <AppButton
        ui
        type="button"
        class="inline-flex items-center border border-red-600 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950/30 dark:focus-visible:ring-offset-slate-950"
        :disabled="chatDeleteBusy"
        @click="confirmDeleteChat"
      >
        {{ t("common.delete") }}
      </AppButton>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import Ellipsis from "@lucide/vue/dist/esm/icons/ellipsis.mjs"
import Eraser from "@lucide/vue/dist/esm/icons/eraser.mjs"
import RotateCcwClock from "@lucide/vue/dist/esm/icons/rotate-ccw-clock.mjs"
import { useAppLanguage } from "~/composables/language"
import type { useSetViewer } from "~/composables/use-set-viewer"

const props = defineProps<{
  view: ReturnType<typeof useSetViewer>["chatView"]
  fullscreen: boolean
  headerTarget?: HTMLElement | null
}>()
const { t } = useAppLanguage()
const {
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
  fullscreenModePath,
  isWebPreview,
  onChatInputKeydown,
  openChatHistory,
  openSavedChat,
  requestDeleteChat,
  savedChats,
  sendChat,
  set,
  startNewChat,
} = props.view
const historyDisabled = computed(() => chatBusy.value || chatSaveBusy.value || !set.value || isWebPreview.value)
const clearDisabled = computed(() => chatBusy.value || chatSaveBusy.value || chatMessages.value.length === 0)
</script>

<style scoped>
.study-panel--chat {
  min-height: 0;
  max-height: none;
  overflow: visible;
}
.study-panel--chat.chat-fullscreen {
  height: var(--study-fullscreen-panel-height);
  min-height: 0;
}
.study-panel--chat [role="log"] {
  min-height: 0;
  max-height: none;
}
.chat-more,
.chat-toolbar-icon {
  display: none;
}
@media (max-width: 767px) {
  .fullscreen-chat-tools .chat-toolbar-button { display: none; }
  .fullscreen-chat-tools .chat-more { display: inline-flex; }
  .chat-toolbar-button {
    width: 44px;
    justify-content: center;
    padding-inline: 0;
  }
  .chat-toolbar-icon {
    display: block;
  }
  .chat-toolbar-label {
    display: none;
  }
}
.chat-history-entry {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-right: 3rem;
  text-align: left;
}
@media (max-width: 600px) {
  .chat-history-entry {
    align-items: flex-start;
    flex-direction: column;
    gap: 0.25rem;
  }
  .chat-history-entry > span {
    max-width: 100%;
  }
}
</style>

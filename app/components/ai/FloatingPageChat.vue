<template>
    <div v-if="floatingChatReady && floatingChatEnabled" data-page-chat-root>
        <section
            v-if="panelOpen"
            ref="panelEl"
            class="tracer-chat-panel fixed bottom-24 right-6 z-70 flex h-[min(34rem,calc(100vh-8rem))] w-[min(26rem,calc(100vw-3rem))] flex-col overflow-hidden rounded-xl border border-default bg-default p-3 shadow-xl"
            role="dialog"
            aria-labelledby="page-chat-title"
        >
            <header
                class="mb-2 flex items-center justify-between gap-2"
            >
                <h2 id="page-chat-title" class="truncate text-lg font-semibold text-default">
                    {{ t('set.chat') }}
                </h2>
                <div class="flex shrink-0 items-center gap-1">
                    <AppButton
                        color="secondary"
                        type="button"
                        class="h-9"
                        :disabled="messages.length === 0 && !error && !busy"
                        @click="clearChat"
                    >
                        <MobileActionLabel icon="clear">Clear</MobileActionLabel>
                    </AppButton>
                    <AppButton
                        color="secondary"
                        type="button"
                        class="size-9"
                        aria-label="Close chat"
                        @click="closePanel"
                    >
                        <X aria-hidden="true" :size="20" />
                    </AppButton>
                </div>
            </header>

            <div
                ref="messagesEl"
                class="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-[10px] bg-muted p-4 text-sm text-default"
                role="log"
                aria-live="polite"
            >
                <div
                    v-if="messages.length === 0"
                    class="text-sm text-muted"
                >
                    Ask a question about anything visible on this page.
                </div>

                <div
                    v-for="message in messages"
                    :key="message.id"
                    class="flex"
                    :class="
                        message.role === 'user'
                            ? 'justify-end'
                            : 'justify-start'
                    "
                >
                    <div
                        class="max-w-[85%] rounded-[10px] wrap-anywhere px-4 py-3 text-sm leading-relaxed"
                        :class="
                            message.role === 'assistant' && !message.content
                                ? ''
                                : message.role === 'user'
                                ? 'bg-slate-200 text-slate-950 dark:bg-slate-700 dark:text-white'
                                : 'bg-default text-default'
                        "
                    >
                        <LoadingSpinner
                            v-if="message.role === 'assistant' && !message.content"
                            label="Thinking…"
                            :show-label="false"
                        />
                        <LazyMarkdownRenderer
                            v-else-if="message.role === 'assistant'"
                            :markdown="message.content"
                            variant="compact"
                        />
                        <p v-else class="whitespace-pre-wrap wrap-break-word">
                            {{ message.content }}
                        </p>
                    </div>
                </div>
            </div>

            <div
                v-if="error"
                class="border-t border-red-100 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-950 dark:bg-red-950/40 dark:text-red-200"
            >
                {{ error }}
                <NuxtLink
                    v-if="missingModel"
                    to="/settings"
                    class="ml-1 font-medium underline"
                    @click="closePanel"
                    >Open Settings</NuxtLink
                >
            </div>

            <form
                class="study-chat-composer mt-2 shrink-0"
                @submit.prevent="sendMessage"
            >
                <div class="relative">
                    <UTextarea
                        ref="inputEl"
                        v-model="input"
                        :rows="2"
                        class="w-full"
                        placeholder="Ask about this page…"
                        aria-label="Chat message"
                        :disabled="busy"
                        @keydown="onInputKeydown"
                    />
                    <AppButton color="primary"
                        type="submit"
                        aria-label="Send message"
                        class="absolute bottom-2 right-2 size-9 justify-center"
                        :disabled="busy || !input.trim()"
                    >
                        <ArrowUp aria-hidden="true" :size="20" />
                    </AppButton>
                </div>
            </form>
        </section>

        <Teleport :key="docked ? 'dock' : 'floating'" defer to="#mobile-study-assistant" :disabled="!docked">
            <AppButton native
                ref="triggerEl"
                type="button"
                class="tracer-chat-control fixed bottom-6 right-6 z-70 inline-flex h-12 w-12 items-center justify-center border border-slate-300 bg-white shadow-lg shadow-slate-900/15 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-900 dark:focus-visible:ring-offset-slate-950"
                :aria-expanded="panelOpen"
                aria-label="Chat with Tracer Assistant"
                @click="togglePanel"
            >
                <component :is="docked ? Sparkles : MessageSquare" :size="20" aria-hidden="true" />
            </AppButton>
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/composables/language";
import X from "@lucide/vue/dist/esm/icons/x.mjs";
import ArrowUp from "@lucide/vue/dist/esm/icons/arrow-up.mjs";
import Sparkles from "@lucide/vue/dist/esm/icons/sparkles.mjs";
import MessageSquare from "@lucide/vue/dist/esm/icons/message-square.mjs";
import { isWebPreviewRuntime } from "~/composables/platform/web";
import type { ChatMessage } from "~/composables/ai/chat";
import { createChatRevealQueue } from "~/composables/ai/chat-reveal";
import { createSettingsRepo, useTracerDb } from "~/composables/db";
import { useFloatingChatPreference } from "~/composables/floating-chat";
import { normalizeAiError } from "~/composables/ai/ux-errors";

defineProps<{ docked?: boolean }>();
const builtinChatSessionId = crypto.randomUUID();

type FloatingMessage = ChatMessage & { id: string; fullContent?: string };

const { t } = useAppLanguage();
const route = useRoute();
const { floatingChatEnabled, floatingChatReady } = useFloatingChatPreference();
const panelOpen = ref(false);
const input = ref("");
const busy = ref(false);
const error = ref<string | null>(null);
const missingModel = ref(false);
const messages = ref<FloatingMessage[]>([]);
const panelEl = ref<HTMLElement | null>(null);
const triggerEl = ref<{ contains: (node: Node | null) => boolean } | null>(null);
const messagesEl = ref<HTMLElement | null>(null);
const inputEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null);
const activeRequest = shallowRef<AbortController | null>(null);
let messageSequence = 0;
let cachedModel: { id: string; model: any } | null = null;
let cachedModelPromise: { id: string; promise: Promise<any> } | null = null;
let defaultModelRequest: Promise<any> | null = null;

function nextMessageId() {
    messageSequence += 1;
    return `floating-chat-${messageSequence}`;
}

function closePanel() {
    panelOpen.value = false;
}

function clearChat() {
    const controller = activeRequest.value;
    activeRequest.value = null;
    controller?.abort();
    cancelAllReveals();
    messages.value = [];
    error.value = null;
    missingModel.value = false;
    busy.value = false;
    void nextTick(() => inputEl.value?.textareaRef?.focus());
}

function togglePanel() {
    panelOpen.value = !panelOpen.value;
    if (panelOpen.value) {
        void getDefaultModel().catch(() => {});
        void nextTick(() => inputEl.value?.textareaRef?.focus());
    }
}

function onDocumentPointerDown(event: PointerEvent) {
    if (!panelOpen.value) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (panelEl.value?.contains(target) || triggerEl.value?.contains(target))
        return;
    closePanel();
}

function onDocumentKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && panelOpen.value) closePanel();
}

function onInputKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void sendMessage();
}

function pageContextSnapshot() {
    const main = document.querySelector("main");
    if (!main) return "";

    const sections = [main.innerText];
    const controls = Array.from(
        main.querySelectorAll<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >("input, textarea, select"),
    )
        .filter(
            (control) =>
                !(
                    control instanceof HTMLInputElement &&
                    control.type === "password"
                ),
        )
        .map((control) => {
            const label =
                control.getAttribute("aria-label") ||
                control.getAttribute("name") ||
                control.getAttribute("placeholder") ||
                control.tagName.toLowerCase();
            if (
                control instanceof HTMLInputElement &&
                (control.type === "checkbox" || control.type === "radio")
            ) {
                return `${label}: ${control.checked ? "selected" : "not selected"}`;
            }
            return control.value.trim()
                ? `${label}: ${control.value.trim()}`
                : "";
        })
        .filter(Boolean);

    if (controls.length)
        sections.push(`Current form values:\n${controls.join("\n")}`);
    return sections.filter(Boolean).join("\n\n");
}

function pageTitle() {
    return (
        document.querySelector("main h1")?.textContent?.trim() || document.title
    );
}

function scrollToLatestMessage() {
    if (!messagesEl.value) return;
    messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
}

function updateMessage(
    messageId: string,
    update: (message: FloatingMessage) => FloatingMessage,
) {
    const index = messages.value.findIndex(
        (message) => message.id === messageId,
    );
    if (index < 0) return false;
    const current = messages.value[index];
    if (!current) return false;
    messages.value = [
        ...messages.value.slice(0, index),
        update(current),
        ...messages.value.slice(index + 1),
    ];
    return true;
}

const {
    enqueue: enqueueReveal,
    finish: finishReveal,
    cancel: cancelReveal,
    cancelAll: cancelAllReveals,
} = createChatRevealQueue<FloatingMessage>({
    getMessage: (messageId) =>
        messages.value.find((message) => message.id === messageId),
    updateMessage,
    onReveal: () => void nextTick().then(scrollToLatestMessage),
});

async function loadDefaultModel() {
    if (isWebPreviewRuntime())
        throw new Error(
            "Choose a default AI model in Settings to use page chat.",
        );
    const db = await useTracerDb();
    const settings = await createSettingsRepo(db).get();
    if (!settings.defaultModelId) {
        missingModel.value = true;
        throw new Error(
            "Choose a default AI model in Settings to use page chat.",
        );
    }
    const route = [settings.defaultModelId, ...settings.fallbackModelIds];
    const cacheId = route.join("\n");
    if (cachedModel?.id === cacheId) return cachedModel.model;
    const existing = cachedModelPromise;
    const promise =
        existing?.id === cacheId
            ? existing.promise
            : import("~/composables/ai/registry")
                  .then(({ resolveAiModel }) => resolveAiModel(route))
                  .finally(() => {
                      if (cachedModelPromise?.id === cacheId) {
                          cachedModelPromise = null;
                      }
                  });
    if (existing?.id !== cacheId) cachedModelPromise = { id: cacheId, promise };
    const model = await promise;
    cachedModel = { id: cacheId, model };
    return model;
}

function getDefaultModel() {
    if (defaultModelRequest) return defaultModelRequest;
    const request = loadDefaultModel().finally(() => {
        if (defaultModelRequest === request) defaultModelRequest = null;
    });
    defaultModelRequest = request;
    return request;
}

async function sendMessage() {
    const text = input.value.trim();
    if (!text || busy.value) return;

    error.value = null;
    missingModel.value = false;
    input.value = "";
    const userMessage: FloatingMessage = {
        id: nextMessageId(),
        role: "user",
        content: text,
    };
    messages.value.push(userMessage);
    const assistantMessage: FloatingMessage = {
        id: nextMessageId(),
        role: "assistant",
        content: "",
        fullContent: "",
    };
    messages.value.push(assistantMessage);
    busy.value = true;
    activeRequest.value?.abort();
    const controller = new AbortController();
    activeRequest.value = controller;

    try {
        await nextTick();
        if (controller.signal.aborted) return;
        scrollToLatestMessage();
        const [model, chat] = await Promise.all([
            getDefaultModel(),
            import("~/composables/ai/chat"),
        ]);
        if (controller.signal.aborted) return;
        const pageContext = {
            route: route.fullPath,
            title: pageTitle(),
            context: pageContextSnapshot(),
        };
        const system = chat.buildPageAwareChatSystemPrompt(pageContext);
        const prior = chat.takeRecentChatMessages(
            messages.value.slice(0, -1).map((message) => ({
                role: message.role,
                content: message.fullContent ?? message.content,
            })),
        );
        const result = await chat.streamGroundedChatText({
            model,
            system,
            messages: prior,
            builtinContext: pageContext,
            sessionId: builtinChatSessionId,
            abortSignal: controller.signal,
        });

        for await (const chunk of result.textStream) {
            enqueueReveal(assistantMessage.id, chunk);
        }
        finishReveal(assistantMessage.id);
    } catch (cause) {
        if (controller.signal.aborted) {
            cancelReveal(assistantMessage.id);
            return;
        }
        const partial = messages.value.find(message => message.id === assistantMessage.id)?.fullContent?.trim();
        if (partial) finishReveal(assistantMessage.id);
        else {
            cancelReveal(assistantMessage.id);
            messages.value = messages.value.filter(message => message.id !== assistantMessage.id);
        }
        error.value = `${partial ? 'Response interrupted. ' : ''}${normalizeAiError(cause).message}`;
    } finally {
        if (activeRequest.value === controller) activeRequest.value = null;
        if (!controller.signal.aborted) busy.value = false;
        await nextTick();
        scrollToLatestMessage();
    }
}

watch(floatingChatEnabled, (enabled) => {
    if (!enabled) closePanel();
});

onMounted(() => {
    document.addEventListener("pointerdown", onDocumentPointerDown);
    document.addEventListener("keydown", onDocumentKeydown);
});

onBeforeUnmount(() => {
    activeRequest.value?.abort();
    cancelAllReveals();
    document.removeEventListener("pointerdown", onDocumentPointerDown);
    document.removeEventListener("keydown", onDocumentKeydown);
});
</script>

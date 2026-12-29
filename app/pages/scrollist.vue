<script setup lang="ts">
import X from "@lucide/vue/dist/esm/icons/x.mjs"
import ArrowRight from "@lucide/vue/dist/esm/icons/arrow-right.mjs"
import { loadPlayerAPI } from "~/composables/scrollist-player"
import { loadClips, makeFeed, type Card } from "~/composables/scrollist"

const suggestions = [
  ["Photosynthesis", "Biology"],
  ["Newton’s laws", "Physics"],
  ["World War I", "History"],
  ["Probability", "Math"],
] as const
const topics = ref<string[]>([])
const draft = ref("")
const loading = ref(false)
const error = ref("")
const owner = ref("")
const cards = ref<Card[]>([])
const controller = new AbortController()
onBeforeUnmount(() => controller.abort())

function editTopics() {
  cards.value = []
  error.value = ""
}

function selected(topic: string) {
  return topics.value.findIndex(
    (value) => value.toLowerCase() === topic.toLowerCase(),
  )
}

function add(value: string) {
  const topic = value.trim().replace(/\s+/g, " ")
  if (!topic || loading.value) return
  if (selected(topic) < 0 && topics.value.length < 5) topics.value.push(topic)
  if (value === draft.value) draft.value = ""
  error.value = ""
}

async function start() {
  if (loading.value) return
  add(draft.value)
  if (!topics.value.length) return
  loading.value = true
  // Resolve the player API in parallel with topic discovery.
  void loadPlayerAPI().catch(() => {})
  error.value = ""
  try {
    const results = await Promise.allSettled(
      topics.value.map((topic) => loadClips(topic, controller.signal)),
    )
    const groups = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    )
    const failed = results.find((result) => result.status === "rejected")
    if (!groups.length) throw failed?.reason
    owner.value = groups[0]!.owner
    cards.value = makeFeed(groups)
    if (!cards.value.length)
      error.value =
        failed?.reason?.message ||
        "No YouTube Shorts found. Try a broader topic."
    else if (failed || groups.some((group) => !group.clips.length))
      error.value = "Some topics have no available videos."
    window.scrollTo(0, 0)
  } catch (reason) {
    error.value =
      reason instanceof Error
        ? reason.message
        : "Could not load your feed. Try again."
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main
    v-if="!cards.length"
    class="mx-auto flex w-full max-w-180 flex-col gap-5 pt-9 pb-12 sm:pt-16"
  >
    <h1
      class="mx-auto max-w-102 text-center text-[38px] leading-[1.11] font-bold tracking-[-0.045em] sm:text-[56px]"
    >
      What do you<br />
      want to study?
    </h1>
    <p class="text-center text-[17px] text-muted">
      Pick a few topics for a feed of short videos and quizzes.
    </p>
    <form class="rounded-[12px] p-4" @submit.prevent="add(draft)">
      <div v-if="topics.length" class="mb-3 flex flex-wrap gap-2">
        <button
          v-for="(topic, index) in topics"
          :key="topic"
          type="button"
          :disabled="loading"
          class="flex max-w-full items-center gap-3 rounded-full bg-muted px-3 py-2 text-sm font-normal!"
          :aria-label="'Remove ' + topic"
          @click="topics.splice(index, 1)"
        >
          <span class="wrap-anywhere">{{ topic }}</span><X
            :size="14"
            class="shrink-0"
          />
        </button>
      </div>
      <div class="flex gap-2.5">
        <input
          v-model="draft"
          :disabled="loading || topics.length >= 5"
          maxlength="100"
          aria-label="Study topic"
          :placeholder="
            topics.length >= 5
              ? 'Up to five topics'
              : 'Add a topic, e.g. geometric series'
          "
          class="h-12 min-w-0 flex-1 rounded-[10px] bg-muted px-3.5 text-[15px]"
        />
        <button
          :disabled="loading || !draft.trim() || topics.length >= 5"
          class="action"
        >
          Add
        </button>
      </div>
    </form>
    <h2 class="text-[15px] font-bold">Suggested topics</h2>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <button
        v-for="[topic, subject] in suggestions"
        :key="topic"
        class="flex min-h-21 flex-col justify-center gap-1 rounded-[14px] bg-muted p-3 text-left hover:bg-elevated"
        :aria-pressed="selected(topic) >= 0"
        :disabled="
          loading ||
          (topics.length >= (draft.trim() ? 4 : 5) && selected(topic) < 0)
        "
        @click="
          selected(topic) >= 0 ? topics.splice(selected(topic), 1) : add(topic)
        "
      >
        <span class="flex items-center gap-1 text-sm font-bold"
          ><AppIcon
            :name="selected(topic) >= 0 ? 'check' : 'plus'"
            :size="14"
          />
          {{ topic }}</span
        >
        <span class="text-[13px] font-normal! text-muted">{{ subject }}</span>
      </button>
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <button
      class="action mt-3 self-end"
      :disabled="loading || (!topics.length && !draft.trim())"
      @click="start"
    >
      {{ loading ? "Finding videos…" : "Start study feed" }}
    </button>
  </main>
  <ScrollistFeed
    v-else
    :cards="cards"
    :owner="owner"
    :notice="error"
    @edit="editTopics"
  />
</template>

<style scoped>
.action {
  display: flex;
  align-items: center;
  gap: 16px;
  background: var(--ui-text-highlighted);
  color: var(--ui-bg);
  border-radius: 11px;
  height: 48px;
  padding: 0 18px;
  font-size: 15px;
  font-weight: 650;
}
button:enabled {
  cursor: pointer;
}
button:disabled {
  opacity: 0.55;
}
</style>

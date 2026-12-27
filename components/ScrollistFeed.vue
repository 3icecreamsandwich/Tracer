<script setup lang="ts">
import Volume2 from "@lucide/vue/dist/esm/icons/volume-2.mjs"
import VolumeX from "@lucide/vue/dist/esm/icons/volume-x.mjs"
import Pencil from "@lucide/vue/dist/esm/icons/pencil.mjs"
import NotebookText from "@lucide/vue/dist/esm/icons/notebook-text.mjs"
import NotebookPen from "@lucide/vue/dist/esm/icons/notebook-pen.mjs"
import ExternalLink from "@lucide/vue/dist/esm/icons/external-link.mjs"
import { openExternal } from "~/src/composables/ai/github-oauth/external"
import { browserStorageKey } from "~/src/composables/platform/web"
import type { Card } from "~/src/composables/scrollist"

const props = defineProps<{ cards: Card[]; owner: string; notice: string }>()
defineEmits<{ edit: [] }>()
const viewport = ref<HTMLElement>()
const players = ref<{ togglePlayback: () => void }[]>([])
const active = ref(0)
const muted = ref(false)
const current = computed(() => props.cards[active.value]!)
// Keep the previous card and two upcoming players mounted, even across quizzes.
const prepared = computed(() => {
  const indices = new Set([active.value - 1, active.value])
  let remaining = 2
  for (let i = active.value + 1; remaining && i < props.cards.length; i++) {
    if (!props.cards[i]?.clip) continue
    indices.add(i)
    remaining--
  }
  return indices
})
const editing = ref(false)
const panelOpen = ref(false)
const saved = ref<{ key: string; title: string; text: string }[]>([])
const prefix = computed(() =>
  browserStorageKey("scrollist:" + props.owner + ":"),
)
const titleKey = (key: string) => "title:" + key

function showNotes() {
  saved.value = []
  noteError.value = ""
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix.value)) continue
      const id = key.slice(prefix.value.length)
      const clip = props.cards.find((card) => card.clip?.id === id)?.clip
      const title =
        clip?.title || localStorage.getItem(titleKey(key)) || "YouTube · " + id
      saved.value.push({ key, title, text: localStorage.getItem(key) || "" })
    }
  } catch {
    noteError.value = "Could not read notes on this device."
  }
  panelOpen.value = true
}
const note = ref("")
const noteKey = ref("")
const noteTitle = ref("")
const noteError = ref("")
const linkError = ref(false)
const answers = reactive<Record<number, string>>({})
const revealed = reactive<Record<number, boolean>>({})
let lastWheelEvent = -Infinity

function syncPosition() {
  const el = viewport.value
  const slideHeight = el?.firstElementChild?.getBoundingClientRect().height
  if (!el || !slideHeight) return
  active.value = Math.max(
    0,
    Math.min(props.cards.length - 1, Math.round(el.scrollTop / slideHeight)),
  )
  linkError.value = false
}

function move(delta: number) {
  const el = viewport.value
  if (!el) return
  const target = Math.max(
    0,
    Math.min(props.cards.length - 1, active.value + delta),
  )
  const slide = el.children[target]
  if (!(slide instanceof HTMLElement)) return
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches
  el.scrollTo({
    top: slide.offsetTop,
    behavior: reducedMotion ? "instant" : "smooth",
  })
}

function onKeydown(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (
    editing.value ||
    panelOpen.value ||
    document.querySelector('[role="dialog"], [role="alertdialog"]')
  )
    return
  const target = event.target
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest(
        'input, textarea, select, [role="textbox"], [role="menu"]',
      ))
  )
    return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    move(event.key === "ArrowDown" ? 1 : -1)
  } else if (event.code === "Space" && current.value.clip) {
    if (
      target instanceof Element &&
      target.closest('button, a, [role="button"]')
    )
      return
    event.preventDefault()
    if (!event.repeat)
      players.value.forEach((player) => player.togglePlayback())
  }
}

onMounted(() => window.addEventListener("keydown", onKeydown))
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown))

function onWheel(event: WheelEvent) {
  if (
    event.ctrlKey ||
    !event.deltaY ||
    Math.abs(event.deltaX) > Math.abs(event.deltaY)
  )
    return
  const direction = Math.sign(event.deltaY)
  const target =
    event.target instanceof Element
      ? event.target.closest("textarea, article")
      : null
  if (
    target &&
    (direction < 0
      ? target.scrollTop > 0
      : target.scrollTop + target.clientHeight < target.scrollHeight - 1)
  )
    return
  event.preventDefault()
  const startsGesture = event.timeStamp - lastWheelEvent > 160
  lastWheelEvent = event.timeStamp
  if (startsGesture) move(direction)
}

function editNote(key: string, title: string) {
  panelOpen.value = false
  editing.value = true
  noteKey.value = key
  noteTitle.value = title
  noteError.value = ""
  note.value = ""
  try {
    note.value = localStorage.getItem(noteKey.value) || ""
  } catch {
    noteError.value = "Could not read notes on this device."
  }
}

function saveNote() {
  try {
    if (note.value.trim()) {
      localStorage.setItem(noteKey.value, note.value)
      localStorage.setItem(titleKey(noteKey.value), noteTitle.value)
    } else {
      localStorage.removeItem(noteKey.value)
      localStorage.removeItem(titleKey(noteKey.value))
    }
    editing.value = false
  } catch {
    noteError.value =
      "Could not save on this device. Copy your note before closing."
  }
}

async function original() {
  const clip = current.value.clip
  if (!clip) return
  try {
    await openExternal(
      "https://www.youtube.com/watch?v=" + encodeURIComponent(clip.id),
    )
  } catch {
    linkError.value = true
  }
}
</script>

<template>
  <main class="feed mx-auto flex max-w-5xl flex-col gap-1">
    <p
      v-if="notice || linkError"
      role="status"
      class="media-column mx-auto text-sm"
    >
      {{ linkError ? "Could not open YouTube." : notice }}
    </p>
    <div class="stage relative min-h-0 flex-1">
      <div
        ref="viewport"
        tabindex="0"
        aria-label="Study feed"
        class="viewport h-full w-full"
        @wheel="onWheel"
        @scroll="syncPosition"
      >
        <section
          v-for="(card, index) in cards"
          :key="index"
          class="slide flex h-full justify-center"
        >
          <div
            class="media-column flex h-full flex-col pb-3"
            :inert="index !== active"
          >
            <ScrollistPlayer
              v-if="card.clip && prepared.has(index)"
              ref="players"
              :clip="card.clip"
              :active="index === active"
              v-model:muted="muted"
            />
            <template v-else-if="!card.clip">
              <article
                class="my-auto flex h-111.5 max-h-full w-full max-w-115 flex-col gap-5 overflow-auto rounded-2xl bg-muted p-6"
              >
                <h2 class="text-2xl font-semibold wrap-anywhere">
                  {{ card.question }}
                </h2>
                <textarea
                  v-model="answers[index]"
                  aria-label="Your answer"
                  placeholder="Your answer"
                  class="min-h-24 flex-1 resize-none rounded-[12px] bg-default p-3"
                  rows="3"
                />
                <p v-if="revealed[index]">
                  {{
                    card.solution ||
                    "Check your answer against the previous video. Did you include the main idea and a specific example?"
                  }}
                </p>
                <div class="flex shrink-0 gap-3">
                  <AppButton
                    v-if="!revealed[index]"
                    class="flex-1"
                    @click="revealed[index] = true"
                    >{{
                      card.solution ? "Show answer" : "Self-check"
                    }}</AppButton
                  >
                  <AppButton
                    v-if="index + 1 < cards.length"
                    class="flex-1"
                    :color="revealed[index] ? undefined : 'secondary'"
                    @click="move(1)"
                  >
                    {{ revealed[index] ? "Continue" : "Skip" }}
                  </AppButton>
                  <AppButton
                    v-else
                    class="flex-1"
                    :color="revealed[index] ? undefined : 'secondary'"
                    @click="$emit('edit')"
                    >Choose more topics</AppButton
                  >
                </div>
              </article>
            </template>
          </div>
        </section>
      </div>
      <aside
        class="player-actions absolute inset-y-0 flex flex-col justify-between gap-2 pb-3"
      >
        <div class="flex flex-col gap-2">
          <button
            aria-label="Edit topics"
            title="Edit topics"
            @click="$emit('edit')"
          >
            <Pencil />
          </button>
          <button
            aria-label="Saved notes"
            title="Saved notes"
            @click="showNotes"
          >
            <NotebookText />
          </button>
        </div>
        <div v-if="current.clip" class="flex flex-col gap-2">
          <button
            :aria-label="muted ? 'Unmute' : 'Mute'"
            :title="muted ? 'Unmute' : 'Mute'"
            @click="muted = !muted"
          >
            <VolumeX v-if="muted" /><Volume2 v-else />
          </button>
          <button
            aria-label="Take notes"
            title="Take notes"
            @click="editNote(prefix + current.clip.id, current.clip.title)"
          >
            <NotebookPen />
          </button>
          <button
            aria-label="Open in YouTube"
            title="Open in YouTube"
            @click="original"
          >
            <ExternalLink />
          </button>
        </div>
      </aside>
    </div>
    <BaseModal
      :open="editing"
      title="Video notes"
      close-label="Close video notes"
      panel-class="max-w-[460px]"
      @close="editing = false"
    >
      <form class="flex flex-col gap-4" @submit.prevent="saveNote">
        <p class="text-base font-bold">{{ noteTitle }}</p>
        <textarea
          v-model="note"
          aria-label="Video notes"
          rows="7"
          autofocus
          class="rounded-[12px] bg-muted p-3"
        />
        <p v-if="noteError" role="alert">{{ noteError }}</p>
        <div class="flex justify-end gap-3">
          <AppButton type="button" color="secondary" @click="editing = false"
            >Cancel</AppButton
          >
          <AppButton type="submit">Save note</AppButton>
        </div>
      </form>
    </BaseModal>
    <USlideover v-model:open="panelOpen" title="Saved notes" :close="false">
      <template #close>
        <AppButton
          color="secondary"
          class="size-9"
          aria-label="Close saved notes"
          ><AppIcon name="close" :size="20"
        /></AppButton>
      </template>
      <template #body>
        <p v-if="!saved.length" class="text-muted">
          {{ noteError || "No saved notes yet." }}
        </p>
        <button
          v-for="entry in saved"
          :key="entry.key"
          class="mb-3 block w-full rounded-[12px] bg-muted p-4 text-left wrap-anywhere"
          @click="editNote(entry.key, entry.title)"
        >
          <span class="block font-bold">{{ entry.title }}</span>
          <span class="mt-2 block font-normal whitespace-pre-wrap">{{
            entry.text
          }}</span>
        </button>
      </template>
    </USlideover>
  </main>
</template>

<style scoped>
.feed {
  height: calc(100dvh - var(--tracer-topbar-height));
  min-height: 410px;
  --action-width: 56px;
  --player-width: min(
    max(240px, 51dvh),
    calc(100% - 2 * (var(--action-width) + 12px))
  );
}
.media-column {
  width: var(--player-width);
}
.player-actions {
  left: calc(50% + var(--player-width) / 2 + 12px);
  pointer-events: none;
}
.player-actions button {
  pointer-events: auto;
}
.viewport {
  position: relative;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  overscroll-behavior: contain;
  overflow-anchor: none;
  scrollbar-width: none;
}
.slide {
  scroll-snap-align: start;
  scroll-snap-stop: always;
}
button:enabled {
  cursor: pointer;
}
button:disabled {
  opacity: 0.35;
}
aside button {
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: var(--ui-bg-muted);
  width: 56px;
  height: 56px;
}
aside button:hover:enabled {
  background: var(--ui-bg-elevated);
}
@media (max-width: 767px) {
  .feed {
    --action-width: 42px;
    --player-width: calc(100% - var(--action-width) - 12px);
    height: calc(
      100dvh - var(--tracer-topbar-height) - 64px - env(safe-area-inset-bottom)
    );
  }
  aside button {
    width: 42px;
    height: 44px;
  }
  .media-column {
    margin-inline: 0 auto;
  }
  .player-actions {
    left: auto;
    right: 0;
  }
}
</style>

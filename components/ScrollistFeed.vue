<script setup lang="ts">
import ChevronUp from '@lucide/vue/dist/esm/icons/chevron-up.mjs'
import ChevronDown from '@lucide/vue/dist/esm/icons/chevron-down.mjs'
import NotebookPen from '@lucide/vue/dist/esm/icons/notebook-pen.mjs'
import ExternalLink from '@lucide/vue/dist/esm/icons/external-link.mjs'
import { openExternal } from '~/src/composables/ai/github-oauth/external'
import { browserStorageKey } from '~/src/composables/platform/web'
import type { Card } from '~/src/composables/scrollist'

const props = defineProps<{ cards: Card[]; owner: string; notice: string }>()
defineEmits<{ edit: [] }>()
const viewport = ref<HTMLElement>()
const active = ref(0)
const current = computed(() => props.cards[active.value]!)
const notes = ref<HTMLDialogElement>()
const note = ref('')
const noteKey = ref('')
const noteTitle = ref('')
const noteError = ref('')
const linkError = ref(false)
const answers = reactive<Record<number, string>>({})
const revealed = reactive<Record<number, boolean>>({})

function syncPosition() {
  const el = viewport.value
  if (!el?.clientHeight) return
  active.value = Math.max(0, Math.min(props.cards.length - 1, Math.round(el.scrollTop / el.clientHeight)))
  linkError.value = false
}

function move(delta: number) {
  const el = viewport.value
  if (el) el.scrollTop = (active.value + delta) * el.clientHeight
}

function editNote() {
  const clip = current.value.clip
  if (!clip) return
  noteKey.value = browserStorageKey('scrollist:' + props.owner + ':' + clip.id)
  noteTitle.value = clip.title
  noteError.value = ''
  note.value = ''
  try {
    note.value = localStorage.getItem(noteKey.value) || ''
  } catch {
    noteError.value = 'Could not read notes on this device.'
  }
  notes.value?.showModal()
}

function saveNote() {
  try {
    if (note.value.trim()) localStorage.setItem(noteKey.value, note.value)
    else localStorage.removeItem(noteKey.value)
    notes.value?.close()
  } catch {
    noteError.value = 'Could not save on this device. Copy your note before closing.'
  }
}

async function original() {
  const clip = current.value.clip
  if (!clip) return
  try {
    await openExternal('https://www.youtube.com/watch?v=' + encodeURIComponent(clip.id))
  } catch {
    linkError.value = true
  }
}
</script>

<template>
  <main class="feed mx-auto flex max-w-[620px] flex-col gap-2 py-2">
    <header class="flex items-center justify-between gap-3 text-sm">
      <button class="shrink-0 rounded-xl bg-muted px-3 py-2 font-medium" @click="$emit('edit')">Edit topics</button>
      <span class="truncate text-muted">{{ current.topic }}</span>
      <div class="flex shrink-0 items-center gap-1">
        <span class="tabular-nums">{{ active + 1 }} / {{ cards.length }}</span>
        <button class="nav" aria-label="Previous card" :disabled="!active" @click="move(-1)"><ChevronUp /></button>
        <button class="nav" aria-label="Next card" :disabled="active === cards.length - 1" @click="move(1)"><ChevronDown /></button>
      </div>
    </header>
    <p v-if="notice || linkError" role="status" class="text-sm">{{ linkError ? 'Could not open YouTube.' : notice }}</p>
    <div class="stage flex min-h-0 flex-1 justify-center gap-3">
      <div ref="viewport" tabindex="0" aria-label="Study feed" class="viewport min-h-0 min-w-0"
        @scroll="syncPosition" @keydown.self.down.prevent="move(1)" @keydown.self.up.prevent="move(-1)">
        <section v-for="(card, index) in cards" :key="index" class="slide flex h-full justify-center gap-3">
          <template v-if="index === active">
            <template v-if="card.clip">
              <div class="flex w-full min-w-0 flex-col gap-2">
                <iframe class="min-h-[200px] w-full flex-1 rounded-2xl bg-black" :title="card.clip.title"
                  :src="'https://www.youtube-nocookie.com/embed/' + card.clip.id + '?playsinline=1&rel=0'"
                  referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen />
                <div class="text-sm">
                  <p class="truncate font-medium" :title="card.clip.title">{{ card.clip.title }}</p>
                  <p class="truncate text-muted">YouTube · {{ card.clip.channel }}</p>
                </div>
              </div>
            </template>
            <article v-else class="my-auto flex max-h-full w-full max-w-[460px] flex-col gap-5 overflow-auto rounded-2xl bg-muted p-6">
              <p class="text-sm font-medium text-muted">{{ card.solution ? 'Quick quiz' : 'Recall practice' }} · {{ card.topic }}</p>
              <h2 class="text-2xl font-semibold wrap-anywhere">{{ card.question }}</h2>
              <textarea v-model="answers[index]" aria-label="Your answer" placeholder="Your answer" class="rounded-xl bg-default p-3" rows="3" />
              <p v-if="revealed[index]">{{ card.solution || 'Check your answer against the previous video. Did you include the main idea and a specific example?' }}</p>
              <AppButton v-else @click="revealed[index] = true">{{ card.solution ? 'Show answer' : 'Self-check' }}</AppButton>
              <button v-if="index + 1 < cards.length" @click="move(1)">{{ revealed[index] ? 'Continue' : 'Skip' }}</button>
              <button v-else @click="$emit('edit')">Choose more topics</button>
            </article>
          </template>
        </section>
      </div>
      <aside v-if="current.clip" class="flex shrink-0 flex-col justify-end gap-2 pb-12">
        <button aria-label="Take notes" title="Take notes" @click="editNote"><NotebookPen /></button>
        <button aria-label="Open in YouTube" title="Open in YouTube" @click="original"><ExternalLink /></button>
      </aside>
    </div>
    <dialog ref="notes" aria-label="Video notes" @keydown.esc="notes?.close()" class="m-auto w-[min(92vw,460px)] rounded-2xl bg-default p-5 text-default backdrop:bg-black/40">
      <form class="flex flex-col gap-4" @submit.prevent="saveNote">
        <h2 class="text-xl font-semibold">Video notes</h2>
        <p class="line-clamp-2 text-sm">{{ noteTitle }}</p>
        <textarea v-model="note" aria-label="Video notes" rows="7" autofocus class="rounded-xl bg-muted p-3" />
        <p class="text-sm text-muted" role="status">{{ noteError || 'Notes are saved on this device.' }}</p>
        <div class="flex justify-end gap-4">
          <button type="button" @click="notes?.close()">Cancel</button>
          <AppButton type="submit">Save note</AppButton>
        </div>
      </form>
    </dialog>
  </main>
</template>

<style scoped>
.feed { height: calc(100dvh - var(--tracer-topbar-height)); min-height: 360px; }
.stage { container-type: size; }
.viewport { width: max(240px, 59cqh); overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; overflow-anchor: none; scrollbar-width: none; }
.slide { scroll-snap-align: start; scroll-snap-stop: always; }
button:enabled { cursor: pointer; }
button:disabled { opacity: .35; }
.nav, aside button { display: grid; place-items: center; border-radius: 12px; width: 36px; height: 36px; }
aside button { background: var(--ui-bg-muted); width: 56px; height: 56px; }
button:hover:enabled { background: var(--ui-bg-elevated); }
@media (max-width: 767px) {
  .feed { height: calc(100dvh - var(--tracer-topbar-height) - 70px - env(safe-area-inset-bottom)); }
  aside button { width: 42px; height: 44px; }
  .viewport { width: 100%; }
}
</style>

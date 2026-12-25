<script setup lang="ts">
import Volume2 from '@lucide/vue/dist/esm/icons/volume-2.mjs'
import VolumeX from '@lucide/vue/dist/esm/icons/volume-x.mjs'
import Pencil from '@lucide/vue/dist/esm/icons/pencil.mjs'
import NotebookText from '@lucide/vue/dist/esm/icons/notebook-text.mjs'
import NotebookPen from '@lucide/vue/dist/esm/icons/notebook-pen.mjs'
import ExternalLink from '@lucide/vue/dist/esm/icons/external-link.mjs'
import { openExternal } from '~/src/composables/ai/github-oauth/external'
import { browserStorageKey } from '~/src/composables/platform/web'
import type { Card } from '~/src/composables/scrollist'

const props = defineProps<{ cards: Card[]; owner: string; notice: string }>()
defineEmits<{ edit: [] }>()
const viewport = ref<HTMLElement>()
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
const prefix = computed(() => browserStorageKey('scrollist:' + props.owner + ':'))
const titleKey = (key: string) => 'title:' + key

function showNotes() {
  saved.value = []
  noteError.value = ''
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix.value)) continue
      const id = key.slice(prefix.value.length)
      const clip = props.cards.find(card => card.clip?.id === id)?.clip
      const title = clip?.title || localStorage.getItem(titleKey(key)) || 'YouTube · ' + id
      saved.value.push({ key, title, text: localStorage.getItem(key) || '' })
    }
  } catch {
    noteError.value = 'Could not read notes on this device.'
  }
  panelOpen.value = true
}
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

function editNote(key: string, title: string) {
  panelOpen.value = false
  editing.value = true
  noteKey.value = key
  noteTitle.value = title
  noteError.value = ''
  note.value = ''
  try {
    note.value = localStorage.getItem(noteKey.value) || ''
  } catch {
    noteError.value = 'Could not read notes on this device.'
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
  <main class="feed mx-auto flex max-w-[min(100%,calc(51dvh+24px))] flex-col gap-1 pb-1">
    <header class="flex items-center gap-2">
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-base font-bold" :title="current.clip?.title">{{ current.clip?.title || current.topic }}</h1>
        <p v-if="current.clip" class="truncate text-sm font-normal text-muted">YouTube · {{ current.clip.channel }}</p>
      </div>
    </header>
    <p v-if="notice || linkError" role="status" class="text-sm">{{ linkError ? 'Could not open YouTube.' : notice }}</p>
    <div class="stage flex min-h-0 flex-1 justify-center gap-3">
      <div ref="viewport" tabindex="0" aria-label="Study feed" class="viewport min-h-0 min-w-0"
        @scroll="syncPosition" @keydown.self.down.prevent="move(1)" @keydown.self.up.prevent="move(-1)">
        <section v-for="(card, index) in cards" :key="index" class="slide flex h-full justify-center gap-3">
          <ScrollistPlayer v-if="card.clip && prepared.has(index)" :clip="card.clip" :active="index === active" v-model:muted="muted" />
          <template v-else-if="!card.clip && index === active">
            <article class="my-auto flex h-111.5 max-h-full w-full max-w-115 flex-col gap-5 overflow-auto rounded-2xl bg-muted p-6">
              <h2 class="text-2xl font-semibold wrap-anywhere">{{ card.question }}</h2>
              <textarea v-model="answers[index]" aria-label="Your answer" placeholder="Your answer" class="min-h-24 flex-1 resize-none rounded-[12px] bg-default p-3" rows="3" />
              <p v-if="revealed[index]">{{ card.solution || 'Check your answer against the previous video. Did you include the main idea and a specific example?' }}</p>
              <div class="flex shrink-0 gap-3">
                <AppButton v-if="!revealed[index]" class="flex-1" @click="revealed[index] = true">{{ card.solution ? 'Show answer' : 'Self-check' }}</AppButton>
                <AppButton v-if="index + 1 < cards.length" class="flex-1" :color="revealed[index] ? undefined : 'secondary'" @click="move(1)">
                  {{ revealed[index] ? 'Continue' : 'Skip' }}
                </AppButton>
                <AppButton v-else class="flex-1" :color="revealed[index] ? undefined : 'secondary'" @click="$emit('edit')">Choose more topics</AppButton>
              </div>
            </article>
          </template>
        </section>
      </div>
      <aside class="flex shrink-0 flex-col justify-between gap-2">
        <div class="flex flex-col gap-2">
          <button aria-label="Edit topics" title="Edit topics" @click="$emit('edit')"><Pencil /></button>
          <button aria-label="Saved notes" title="Saved notes" @click="showNotes"><NotebookText /></button>
        </div>
        <div v-if="current.clip" class="flex flex-col gap-2">
          <button :aria-label="muted ? 'Unmute' : 'Mute'" :title="muted ? 'Unmute' : 'Mute'" @click="muted = !muted">
            <VolumeX v-if="muted" /><Volume2 v-else />
          </button>
          <button aria-label="Take notes" title="Take notes" @click="editNote(prefix + current.clip.id, current.clip.title)"><NotebookPen /></button>
          <button aria-label="Open in YouTube" title="Open in YouTube" @click="original"><ExternalLink /></button>
        </div>
      </aside>
    </div>
    <BaseModal :open="editing" title="Video notes" close-label="Close video notes" panel-class="max-w-[460px]" @close="editing = false">
      <form class="flex flex-col gap-4" @submit.prevent="saveNote">
        <p class="text-base font-bold">{{ noteTitle }}</p>
        <textarea v-model="note" aria-label="Video notes" rows="7" autofocus class="rounded-[12px] bg-muted p-3" />
        <p v-if="noteError" role="alert">{{ noteError }}</p>
        <div class="flex justify-end gap-3">
          <AppButton type="button" color="secondary" @click="editing = false">Cancel</AppButton>
          <AppButton type="submit">Save note</AppButton>
        </div>
      </form>
    </BaseModal>
    <USlideover v-model:open="panelOpen" title="Saved notes" :close="false">
      <template #close>
        <AppButton color="secondary" class="size-9" aria-label="Close saved notes"><AppIcon name="close" :size="20" /></AppButton>
      </template>
      <template #body>
        <p v-if="!saved.length" class="text-muted">{{ noteError || 'No saved notes yet.' }}</p>
        <button v-for="entry in saved" :key="entry.key" class="mb-3 block w-full rounded-[12px] bg-muted p-4 text-left wrap-anywhere"
          @click="editNote(entry.key, entry.title)">
          <span class="block font-bold">{{ entry.title }}</span>
          <span class="mt-2 block font-normal whitespace-pre-wrap">{{ entry.text }}</span>
        </button>
      </template>
    </USlideover>
  </main>
</template>

<style scoped>
.feed { height: calc(95dvh - var(--tracer-topbar-height)); min-height: 410px; }
.stage { container-type: size; }
.viewport { width: max(240px, 56.25cqh); overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; overflow-anchor: none; scrollbar-width: none; }
.slide { scroll-snap-align: start; scroll-snap-stop: always; }
button:enabled { cursor: pointer; }
button:disabled { opacity: .35; }
aside button { display: grid; place-items: center; border-radius: 12px; background: var(--ui-bg-muted); width: 56px; height: 56px; }
aside button:hover:enabled { background: var(--ui-bg-elevated); }
@media (max-width: 767px) {
  .feed { max-width: 100%; height: calc(95dvh - var(--tracer-topbar-height) - 70px - env(safe-area-inset-bottom)); }
  aside button { width: 42px; height: 44px; }
  .viewport { width: 100%; }
}
</style>

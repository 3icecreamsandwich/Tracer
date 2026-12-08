<template>
  <article class="library-card" :class="{ 'library-card--selected': selected }">
    <NuxtLink v-if="to" :to="to" :draggable="false" class="library-card__main" :aria-label="title"><h3>{{ title }}</h3></NuxtLink>
    <h3 v-else>{{ title }}</h3>
    <div class="library-card__description">
      <template v-if="previews?.length"><p v-for="line in previews.slice(0, 3)" :key="line" class="truncate">{{ line }}</p></template>
      <p v-else-if="description" :class="kind === 'set' ? 'truncate' : 'line-clamp-2'">{{ kind === 'set' ? description : excerpt }}</p>
    </div>
    <footer v-if="kind !== 'folder'" class="library-card__footer">
      <span class="library-card__author truncate">{{ author || 'Tracer' }}</span>
      <span v-if="kind === 'set' && setId" class="library-card__actions" @pointerdown.stop @click.stop>
        <NuxtLink :to="studyPath('flashcards')" @click="openStudy($event, 'flashcards')">Flashcards</NuxtLink>
        <NuxtLink :to="studyPath('learn')" @click="openStudy($event, 'learn')">Practice</NuxtLink>
        <NuxtLink :to="`${setPath}?mode=chat`">Chat</NuxtLink>
      </span>
    </footer>
    <slot />
  </article>
</template>
<script setup lang="ts">
import { openStudyFromLibraryCard } from '~/src/composables/navigation/app-navigation'

const props = defineProps<{ title: string; to?: string; description?: string | null; author?: string; kind?: 'set' | 'study-guide' | 'folder' | 'class'; setId?: string; published?: boolean; previews?: string[]; selected?: boolean }>()
const router = useRouter()
const setPath = computed(() => `/${props.published ? 'public-sets' : 'set'}/${props.setId}`)
const studyPath = (mode: 'flashcards' | 'learn') =>
  `/set/${props.setId}-${mode}${props.published ? '?published=1' : ''}`
function openStudy(event: MouseEvent, mode: 'flashcards' | 'learn') {
  if (!props.setId) return
  return openStudyFromLibraryCard(event, router, setPath.value, studyPath(mode))
}
const excerpt = computed(() => {
  const words = props.description?.trim().split(/\s+/) ?? []
  return words.slice(0, 15).join(' ') + (words.length > 15 ? '…' : '')
})
</script>
<style scoped>
.library-card { position:relative; display:flex; flex-direction:column; min-width:0; height:176px; overflow:hidden; padding:16px; border-radius:var(--tracer-radius-surface); background:var(--ui-bg-muted); transition:background-color 160ms ease,box-shadow 160ms ease; }
.library-card:hover { background:var(--ui-bg-elevated); }
.library-card--selected { box-shadow:inset 0 0 0 2px var(--ui-primary); }
.library-card__main { min-width:0; }
h3 { color:var(--ui-text-highlighted); font-size:1.125rem; line-height:1.4; font-weight:var(--font-weight-semibold); overflow-wrap:anywhere; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.library-card__main::after { content:''; position:absolute; inset:0; border-radius:inherit; }
.library-card__main:focus-visible { outline:none; }
.library-card:has(.library-card__main:focus-visible) { outline:2px solid var(--ui-primary); outline-offset:3px; }
.library-card__description { margin-top:10px; font-size:.9375rem; line-height:1.55; color:var(--ui-text-muted); }
.library-card__footer { display:flex; flex-wrap:wrap; align-items:center; gap:4px 12px; margin-top:auto; padding-top:8px; }
.library-card__author { min-width:0; flex:1 1 auto; font-size:.875rem; color:var(--ui-text-muted); }
.library-card__actions { position:relative; z-index:1; display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; font-size:.75rem; color:var(--ui-text); }
.library-card__actions a { display:inline-flex; min-height:28px; align-items:center; }
.library-card__actions a:hover, .library-card__actions a:focus-visible { text-decoration:underline; }
</style>

<script setup lang="ts">
import PlayingCardsFan from '@lucide/vue/dist/esm/icons/playing-cards-fan.mjs'
import Dumbbell from '@lucide/vue/dist/esm/icons/dumbbell.mjs'
import MessageSquare from '@lucide/vue/dist/esm/icons/message-square.mjs'
import BookOpen from '@lucide/vue/dist/esm/icons/book-open.mjs'
import { openStudyFromLibraryCard } from '~/src/composables/navigation/app-navigation'

const props = defineProps<{
  set: { id: string; title: string; description?: string | null; author?: string | null; to: string; kind: 'set' | 'study-guide'; published?: boolean }
  selected?: boolean
}>()

const router = useRouter()
const modes = [
  { key: 'flashcards', label: 'Flashcards', icon: PlayingCardsFan, color: 'var(--tracer-card-yellow)' },
  { key: 'learn', label: 'Practice', icon: Dumbbell, color: 'var(--tracer-card-red)' },
  { key: 'chat', label: 'Chat', icon: MessageSquare, color: 'var(--tracer-card-orange)' },
] as const
const authorInitials = computed(() =>
  (props.set.author ?? '').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase(),
)
const modePath = (mode: typeof modes[number]['key']) => mode === 'chat'
  ? `${props.set.to}?mode=chat`
  : `/set/${props.set.id}-${mode}${props.set.published ? '?published=1' : ''}`
</script>

<template>
  <article class="library-card relative h-(--tracer-card-height) min-w-0 justify-between p-3" :class="{ 'library-card--selected': selected }">
    <div class="flex flex-col gap-2">
      <h3 class="m-0 min-w-0 wrap-break-word text-[17px] leading-[23px] font-semibold text-default max-[767px]:text-[19px]">
        <NuxtLink :to="set.to" :draggable="false" class="after:absolute after:inset-0 after:rounded-xl">
          <span class="line-clamp-2">{{ set.title }}</span>
        </NuxtLink>
      </h3>
      <p v-if="set.description" :class="set.kind === 'set' ? 'line-clamp-2 max-[767px]:line-clamp-1' : 'line-clamp-3 max-[767px]:line-clamp-2'" class="m-0 w-full wrap-anywhere text-[13px] leading-[18px] font-[400] text-muted max-[767px]:text-[15px]">
        {{ set.description }}
      </p>
    </div>
    <footer class="flex min-h-7 items-center justify-between gap-2">
      <div v-if="set.author" class="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
        <span class="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-tracer-avatar font-semibold text-tracer-avatar-text" aria-hidden="true">
          {{ authorInitials }}
        </span>
        <span class="truncate">{{ set.author }}</span>
      </div>
      <div v-if="set.kind === 'set'" class="library-card__actions relative z-1 ml-auto flex shrink-0 items-center gap-2" data-card-actions @pointerdown.stop @click.stop>
        <NuxtLink
          v-for="mode in modes"
          :key="mode.key"
          :to="modePath(mode.key)"
          :draggable="false"
          :aria-label="mode.label"
          :title="mode.label"
          class="inline-flex size-7 items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          :style="{ color: mode.color }"
          @click="mode.key !== 'chat' && openStudyFromLibraryCard($event, router, set.to, modePath(mode.key))"
        >
          <component :is="mode.icon" :size="24" aria-hidden="true" />
        </NuxtLink>
      </div>
      <BookOpen v-else :size="24" class="ml-auto shrink-0 text-(--tracer-card-yellow)" role="img" aria-label="Study guide" />
    </footer>
  </article>
</template>

<style scoped>
.library-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  border-radius: 12px;
  background: var(--ui-bg-muted);
}
@media (max-width: 767px) {
  .library-card { gap: 8px; }
}
.library-card--selected {
  box-shadow: inset 0 0 0 2px var(--ui-primary);
}
@media (hover: hover) {
  .library-card__actions {
    opacity: 0;
    pointer-events: none;
  }
  .library-card:hover .library-card__actions,
  .library-card:focus-within .library-card__actions {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>

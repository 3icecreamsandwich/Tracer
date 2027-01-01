<script setup lang="ts">
import PlayingCardsFan from '@lucide/vue/dist/esm/icons/playing-cards-fan.mjs'
import Dumbbell from '@lucide/vue/dist/esm/icons/dumbbell.mjs'
import MessageSquare from '@lucide/vue/dist/esm/icons/message-square.mjs'
import BookOpen from '@lucide/vue/dist/esm/icons/book-open.mjs'
import { useAppLanguage } from '~/composables/language'
import { openStudyFromLibraryCard } from '~/composables/navigation/app-navigation'

const props = defineProps<{
  set: { id: string; title: string; description?: string | null; author?: string | null; to: string; kind: 'set' | 'study-guide'; published?: boolean }
  selected?: boolean
}>()

const router = useRouter()
const { t } = useAppLanguage()
const modes = [
  { key: 'flashcards', label: 'set.flashcards', icon: PlayingCardsFan, color: 'var(--tracer-card-yellow)' },
  { key: 'learn', label: 'set.learn', icon: Dumbbell, color: 'var(--tracer-card-orange)' },
  { key: 'chat', label: 'set.chat', icon: MessageSquare, color: 'var(--tracer-card-orange)' },
] as const
const modePath = (mode: typeof modes[number]['key']) => mode === 'chat'
  ? `${props.set.to}?mode=chat`
  : `/set/${props.set.id}-${mode}${props.set.published ? '?published=1' : ''}`
</script>

<template>
  <article class="library-card relative h-(--tracer-card-height) min-w-0 justify-between p-(--tracer-card-padding)" :class="{ 'library-card--selected': selected }">
    <div class="flex flex-col gap-2">
      <h3 class="m-0 min-w-0 wrap-break-word text-[17px] leading-5.75 font-semibold text-default max-[767px]:text-[19px]">
        <NuxtLink :to="set.to" :draggable="false" class="after:absolute after:inset-0 after:rounded-xl">
          <span class="line-clamp-2">{{ set.title }}</span>
        </NuxtLink>
      </h3>
      <p v-if="set.description" :class="set.kind === 'set' ? 'line-clamp-2' : 'line-clamp-3 max-[767px]:line-clamp-2'" class="m-0 w-full wrap-anywhere text-[13px] leading-4.5 font-normal text-muted max-[767px]:text-[15px]">
        {{ set.description }}
      </p>
    </div>
    <footer class="flex min-h-7 items-center justify-between gap-2">
      <div v-if="set.author" class="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
        <UserAvatar :name="set.author" :own="!set.published" :publisher="set.published ? set.id : undefined" class="size-6.5" />
        <span class="truncate">{{ set.author }}</span>
      </div>
      <div v-if="set.kind === 'set'" class="library-card__actions relative z-1 ml-auto flex shrink-0 items-center gap-2" data-card-actions @pointerdown.stop @click.stop>
        <NuxtLink
          v-for="mode in modes"
          :key="mode.key"
          :to="modePath(mode.key)"
          :draggable="false"
          :aria-label="t(mode.label)"
          :title="t(mode.label)"
          class="inline-flex size-7 items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          :style="{ color: mode.color }"
          @click="mode.key !== 'chat' && openStudyFromLibraryCard($event, router, set.to, modePath(mode.key))"
        >
          <component :is="mode.icon" :size="24" aria-hidden="true" />
        </NuxtLink>
      </div>
      <BookOpen v-else :size="24" class="ml-auto shrink-0 text-(--tracer-card-yellow)" role="img" :aria-label="t('studyGuide.title')" />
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

<template>
  <main class="tracer-content tracer-card-page">
    <h1 class="tracer-page-title">{{ t('public.catalog') }}</h1>
    <div class="mt-5 max-w-2xl">
      <div class="flex gap-3">
        <label class="sr-only" for="catalog-search">{{ t('public.search') }}</label>
        <UInput
          id="catalog-search"
          :ui="{ base: '!bg-elevated' }"
          v-model="search"
          type="search"
          :placeholder="t('public.search')"
          class="w-full min-w-0 flex-1"
        />
        <AppButton
          :variant="filtersOpen || tags.length ? 'solid' : 'white'"
          :aria-label="t('public.filters')"
          :aria-expanded="filtersOpen"
          aria-controls="catalog-filters"
          @click="filtersOpen = !filtersOpen"
          ><AppIcon name="filter" /><span class="hidden sm:inline">{{ t('public.filters') }}</span><span v-if="tags.length">{{ tags.length }}</span></AppButton
        >
      </div>
      <fieldset v-if="filtersOpen" id="catalog-filters" class="mt-4">
        <div class="flex flex-wrap gap-2">
          <AppButton native
            v-for="tag in PUBLIC_SET_TAGS"
            :key="tag"
            type="button"
            :aria-pressed="tags.includes(tag)"
            class="topic-filter"
            @click="toggle(tag)"
          >
            <Check v-if="tags.includes(tag)" :size="15" aria-hidden="true" />
            {{ t(`public.tag.${tag}`) }}
          </AppButton>
          <AppButton v-if="tags.length" variant="white" @click="tags = []">{{
            t('public.clear')
          }}</AppButton>
        </div>
      </fieldset>
    </div>
    <SectionEmpty
      v-if="!busy && !error && !items.length"
      kind="search"
      :description="t(search || tags.length ? 'public.noResults' : 'public.empty')"
    >
      <AppButton v-if="search || tags.length" @click="clearFilters">{{ t('public.clear') }}</AppButton>
    </SectionEmpty>
    <div v-if="!search.trim() && !tags.length" class="mt-6 space-y-6">
      <section v-for="section in popularSections" :key="section.tag" :aria-label="t(`public.tag.${section.tag}`)">
        <h2 class="text-xl font-semibold">{{ t(`public.tag.${section.tag}`) }}</h2>
        <ul class="tracer-card-grid tracer-card-grid--scroll mt-3 pb-3">
          <li v-for="item in section.items" :key="item.id" @pointerenter="prefetchPublishedSet(item.id)" @focusin="prefetchPublishedSet(item.id)">
            <SetCard :set="catalogCard(item)" />
          </li>
        </ul>
      </section>
      <h2 v-if="popularSections.length" class="text-xl font-semibold">More sets</h2>
    </div>
    <ul class="tracer-card-grid mt-7">
      <li v-for="item in remainingItems" :key="item.id" @pointerenter="prefetchPublishedSet(item.id)" @focusin="prefetchPublishedSet(item.id)">
        <SetCard :set="catalogCard(item)" />
      </li>
    </ul>
    <div ref="sentinel" class="flex min-h-24 flex-col items-center justify-center gap-3 py-6">
      <LoadingSpinner v-if="busy" />
      <p v-if="error" role="alert" class="text-sm text-red-600 dark:text-red-300">
        {{ t('public.loadFailed') }}
      </p>
      <AppButton v-if="error || (hasMore && !busy)" variant="white" @click="loadMore">{{
        t(error ? 'common.retry' : 'public.loadMore')
      }}</AppButton>
    </div>
  </main>
</template>
<script setup lang="ts">
import Check from '@lucide/vue/dist/esm/icons/check.mjs'
import { useAppLanguage } from '~/composables/language'
import {
  PUBLIC_SET_TAGS,
  listPublishedSets,
  listPopularPublishedSets,
  type PopularPublishedSet,
  prefetchPublishedSet,
  type PublishedSetSummary,
  type PublicSetTag,
} from '~/composables/published-sets'
const { t } = useAppLanguage()
const search = ref(''),
  tags = ref<PublicSetTag[]>([]),
  filtersOpen = ref(false)
const items = ref<PublishedSetSummary[]>([]),
  busy = ref(false),
  error = ref(false),
  hasMore = ref(true)
const popular = ref<PopularPublishedSet[]>([])
const popularSections = computed(() => {
  const groups = new Map<PublicSetTag, PopularPublishedSet[]>()
  for (const item of popular.value) groups.set(item.topic, [...(groups.get(item.topic) ?? []), item])
  return [...groups].map(([tag, items]) => ({ tag, items }))
})
const remainingItems = computed(() => {
  if (search.value.trim() || tags.value.length) return items.value
  const featured = new Set(popular.value.map(item => item.id))
  return items.value.filter(item => !featured.has(item.id))
})
function catalogCard(item: PublishedSetSummary) {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    author: item.publisher_name,
    to: `/public-sets/${item.id}`,
    kind: 'set' as const,
    published: true,
  }
}
const sentinel = ref<HTMLElement | null>(null)
let generation = 0,
  timer: ReturnType<typeof setTimeout> | undefined,
  observer: IntersectionObserver | undefined
function toggle(tag: PublicSetTag) {
  tags.value = tags.value.includes(tag) ? tags.value.filter((t) => t !== tag) : [...tags.value, tag]
}
async function loadMore() {
  if (busy.value || !hasMore.value) return
  const request = generation
  busy.value = true
  error.value = false
  try {
    const page = await listPublishedSets(search.value, tags.value, items.value.at(-1))
    if (request !== generation) return
    items.value.push(...page.items)
    hasMore.value = page.hasMore
  } catch {
    if (request === generation) error.value = true
  } finally {
    if (request === generation) {
      busy.value = false
      await nextTick()
      if (
        !error.value &&
        hasMore.value &&
        sentinel.value &&
        sentinel.value.getBoundingClientRect().top < window.innerHeight + 500
      )
        void loadMore()
    }
  }
}
watch([search, tags], () => {
  generation++
  clearTimeout(timer)
  busy.value = true
  error.value = false
  items.value = []
  hasMore.value = true
  timer = setTimeout(() => {
    busy.value = false
    void loadMore()
  }, 300)
})
onMounted(() => {
  void listPopularPublishedSets().then(rows => { popular.value = rows }).catch(() => {})
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting) && !error.value) void loadMore()
    },
    { rootMargin: '500px' },
  )
  if (sentinel.value) observer.observe(sentinel.value)
  void loadMore()
})
onBeforeUnmount(() => {
  generation++
  clearTimeout(timer)
  observer?.disconnect()
})
function clearFilters() {
  search.value = ''
  tags.value = []
}
</script>

<style scoped>
.topic-filter {
  --app-button-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 15px;
  font-size: 0.875rem;
  background: var(--tracer-button-secondary);
  color: var(--ui-text);
  border: 1px solid transparent;
}
.topic-filter:hover { border-color: var(--ui-text-muted); }
.topic-filter[aria-pressed="true"] {
  background: var(--tracer-nav-purple);
  color: var(--tracer-nav-purple-text);
  border-color: currentColor;
}
</style>

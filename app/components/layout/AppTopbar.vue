<template>
  <header
    class="app-topbar fixed top-0 left-0 z-40 w-full bg-default"
  >
    <div
      class="topbar-controls flex size-full items-stretch gap-3 px-[5vw] py-3"
    >
      <AppButton to="/" color="secondary" :aria-label="t('nav.home')" class="topbar-home w-12 shrink-0">
        <Home :size="20" aria-hidden="true" />
      </AppButton>

      <div
        ref="searchRootEl"
        class="topbar-search relative min-w-0 flex-1"
      >
        <label class="sr-only" for="nav-search">{{ t("nav.search") }}</label>
        <form class="relative h-full" @submit.prevent="onSubmit">
          <UInput
            id="nav-search"
            ref="searchInputEl"
            v-model="draft"
            type="search"
            autocomplete="off"
            :placeholder="t('nav.searchPlaceholder')"
            class="size-full"
            :ui="{ base: 'searchbar' }"
            @focus="openSearch"
            @click="openSearch"
            @keydown.esc.prevent="onSearchEscape"
          />
        </form>

        <AppButton native v-if="searchOpen" type="button" class="mobile-search-close" aria-label="Close search" @click="closeSearch">←</AppButton>
        <div
          v-if="searchOpen"
          class="tracer-menu search-results absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-(--tracer-radius-surface) border border-slate-200 bg-white shadow-lg shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/30"
          role="region"
          :aria-label="t('nav.searchResults')"
        >
          <div
            v-if="searchBusy"
            class="px-3 py-3 text-sm text-slate-600 dark:text-slate-300"
          >
            <LoadingSpinner size="sm" />
          </div>
          <div
            v-else-if="searchError"
            class="px-3 py-3 text-sm text-red-700 dark:text-red-300"
          >
            {{ searchError }}
          </div>
          <ul
            v-else-if="searchResults.length > 0"
            class="max-h-80 overflow-auto"
          >
            <li v-for="item in searchResults" :key="searchItemKey(item)">
              <NuxtLink
                :to="topbarSearchItemTo(item)"
                class="flex items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-500"
                @click="selectSearchResult"
              >
                <span class="min-w-0">
                  <span
                    class="block truncate font-normal text-slate-900 dark:text-slate-50"
                  >
                    {{ searchResultTitle(item) }}
                  </span>
                </span>
                <span
                  class="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  {{ searchResultKindLabel(item) }}
                </span>
              </NuxtLink>
            </li>
          </ul>
          <div
            v-else
            class="px-3 py-3 text-sm text-slate-600 dark:text-slate-300"
          >
            {{ t("nav.noResults") }}
          </div>
        </div>
      </div>

      <AppButton to="/settings" color="secondary" :aria-label="t('nav.settings')" class="topbar-settings shrink-0">
        <UserAvatar own :name="avatarText" class="size-6.5" />
        <span class="hidden md:inline">{{ t("nav.settings") }}</span>
      </AppButton>

    </div>
  </header>
</template>

<script setup lang="ts">
import { refreshAvatar } from '~/composables/avatars'
import { computed, onMounted, ref } from "vue"
import { isWebPreviewRuntime } from "~/composables/platform/web"
import {
  createSetsRepo,
  createStudyGuidesRepo,
  useTracerDb,
  type FlashcardSetListItem,
  type Uuid,
} from "~/composables/db"
import { loadAppProfileOnce } from "~/composables/app-profile-cache"
import {
  createWebPreviewSearchItems,
  filterTopbarSearchItems,
  topbarSearchItemTo,
  type TopbarSearchItem,
} from "~/composables/search/topbar-search"
import { useAppLanguage } from "~/composables/language"
import Home from "@lucide/vue/dist/esm/icons/house.mjs"
import Download from "@lucide/vue/dist/esm/icons/download.mjs"
import RotateCw from "@lucide/vue/dist/esm/icons/rotate-cw.mjs"

const { language, t } = useAppLanguage()

const router = useRouter()
const route = useRoute()
let searchReturnPath = "/library"
const draft = ref("")
const searchRootEl = ref<HTMLElement | null>(null)
const searchInputEl = ref<{ inputRef: HTMLInputElement } | null>(null)
const searchOpen = ref(false)
const searchBusy = ref(false)
const searchError = ref<string | null>(null)
const searchItems = ref<TopbarSearchItem[]>([])
const avatarText = ref("")
let searchLoaded = false

const searchResults = computed(() =>
  filterTopbarSearchItems(searchItems.value, draft.value),
)

watch(draft, () => {
  openSearch()
})

watch(language, () => {
  invalidateSearchItems()
})

function searchItemKey(item: TopbarSearchItem) {
  return `${item.kind}:${item.id}`
}

function searchResultKindLabel(item: TopbarSearchItem) {
  return item.kind === "set" ? t("home.setKind") : t("home.studyGuide")
}

function searchResultTitle(item: TopbarSearchItem) {
  if (item.kind === "set") return item.title
  if (item.title.startsWith(`${t("home.studyGuide")} `)) return item.title
  const separator = " · "
  const setTitle = item.title.includes(separator)
    ? item.title.slice(item.title.indexOf(separator) + separator.length)
    : item.title
  return `${t("home.studyGuide")}${separator}${setTitle}`
}


function toSetSearchItem(s: FlashcardSetListItem): TopbarSearchItem {
  return {
    kind: "set",
    kindLabel: "Set",
    id: s.id,
    title: s.title,
    description: s.description,
    subtitle: s.description,
  }
}

async function loadSearchItems() {
  if (searchLoaded || searchBusy.value) return
  searchBusy.value = true
  searchError.value = null
  try {
    if (isWebPreviewRuntime()) {
      searchItems.value = createWebPreviewSearchItems(t)
      searchLoaded = true
      return
    }

    const db = await useTracerDb()
    const setsRepo = createSetsRepo(db)
    const guidesRepo = createStudyGuidesRepo(db)
    const [sets, guides] = await Promise.all([
      setsRepo.list(),
      guidesRepo.listSummaries(),
    ])
    const next: TopbarSearchItem[] = []

    const setTitleById = new Map<Uuid, string>()
    for (const set of sets) setTitleById.set(set.id, set.title)

    const guideBySetId = new Map(guides.map((guide) => [guide.setId, guide]))
    for (const set of sets) {
      next.push(toSetSearchItem(set))
      const guide = guideBySetId.get(set.id)
      if (guide) {
        next.push({
          kind: "study-guide",
          kindLabel: "Study guide",
          id: guide.id,
          setId: guide.setId,
          title: `Study guide · ${setTitleById.get(guide.setId) ?? "Untitled set"}`,
          description: null,
          subtitle: null,
        })
      }
    }

    searchItems.value = next
    searchLoaded = true
  } catch {
    searchError.value = "Failed to load search results."
  } finally {
    searchBusy.value = false
  }
}

function openSearch() {
  if (import.meta.client && window.matchMedia('(max-width: 767px)').matches && route.path !== '/search') { searchReturnPath = route.fullPath; void router.push('/search') }
  searchOpen.value = true
  loadSearchItems()
}

function closeSearch() {
  searchOpen.value = false
  if (route.path === '/search') void router.push(searchReturnPath)
}

function invalidateSearchItems() {
  searchLoaded = false
  searchItems.value = []
}

function selectSearchResult() {
  searchOpen.value = false
}

function onSubmit() {
  const firstResult = searchResults.value[0]
  if (!searchBusy.value && !searchError.value && firstResult) {
    searchOpen.value = false
    searchInputEl.value?.inputRef?.blur()
    void router.push(topbarSearchItemTo(firstResult))
    return
  }
  openSearch()
}

function onSearchEscape() {
  closeSearch()
  searchInputEl.value?.inputRef?.blur()
}

function focusSearch() {
  searchInputEl.value?.inputRef?.focus()
  searchInputEl.value?.inputRef?.select()
  openSearch()
}

function onDocumentPointerDown(event: PointerEvent) {
  const root = searchRootEl.value
  if (!root || route.path === '/search') return
  const target = event.target
  if (target instanceof Node && root.contains(target)) return
  closeSearch()
}


async function loadAvatarText() {
  if (isWebPreviewRuntime()) {
    avatarText.value = "W"
    return
  }

  try {
    const profile = await loadAppProfileOnce()
    avatarText.value = profile?.name?.trim() || "U"
  } catch {
    avatarText.value = "U"
  }
}

watch(() => route.path, (path) => {
  if (path === '/search') { searchOpen.value = true; void loadSearchItems(); void nextTick(() => searchInputEl.value?.inputRef?.focus()) }
  else searchOpen.value = false
})
onMounted(() => {
  if (route.path === '/search') { searchOpen.value = true; void loadSearchItems(); void nextTick(() => searchInputEl.value?.inputRef?.focus()) }
  document.addEventListener("pointerdown", onDocumentPointerDown)
  window.addEventListener("tracer:search-items-changed", invalidateSearchItems)
  window.addEventListener("tracer:focus-search", focusSearch)
  void loadAvatarText()
  void refreshAvatar().catch(() => {})
})

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown)
  window.removeEventListener(
    "tracer:search-items-changed",
    invalidateSearchItems,
  )
  window.removeEventListener("tracer:focus-search", focusSearch)
})
</script>

<style scoped>
.app-topbar { height: var(--tracer-topbar-height); }
.app-topbar .topbar-settings { gap: 12px; }
.topbar-search :deep(input.searchbar) {
  height: 100%;
  padding-inline: 18px;
  border-radius: var(--ui-radius);
  background: var(--ui-bg-elevated);
  color: var(--ui-text);
  box-shadow: none;
  font-size: 15px;
  font-weight: 400;
}
.topbar-search :deep(.searchbar::placeholder) { color: var(--ui-text-muted); }
.topbar-search :deep(.searchbar:focus-visible) { box-shadow: 0 0 0 2px var(--ui-primary); }
</style>

<style scoped>
.mobile-search-close { display:none; }
@media (max-width: 767px) {
 .topbar-search :deep(input.searchbar) { text-overflow: ellipsis; }
 .app-topbar:has(.search-results) { position:fixed; inset:0; height:100dvh; background:var(--ui-bg); }
 .app-topbar:has(.search-results) > div { align-items:flex-start; padding-top:16px; }
 .app-topbar:has(.search-results) > div > a { display:none; }
 .app-topbar:has(.search-results) .topbar-search { padding-left:44px; height:42px; }
 .mobile-search-close { display:block; position:absolute; left:0; top:2px; width:36px; height:36px; font-size:24px; }
 .search-results { position:fixed; top:64px; bottom:0; left:0; right:0; margin:0; border:0; border-radius:0; box-shadow:none; }
 .search-results ul { max-height:calc(100dvh - 64px); }
}
</style>

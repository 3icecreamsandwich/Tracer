<template>
  <aside
    :aria-label="t('nav.studyNavigation')"
    class="relative w-17.5 flex-[0_0_60px] self-stretch"
  >
    <nav
      class="sidebar left-5 z-10 px-[13.5px] py-4"
      :class="[
        mobile ? 'static w-full' : expanded ? 'fixed w-62.5' : 'fixed w-17.5',
        { 'sidebar-expanded': expanded, 'sidebar-mobile': mobile },
      ]"
      aria-label="Library navigation"
      @pointerenter="hovered = true"
      @pointerleave="pointerLeave"
      @focusin="focused = true"
      @focusout="focusOut"
    >
      <div v-for="item in visibleLinks" :key="item.to" class="not-first:mt-3">
        <NuxtLink
          :to="item.to"
          :external="item.to.startsWith('https://')"
          :aria-current="isActive(item.to) ? 'page' : undefined"
          @click="emit('navigate')"
          class="sidebar-item flex w-full items-center gap-3 p-0 border-0 bg-transparent text-default text-left cursor-pointer"
          :aria-label="t(item.label)"
        >
          <span
            class="flex flex-[0_0_42px] w-10.75 h-10.75 items-center justify-center rounded-md"
            :class="tileColors[item.tone]"
          >
            <component :is="item.icon" :size="26" aria-hidden="true" />
          </span>

          <span
            class="sidebar-label text-sm leading-5 font-normal text-muted"
            aria-hidden="true"
          >
            {{ t(item.label) }}
          </span>
        </NuxtLink>

        <div
          v-if="(item.to === '/library' || item.to === '/classes') && !mobile"
          class="sidebar-children min-h-0"
          :inert="!expanded"
          :aria-hidden="!expanded"
        >
          <div class="flex min-h-0 flex-col overflow-hidden pl-13.75">
            <NuxtLink
              v-for="child in item.to === '/classes'
                ? recentClasses
                : recentSets"
              :key="child.to"
              :to="child.to"
              class="block truncate rounded-md px-1.5 py-1.5 text-[13px] leading-5 font-normal text-muted hover:text-default focus-visible:outline-2 focus-visible:outline-primary"
            >
              {{ child.title }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import BookCopy from "@lucide/vue/dist/esm/icons/book-copy.mjs"
import GraduationCap from "@lucide/vue/dist/esm/icons/graduation-cap.mjs"
import Pencil from "@lucide/vue/dist/esm/icons/pencil.mjs"
import Layers from "@lucide/vue/dist/esm/icons/layers.mjs"
import PencilSparkles from "@lucide/vue/dist/esm/icons/pencil-sparkles.mjs"
import Send from "@lucide/vue/dist/esm/icons/send.mjs"
import LayoutDashboard from "@lucide/vue/dist/esm/icons/layout-dashboard.mjs"
import Lightbulb from "@lucide/vue/dist/esm/icons/lightbulb.mjs"
import Globe from "@lucide/vue/dist/esm/icons/globe.mjs"
import Clapperboard from "@lucide/vue/dist/esm/icons/clapperboard.mjs"
import { useAppLanguage } from "~/composables/language"
import { createSetsRepo, useTracerDb } from "~/composables/db"
import { listClassrooms, getAccountRole } from "~/composables/classrooms"
import { useLockSession } from "~/composables/lock-session"
const { t } = useAppLanguage()
const route = useRoute()
const isActive = (path: string) =>
  route.path === path ||
  (path === "/library" && route.path.startsWith("/folder/"))
const { unlockedThisSession } = useLockSession()
const role = ref("")
const recentSets = ref<Array<{ title: string; to: string }>>([])
const recentClasses = ref<Array<{ title: string; to: string }>>([])
const visibleLinks = computed(() =>
  links.filter(
    (item) =>
      item.to !== "/teacher" ||
      role.value === "teacher" ||
      role.value === "super",
  ),
)
let loadGeneration = 0
async function loadNavigation() {
  const generation = ++loadGeneration
  if (!unlockedThisSession.value) {
    recentSets.value = []
    recentClasses.value = []
    role.value = ""
    return
  }
  await Promise.allSettled([
    !props.mobile &&
      useTracerDb()
        .then((db) => createSetsRepo(db).list())
        .then((sets) => {
          if (generation === loadGeneration)
            recentSets.value = sets
              .slice(0, 3)
              .map((set) => ({ title: set.title, to: `/set/${set.id}` }))
        }),
    getAccountRole().then((value) => {
      if (generation === loadGeneration) role.value = value ?? ""
    }),
    !props.mobile &&
      listClassrooms().then((classes) => {
        if (generation === loadGeneration)
          recentClasses.value = classes
            .slice(0, 3)
            .map((c) => ({
              title: c.name,
              to: c.canTeach
                ? `/teacher?class=${c.id}`
                : `/student/classes/${c.id}`,
            }))
      }),
  ])
}
onMounted(loadNavigation)
watch(unlockedThisSession, loadNavigation)

const props = defineProps<{ mobile?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const links = [
  { label: "nav.library", to: "/library", icon: BookCopy, tone: "yellow" },
  { label: "nav.classes", to: "/classes", icon: GraduationCap, tone: "yellow" },
  { label: "home.basic", to: "/create/basic", icon: Pencil, tone: "orange" },
  {
    label: "home.synthesize",
    to: "/create/synthesize",
    icon: Layers,
    tone: "orange",
  },
  {
    label: "home.generate",
    to: "/create/generate",
    icon: PencilSparkles,
    tone: "orange",
  },
  { label: "Scrollist", to: "/scrollist", icon: Clapperboard, tone: "red" },
  {
    label: "nav.requestSet",
    to: "https://docs.google.com/forms/d/1CH-rdYNHYnsAdiDxbdfZIoAkVE6pYZ0tzP8t0fcyn00/",
    icon: Send,
    tone: "green",
  },
  {
    label: "nav.dashboard",
    to: "/teacher",
    icon: LayoutDashboard,
    tone: "purple",
  },
  { label: "nav.insights", to: "/insights", icon: Lightbulb, tone: "purple" },
  { label: "nav.publicSets", to: "/public-sets", icon: Globe, tone: "purple" },
] as const

const tileColors: Record<string, string> = {
  yellow: "bg-tracer-nav-yellow text-tracer-nav-yellow-text",
  orange: "bg-tracer-nav-orange text-tracer-nav-orange-text",
  red: "bg-(--tracer-mode-red) text-(--tracer-mode-red-text)",
  green: "bg-tracer-nav-green text-tracer-nav-green-text",
  purple: "bg-tracer-nav-purple text-tracer-nav-purple-text",
}

const hovered = ref(false),
  focused = ref(false)

const expanded = computed(
  () => !!props.mobile || hovered.value || focused.value,
)

function focusOut(event: FocusEvent) {
  const nav = event.currentTarget as HTMLElement
  focused.value =
    event.relatedTarget instanceof Node && nav.contains(event.relatedTarget)
}

function pointerLeave(event: PointerEvent) {
  hovered.value = false

  const nav = event.currentTarget as HTMLElement
  const active = document.activeElement

  if (
    active instanceof HTMLElement &&
    nav.contains(active) &&
    !active.matches(":focus-visible")
  )
    active.blur()
}
</script>

<style scoped>
.sidebar {
  top: calc(50% + 2.5vh + 6px);
  max-height: calc(100dvh - 100px);
  scrollbar-width: none;
  overflow: hidden auto;
  border-radius: 12px;
  background: var(--ui-bg-muted);
  transform: translateY(-50%);
  transition: width 240ms ease;
}

.sidebar-item:focus-visible {
  outline-offset: -2px;
}

.sidebar-item:hover .sidebar-label,
.sidebar-item[aria-current="page"] .sidebar-label {
  color: var(--ui-text);
}

.sidebar-label {
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-8px);
  transition:
    opacity 160ms ease,
    transform 200ms ease;
}

.sidebar-children {
  display: grid;
  grid-template-rows: 0fr;
  overflow: hidden;
  opacity: 0;
  transition:
    grid-template-rows 240ms ease,
    opacity 160ms ease;
}

.sidebar.sidebar-mobile {
  max-height: min(65vh, 600px);
  transform: none;
}

.sidebar-expanded .sidebar-label {
  opacity: 1;
  transform: translateX(0);
}

.sidebar-expanded .sidebar-children {
  grid-template-rows: 1fr;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .sidebar,
  .sidebar-label,
  .sidebar-children {
    transition: none;
  }
}
</style>

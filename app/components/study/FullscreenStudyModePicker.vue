<template>
  <HorizontalSwitcher
    navigation
    class="desktop-modes"
    :label="t('set.studyModes')"
    :options="modes"
    :selected="mode"
    @select="selectMode"
  >
    <template #leading="{ value }">
      <AppIcon v-if="value === 'flashcards'" name="cards" />
    </template>
  </HorizontalSwitcher>
  <div ref="root" class="fullscreen-modes">
    <AppButton
      ui
      variant="ghost"
      type="button"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="open = !open"
    >
      <AppIcon v-if="mode === 'flashcards'" name="cards" />
      {{ currentLabel }} <AppIcon name="chevron-down" :size="18" />
    </AppButton>
    <HorizontalSwitcher
      v-if="open"
      :id="menuId"
      navigation
      class="mode-menu flex-col"
      :label="t('set.studyModes')"
      :options="modes"
      :selected="mode"
      @select="selectMode"
    >
      <template #leading="{ value }">
        <AppIcon v-if="value === 'flashcards'" name="cards" />
      </template>
    </HorizontalSwitcher>
  </div>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/composables/language"

export type FullscreenStudyMode =
  "flashcards" | "learn" | "match" | "test" | "chat"

const props = defineProps<{ mode: FullscreenStudyMode }>()
const emit = defineEmits<{ select: [path: string] }>()
const route = useRoute()
const router = useRouter()
const { t } = useAppLanguage()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const menuId = useId()

const modes = computed(() => [
  { value: "flashcards" as const, label: t("set.flashcards") },
  { value: "learn" as const, label: t("set.learn") },
  { value: "match" as const, label: t("set.match") },
  { value: "chat" as const, label: t("set.chat") },
  { value: "test" as const, label: t("classroom.testMode") },
])
const currentLabel = computed(
  () => modes.value.find((item) => item.value === props.mode)?.label ?? "",
)

function modePath(mode: FullscreenStudyMode) {
  const id = encodeURIComponent(String(route.params.id ?? ""))
  return { path: `/set/${id}-${mode}`, query: { ...route.query } }
}

function selectMode(mode: FullscreenStudyMode) {
  open.value = false
  if (mode === props.mode) return
  emit("select", router.resolve(modePath(mode)).fullPath)
}

function onPointerDown(event: PointerEvent) {
  if (event.target instanceof Node && root.value?.contains(event.target)) return
  open.value = false
}

onMounted(() => document.addEventListener("pointerdown", onPointerDown))
onBeforeUnmount(() =>
  document.removeEventListener("pointerdown", onPointerDown),
)
</script>

<style scoped>
.desktop-modes {
  display: none;
}
.fullscreen-modes {
  position: relative;
  padding: 4px;
  border-radius: var(--tracer-radius-surface);
  background: var(--ui-bg-muted);
}
.mode-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  z-index: 50;
  min-width: 150px;
  padding: 4px;
  transform: translateX(-50%);
  border-radius: var(--tracer-radius-surface);
  background: var(--ui-bg-muted);
  box-shadow: 0 4px 20px #0003;
}
.mode-menu :deep(.horizontal-switcher-option) {
  display: flex;
  width: 100%;
  justify-content: flex-start;
  white-space: nowrap;
}
@media (min-width: 900px) {
  .fullscreen-modes {
    display: none;
  }
  .desktop-modes {
    display: flex;
    max-width: min(55vw, 32rem);
  }
}
</style>

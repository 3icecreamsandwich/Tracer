<template>
  <li
    :data-folder-reorder-id="folder.id"
    data-root-entry-kind="folder"
    :data-root-entry-id="folder.id"
    :style="{ order: order }"
    class="relative"
    :class="{ 'opacity-50': dragging }"
  >
    <div
      v-if="dropIndicator === 'before'"
      class="drop-indicator"
    />
    <div
      data-root-entry-hit="true"
      :data-folder-drop-id="folder.id"
      class="folder-card"
      :class="{
        'folder-card--target': dropTarget,
        'folder-card--selected': selected,
      }"
      @pointerdown="emit('folder-pointerdown', $event)"
      @click="emit('folder-click', $event)"
    >
      <UInput
        v-if="editing"
        :ref="(el) => emit('input-ref', el)"
        v-model="folderNameDraft"
        :aria-label="t('home.folderName')"
        class="w-full"
        @click.stop
        @keydown.enter.stop.prevent="emit('commit-rename')"
        @keydown.esc.stop.prevent="emit('cancel-rename')"
        @blur="emit('commit-rename')"
      />
      <AppButton
        native
        v-else
        type="button"
        data-folder-toggle
        class="tracer-folder-toggle folder-card__open"
        :aria-label="`Open folder ${folder.name}`"
        @mousedown.prevent
      >
        <h3>{{ folder.name }}</h3>
        <span class="folder-card__preview"
          ><span
            v-for="item in previewItems"
            :key="item.id"
            class="block truncate"
            >{{ item.title }}</span
          ></span
        >
      </AppButton>
      <div class="folder-card__tools" @click.stop>
        <AppButton
          color="secondary"
          size="xs"
          aria-label="Edit folder name"
          @click.stop="emit('begin-rename')"
          ><AppIcon name="edit" :size="16" /></AppButton>
        <AppButton
          color="secondary"
          size="xs"
          aria-label="Delete folder"
          @click.stop="emit('delete-folder')"
          ><AppIcon name="trash" :size="16" /></AppButton>
      </div>
    </div>
    <div
      v-if="dropIndicator === 'after'"
      class="drop-indicator"
    />
  </li>
</template>

<script setup lang="ts">
import type { SetFolder } from "~/composables/db/types"
import type { HomeDashboardItem } from "~/composables/home-dashboard-cache"
import { useAppLanguage } from "~/composables/language"

defineProps<{
  folder: SetFolder
  previewItems: HomeDashboardItem[]
  order: number
  dropIndicator: "before" | "after" | null
  dragging: boolean
  dropTarget: boolean
  selected: boolean
  editing: boolean
}>()
const folderNameDraft = defineModel<string>("folderNameDraft", { required: true })
const emit = defineEmits<{
  "folder-pointerdown": [event: PointerEvent]
  "folder-click": [event: MouseEvent]
  "input-ref": [element: unknown]
  "commit-rename": []
  "cancel-rename": []
  "begin-rename": []
  "delete-folder": []
}>()
const { t } = useAppLanguage()
</script>

<style scoped>
.folder-card {
  position: relative;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  height: var(--tracer-card-height);
  padding: var(--tracer-card-padding);
  border-radius: var(--tracer-radius-surface);
  background: var(--ui-bg-muted);
}
.folder-card:hover {
  background: var(--ui-bg-elevated);
}
.folder-card--target {
  box-shadow: inset 0 0 0 2px #fa3f5f;
}
.folder-card--selected {
  box-shadow: inset 0 0 0 2px var(--ui-primary);
}
.folder-card__open {
  cursor: inherit;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  width: 100%;
  min-height: 112px;
  text-align: left;
  padding-right: 26px;
}
.folder-card__open h3 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 1.125rem;
  font-weight: var(--font-weight-semibold);
  color: var(--ui-text-highlighted);
}
.folder-card__preview {
  font-weight: 400;
  display: block;
  margin-top: 10px;
  line-height: 1.6;
  font-size: 0.9375rem;
  color: var(--ui-text-muted);
}
.folder-card__tools {
  position: absolute;
  bottom: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
}
.drop-indicator {
  height: 3px;
  background: var(--ui-primary);
  border-radius: 2px;
}
@media (pointer: coarse) {
  .folder-card__tools {
    opacity: 1;
  }
}
</style>

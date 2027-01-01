<template>
  <ChatGlyph v-if="name === 'chat'" :size="size" />
  <!-- Lucide 1.87.0 Certificate (ISC). The pinned package predates this icon. -->
  <svg
    v-else-if="name === 'certificate'"
    xmlns="http://www.w3.org/2000/svg"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="shrink-0"
  >
    <path d="M12 10H6" />
    <path d="m20.69 15.479 1.29 4.88a.5.5 0 0 1-.698.591l-1.843-.849a1 1 0 0 0-.879.001l-1.846.85a.5.5 0 0 1-.692-.593l1.29-4.88" />
    <path d="M22 6.675V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8" />
    <path d="M6 14h4" />
    <circle cx="19" cy="13" r="3" />
  </svg>
  <component v-else :is="icons[name]" :size="size" :stroke-width="strokeWidth" aria-hidden="true" class="shrink-0" />
</template>
<script setup lang="ts">
// Import only the icons we render; the barrel includes the entire library in Vite dev.
import X from '@lucide/vue/dist/esm/icons/x.mjs'
import Copy from '@lucide/vue/dist/esm/icons/copy.mjs'
import Download from '@lucide/vue/dist/esm/icons/download.mjs'
import FileInput from '@lucide/vue/dist/esm/icons/file-input.mjs'
import ScanText from '@lucide/vue/dist/esm/icons/scan-text.mjs'
import LibraryBig from '@lucide/vue/dist/esm/icons/library-big.mjs'
import ListFilter from '@lucide/vue/dist/esm/icons/list-filter.mjs'
import LayoutGrid from '@lucide/vue/dist/esm/icons/layout-grid.mjs'
import Pencil from '@lucide/vue/dist/esm/icons/pencil.mjs'
import Share2 from '@lucide/vue/dist/esm/icons/share-2.mjs'
import FolderPlus from '@lucide/vue/dist/esm/icons/folder-plus.mjs'
import Settings from '@lucide/vue/dist/esm/icons/settings.mjs'
import Crown from '@lucide/vue/dist/esm/icons/crown.mjs'
import Lightbulb from '@lucide/vue/dist/esm/icons/lightbulb.mjs'
import PanelsTopLeft from '@lucide/vue/dist/esm/icons/panels-top-left.mjs'
import GraduationCap from '@lucide/vue/dist/esm/icons/graduation-cap.mjs'
import MessageCircle from '@lucide/vue/dist/esm/icons/message-circle.mjs'
import BookOpen from '@lucide/vue/dist/esm/icons/book-open.mjs'
import PlayingCardsFan from '@lucide/vue/dist/esm/icons/playing-cards-fan.mjs'
import ListChecks from '@lucide/vue/dist/esm/icons/list-checks.mjs'
import ChevronRight from '@lucide/vue/dist/esm/icons/chevron-right.mjs'
import GripVertical from '@lucide/vue/dist/esm/icons/grip-vertical.mjs'
import Clock from '@lucide/vue/dist/esm/icons/clock.mjs'
import Trash2 from '@lucide/vue/dist/esm/icons/trash-2.mjs'
import Expand from '@lucide/vue/dist/esm/icons/maximize.mjs'
import Puzzle from '@lucide/vue/dist/esm/icons/puzzle.mjs'
import ClipboardCheck from '@lucide/vue/dist/esm/icons/clipboard-check.mjs'
import ChevronDown from '@lucide/vue/dist/esm/icons/chevron-down.mjs'
import ImagePlus from '@lucide/vue/dist/esm/icons/image-plus.mjs'
import ArrowLeft from '@lucide/vue/dist/esm/icons/arrow-left.mjs'
import ArrowRight from '@lucide/vue/dist/esm/icons/arrow-right.mjs'
import ArrowUp from '@lucide/vue/dist/esm/icons/arrow-up.mjs'
import Check from '@lucide/vue/dist/esm/icons/check.mjs'
import Plus from '@lucide/vue/dist/esm/icons/plus.mjs'
import Flag from '@lucide/vue/dist/esm/icons/flag.mjs'
withDefaults(defineProps<{
  name: 'clock' | 'flag' | 'close' | 'copy' | 'download' | 'select' | 'publish' | 'filter' | 'dashboard' | 'insights' | 'edit' | 'share' | 'add-folder' | 'settings' | 'crown' | 'cards' | 'classes' | 'chat' | 'guide' | 'practice' | 'chevron' | 'grip' | 'trash' | 'fullscreen' | 'match' | 'test' | 'chevron-down' | 'image-plus' | 'file-input' | 'arrow-left' | 'arrow-right' | 'arrow-up' | 'check' | 'plus' | 'certificate'
  size?: number
  strokeWidth?: number
}>(), {
  size: 20,
  strokeWidth: 2,
})
const icons = {
  flag: Flag,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  check: Check,
  plus: Plus,
  'chevron-down': ChevronDown,
  'image-plus': ImagePlus,
  'file-input': FileInput,
  fullscreen: Expand,
  match: Puzzle,
  test: ClipboardCheck,
  chevron: ChevronRight,
  grip: GripVertical,
  clock: Clock,
  trash: Trash2,
  cards: PlayingCardsFan,
  classes: GraduationCap,
  chat: MessageCircle,
  guide: BookOpen,
  practice: ListChecks,
  close: X,
  copy: Copy,
  download: Download,
  select: ScanText,
  publish: LibraryBig,
  filter: ListFilter,
  dashboard: LayoutGrid,
  insights: Lightbulb,
  edit: Pencil,
  share: Share2,
  'add-folder': FolderPlus,
  settings: Settings,
  crown: Crown,
}
</script>

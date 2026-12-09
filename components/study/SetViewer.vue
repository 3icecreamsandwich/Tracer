<template>
  <main :class="{ 'tracer-fullscreen-study bg-default': fullscreen }">
    <AiErrorModal
      :open="aiErrorOpen"
      :error="aiError"
      :from="route.fullPath"
      :show-retry="true"
      @close="closeAiError"
      @retry="retryAiRequest"
    />
    <header v-if="fullscreen && fullscreenMode" class="study-fullscreen-header" data-tauri-drag-region>
      <BackButton
        class="justify-self-start"
        native-window-controls-safe
        compact-on-mobile
        prevent-navigation
        @activate="backFromFullscreen"
      />
      <FullscreenStudyModePicker :mode="fullscreenMode" @select="router.push" />
      <div ref="headerActions" class="study-fullscreen-actions" />
    </header>
    <div :class="fullscreen ? 'study-fullscreen-body' : 'set-layout relative'">
      <div
        class="flex min-w-0 flex-col gap-5"
        :class="fullscreen ? 'w-full' : 'mx-auto max-w-6xl lg:mr-auto lg:ml-0'"
      >
        <header
          v-if="!fullscreen"
          class="flex items-center justify-between gap-4 max-[600px]:flex-wrap max-[600px]:items-start"
        >
          <div class="min-w-0 flex-1">
            <h1
              class="m-0 text-[28px] leading-8.5 font-bold tracking-[-0.03em]"
            >
              {{ set?.title ?? t("home.setKind") }}
            </h1>
            <p
              v-if="set?.description"
              class="mt-1.25 line-clamp-3 max-w-full wrap-break-word text-[15px] leading-5 font-normal text-muted"
            >
              {{ translateAppGeneratedText(set.description) }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-2.5">
            <AppButton
              v-if="set && (!isPublicSet || canEditPublishedSet)"
              color="secondary"
              class="h-11"
              :to="`/set/${set.id}/edit${isPublicSet ? '?published=1' : ''}`"
            >
              <Pencil :size="20" aria-hidden="true" /> {{ t("common.edit") }}
            </AppButton>
            <AppButton
              v-if="set && isPublicSet && publicSetReportable"
              color="secondary"
              class="h-11"
              :to="`/report?set=${encodeURIComponent(set.id)}`"
            >
              <Flag :size="20" aria-hidden="true" /> Report
            </AppButton>
            <AppButton
              color="primary"
              class="h-11"
              :disabled="busy || !set"
              @click="openExport"
            >
              <Share2 :size="20" aria-hidden="true" /> {{ t("public.share") }}
            </AppButton>
          </div>
        </header>

        <div
          v-if="!fullscreen && linkedFolder"
          class="mt-4 rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span aria-hidden="true">📁</span>
                <p
                  class="truncate font-medium text-slate-900 dark:text-slate-50"
                >
                  {{ linkedFolderName }}
                </p>
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="linkedFolderStatusClass"
                >
                  <LoadingSpinner
                    v-if="
                      linkedFolder.status === 'pending' ||
                      linkedFolder.status === 'syncing'
                    "
                    size="sm"
                    :label="linkedFolderStatusLabel"
                  />
                  <template v-else>{{ linkedFolderStatusLabel }}</template>
                </span>
              </div>
              <p
                class="mt-1 truncate text-xs text-slate-500 dark:text-slate-400"
                :title="linkedFolder.path"
              >
                {{ linkedFolder.path }}
              </p>
              <p
                v-if="linkedFolder.lastError"
                class="mt-1 text-xs text-red-700 dark:text-red-300"
              >
                {{ linkedFolder.lastError }}
              </p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2">
              <AppButton color="secondary"
                ui
                type="button"
                :disabled="
                  linkedFolderBusy || linkedFolder.status === 'syncing'
                "
                @click="syncLinkedFolderNow"
              >
                {{ t("linkedFolder.syncNow") }}
              </AppButton>
              <AppButton
                ui
                type="button"
                :disabled="
                  linkedFolderBusy || linkedFolder.status === 'syncing'
                "
                @click="unlinkCurrentFolder"
              >
                {{ t("linkedFolder.unlink") }}
              </AppButton>
            </div>
          </div>
        </div>

        <div :class="{ 'flex min-h-0 flex-1 flex-col': fullscreen }">
          <div
            v-if="loadError"
            role="alert"
            class="space-y-3 text-sm text-red-700 dark:text-red-300"
          >
            <p>{{ loadError }}</p>
            <AppButton
              v-if="isPublicSet"
              variant="white"
              @click="openSetPage"
              >{{ t("common.retry") }}</AppButton
            >
          </div>

          <LoadingSpinner v-else-if="busy" screen />

          <div
            v-else-if="!set"
            class="text-sm text-slate-700 dark:text-slate-200"
          >
            Set not found.
          </div>

          <div v-else class="flex min-w-0 flex-col gap-5" :class="{ 'flex-1': fullscreen }">
            <StudyFlashcards
              v-if="mode === 'flashcards'"
              :view="flashcardsView"
              :fullscreen="fullscreen"
              :header-target="headerActions"
            />

            <StudyPractice
              v-else-if="mode === 'learn'"
              :view="learnView"
              :fullscreen="fullscreen"
              :header-target="headerActions"
            />

            <StudyChat
              v-else-if="mode === 'chat'"
              :view="chatView"
              :fullscreen="fullscreen"
              :header-target="headerActions"
            />

            <StudyMatch
              v-else-if="mode === 'match'"
              :view="matchView"
              :fullscreen="fullscreen"
              :header-target="headerActions"
            />

            <nav
              v-if="!fullscreen"
              class="study-modes fixed top-1/2 right-5 z-10 h-fit w-50 p-2 max-[1000px]:static max-[1000px]:w-full"
              :aria-label="t('set.studyModes')"
            >
              <NuxtLink
                v-for="item in studyModes"
                :key="item.key"
                :to="item.to"
                :replace="item.replace"
                class="mode h-12.5 items-center px-2 py-1.5 text-left text-[15px] font-normal"
                :class="[`study-tone-${item.tone}`, { active: item.active }]"
                :aria-current="item.active ? 'page' : undefined"
              >
                <span
                  class="mode-icon size-8.5 items-center justify-center"
                >
                  <component :is="item.icon" :size="19" aria-hidden="true" />
                </span>
                {{ item.title }}
              </NuxtLink>
            </nav>
            <HorizontalSwitcher
              v-if="!fullscreen"
              navigation
              class="study-mode-switcher"
              :label="t('set.studyModes')"
              :options="studyModes.map(item => ({ value: item.key, label: item.title, to: item.to, replace: item.replace }))"
              :selected="mode"
            />

            <section
              v-if="!fullscreen"
              aria-labelledby="terms-heading"
              class="flex flex-col gap-3"
            >
              <div class="flex min-h-12 items-center justify-between">
                <h2
                  id="terms-heading"
                  class="m-0 text-[21px] leading-7 font-semibold tracking-[-0.03em]"
                >
                  {{ t("set.terms") }}
                  <span
                    class="inline-flex h-6 min-w-7.25 items-center justify-center rounded-lg bg-muted text-sm text-muted"
                    >{{ set.terms.length }}</span
                  >
                </h2>
                <div ref="termsFilterMenuRoot" class="relative">
                  <AppButton
                    native
                    ref="termsFilterButtonEl"
                    type="button"
                    class="flex size-10 items-center justify-center bg-elevated text-default disabled:opacity-50"
                    :aria-label="t('set.filterTerms')"
                    :title="t('set.filterTerms')"
                    :aria-expanded="termsFilterMenuOpen"
                    :disabled="set.terms.length === 0"
                    aria-haspopup="menu"
                    @click="termsFilterMenuOpen = !termsFilterMenuOpen"
                  >
                    <AppIcon name="filter" :size="20" :stroke-width="1.8" />
                  </AppButton>

                  <div
                    v-if="termsFilterMenuOpen"
                    class="absolute inset-e-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-(--tracer-radius-surface) border border-slate-200 bg-white py-1 shadow-lg shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/30"
                    role="menu"
                    :aria-label="t('set.filterTerms')"
                  >
                    <AppButton
                      native
                      v-for="option in termsFilterOptions"
                      :key="option.value"
                      type="button"
                      role="menuitemradio"
                      :aria-checked="termsFilter === option.value"
                      class="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400 dark:text-slate-50 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-500"
                      @click="selectTermsFilter(option.value)"
                    >
                      <span>{{ t(option.labelKey) }}</span>
                      <Check
                        v-if="termsFilter === option.value"
                        :size="16"
                        aria-hidden="true"
                      />
                    </AppButton>
                  </div>
                </div>
              </div>

              <div v-if="set.terms.length" class="mastery-filters" role="group" aria-label="Filter terms by mastery">
                <AppButton
                  v-for="group in masteryGroups"
                  :key="group.value"
                  native
                  :class="`mastery-filter--${group.tone}`"
                  :style="{ flexGrow: termStudyGroupCounts[group.value] }"
                  :aria-pressed="termsFilter === group.value"
                  @click="selectTermsFilter(termsFilter === group.value ? 'all' : group.value)"
                >
                  {{ t(group.label) }} {{ termStudyGroupCounts[group.value] }}
                </AppButton>
              </div>

              <p v-if="!filteredTerms.length" class="text-sm text-muted">
                {{ t("set.noCards") }}
              </p>
              <p
                v-if="termEditError"
                role="alert"
                class="text-sm text-red-600 dark:text-red-300"
              >
                {{ termEditError }}
              </p>
              <ul
                v-if="filteredTerms.length"
                class="terms-list mt-4 overflow-hidden bg-muted"
              >
                <li
                  v-for="term in filteredTerms"
                  :key="term.id"
                  class="term-row min-h-14 items-center px-4 py-2.75 text-sm"
                >
                  <div class="min-w-0 wrap-break-word font-semibold">
                    <textarea
                      v-if="editingTermId === term.id"
                      v-model="termEditFront"
                      aria-label="Term"
                      rows="2"
                      class="term-edit-input"
                      :disabled="termEditBusy"
                      @keydown.esc.stop="cancelTermEdit"
                    />
                    <MarkdownRenderer
                      v-else
                      :markdown="term.front"
                      variant="compact"
                    />
                  </div>
                  <div
                    class="min-w-0 wrap-break-word text-muted max-[600px]:col-start-1"
                  >
                    <textarea
                      v-if="editingTermId === term.id"
                      v-model="termEditBack"
                      aria-label="Definition"
                      rows="2"
                      class="term-edit-input"
                      :disabled="termEditBusy"
                      @keydown.esc.stop="cancelTermEdit"
                    />
                    <MarkdownRenderer
                      v-else
                      :markdown="term.back"
                      variant="compact"
                    />
                  </div>
                  <div
                    class="term-actions flex items-center gap-2 max-[600px]:col-start-2 max-[600px]:row-span-2 max-[600px]:row-start-1"
                  >
                    <AppButton
                      v-if="!isPublicSet || canEditPublishedSet"
                      native
                      type="button"
                      class="term-edit-button flex size-8 items-center justify-center disabled:opacity-50"
                      :class="{ 'term-edit-save': editingTermId === term.id }"
                      :aria-label="
                        editingTermId === term.id
                          ? 'Save term'
                          : `Edit ${term.front}`
                      "
                      :title="
                        editingTermId === term.id ? 'Save term' : 'Edit term'
                      "
                      :disabled="
                        termEditBusy ||
                        (editingTermId !== null && editingTermId !== term.id)
                      "
                      @click="
                        editingTermId === term.id
                          ? saveTermEdit()
                          : beginTermEdit(term)
                      "
                    >
                      <Check
                        v-if="editingTermId === term.id"
                        :size="19"
                        aria-hidden="true"
                      />
                      <Pencil v-else :size="19" aria-hidden="true" />
                    </AppButton>
                    <TermBookmark
                      :saved="starredTermIds.has(term.id as Uuid)"
                      :disabled="starBusy"
                      @toggle="toggleTermStar(term.id as Uuid)"
                    />
                  </div>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>

    <ShareSetDialog
      :open="isExportOpen"
      :set="set"
      :public-set="isPublicSet"
      :allow-copying="publishedSet?.allow_copying ?? true"
      @close="closeExport"
    />
  </main>
</template>

<script setup lang="ts">
import type { Uuid } from "~/src/composables/db/types"
import Check from "@lucide/vue/dist/esm/icons/check.mjs"
import Pencil from "@lucide/vue/dist/esm/icons/pencil.mjs"
import Flag from "@lucide/vue/dist/esm/icons/flag.mjs"
import Share2 from "@lucide/vue/dist/esm/icons/share-2.mjs"
import MarkdownRenderer from "~/components/content/MarkdownRenderer.vue"
import { useSetViewer, type SetViewerProps } from "~/src/composables/use-set-viewer"

const props = defineProps<SetViewerProps>()
const headerActions = ref<HTMLElement | null>(null)
const {
  aiError,
  aiErrorOpen,
  backFromFullscreen,
  beginTermEdit,
  busy,
  canEditPublishedSet,
  cancelTermEdit,
  chatView,
  closeAiError,
  closeExport,
  editingTermId,
  filteredTerms,
  flashcardsView,
  fullscreen,
  isExportOpen,
  isPublicSet,
  learnView,
  linkedFolder,
  linkedFolderBusy,
  linkedFolderName,
  linkedFolderStatusClass,
  linkedFolderStatusLabel,
  loadError,
  masteryGroups,
  matchView,
  mode,
  openExport,
  openSetPage,
  publicSetReportable,
  publishedSet,
  retryAiRequest,
  route,
  router,
  saveTermEdit,
  selectTermsFilter,
  set,
  starBusy,
  starredTermIds,
  studyModes,
  syncLinkedFolderNow,
  t,
  termEditBack,
  termEditBusy,
  termEditError,
  termEditFront,
  termStudyGroupCounts,
  termsFilter,
  termsFilterButtonEl,
  termsFilterMenuOpen,
  termsFilterMenuRoot,
  termsFilterOptions,
  toggleTermStar,
  translateAppGeneratedText,
  unlinkCurrentFolder,
} = useSetViewer(props)
</script>

<style scoped>
.set-layout {
  padding: 8px 236px 40px 8px;
  color: var(--ui-text);
}
.terms-list {
  border-radius: 12px;
}
.term-edit-input {
  display: block;
  width: 100%;
  min-width: 0;
  resize: vertical;
  border: 1px solid var(--ui-border);
  border-radius: 8px;
  background: var(--ui-bg);
  color: var(--ui-text);
  padding: 8px;
  font-weight: 400;
}
.term-edit-button {
  background: transparent;
  color: var(--ui-text-muted);
}
.term-edit-button:hover {
  background: transparent;
  color: var(--ui-text);
}
.term-edit-save {
  background: var(--tracer-button-primary);
  color: var(--tracer-button-primary-text);
}
.term-edit-save:hover {
  background: var(--tracer-button-primary-hover);
  color: var(--tracer-button-primary-text);
}
.term-row {
  display: grid;
  grid-template-columns: minmax(130px, 235px) minmax(0, 1fr) auto;
  gap: 18px;
  line-height: 19px;
}
.term-row + .term-row {
  border-top: 1px solid var(--ui-border);
}
.study-modes {
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 7px;
  border-radius: 14px;
  background: var(--ui-bg-muted);
}
.mode {
  display: flex;
  gap: 10px;
  border-radius: 12px;
}
.mode:disabled {
  opacity: 1;
}
.mode:hover {
  background: var(--ui-bg-elevated);
}
.mode.active,
.mode.active:hover {
  background: color-mix(in srgb, var(--study-mode-fill) 55%, var(--ui-bg));
  color: var(--study-mode-text);
}
.mode-icon {
  display: flex;
  flex: 0 0 34px;
  border-radius: 9px;
  background: var(--study-mode-fill);
  color: var(--study-mode-text);
}
.study-mode-switcher {
  display: none;
  --button-font-weight: var(--font-weight-medium);
}
.mastery-filters {
  display: flex;
  gap: 2px;
  overflow-x: auto;
}
.mastery-filters button {
  --app-button-radius: 3px;
  flex: 0 0 auto;
  padding: 10px clamp(8px, 2vw, 20px);
  font-size: 0.875rem;
  white-space: nowrap;
}
.mastery-filters button:first-child {
  --app-button-radius: 12px 3px 3px 12px;
}
.mastery-filters button:last-child {
  --app-button-radius: 3px 12px 12px 3px;
}
.mastery-filter--learning {
  background: var(--tracer-learning-bg);
  color: var(--tracer-learning-text);
}
.mastery-filter--improving {
  background: var(--tracer-improving-bg);
  color: var(--tracer-improving-text);
}
.mastery-filter--mastered {
  background: var(--tracer-mastered-bg);
  color: var(--tracer-mastered-text);
}
.mastery-filters button:is([aria-pressed="true"], :focus-visible) {
  box-shadow: inset 0 0 0 2px currentColor;
  outline: none;
}
@media (max-width: 1000px) {
  .set-layout {
    padding-inline: 0;
  }

  .study-modes {
    display: none;
  }
  .study-mode-switcher {
    display: flex;
  }
}
@media (max-width: 600px) {
  .term-row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 6px 12px;
  }
}
</style>

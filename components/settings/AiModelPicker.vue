<template>
  <BaseModal
      :open="open"
      :title="'Add AI model'"
      panel-class="max-w-2xl"
      :close-label="t('common.close')"
      @close="emit('close')"
  >
      <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
              <p
                  class="mt-1 text-sm text-slate-600 dark:text-slate-300"
              >
                  Choose a provider, then select a model.
              </p>
              <p
                  class="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                  ↑/↓ · Enter · Esc
              </p>
          </div>
          <div class="shrink-0 flex gap-2">
              <AppButton color="secondary"
                  type="button"

                  @click="emit('close')"
               size="md">
                  {{ t("common.cancel") }}
              </AppButton>
              <AppButton
                  type="button"
                  :disabled="modelPickerEnterDisabled"
                  @click="onModelPickerEnter"
              >
                  {{ t("common.enter") }}
              </AppButton>
          </div>
      </div>
      <div class="mt-4">
          <label class="sr-only" for="model-picker-search">{{
              t("nav.search")
          }}</label>
          <UInput
              id="model-picker-search"
              ref="modelPickerSearchEl"
              v-model="modelPickerQuery"
              type="search"
              autocomplete="off"
              :placeholder="`${t('nav.search')} · ${modelPickerStep === 'providers' ? t('settings.providers') : t('settings.defaultModel')}`"
              class="w-full"
          />
      </div>
      <div class="mt-4">
          <div
              class="flex flex-wrap items-center justify-between gap-3"
          >
              <p
                  class="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                  <span v-if="modelPickerStep === 'providers'">{{
                      t("settings.providers")
                  }}</span>
                  <span v-else
                      >{{ t("settings.models") }} ·
                      {{ activeProviderLabel }}</span
                  >
              </p>
              <AppButton ui
                  v-if="modelPickerStep === 'models'"
                  type="button"
                  class="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50"
                  @click="backToProviders"
              >
                  ← {{ t("settings.backToProviders") }}
              </AppButton>
          </div>
          <ul
              class="mt-3 max-h-72 overflow-auto rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
              :aria-label="
                  modelPickerStep === 'providers'
                      ? 'Providers'
                      : 'Models'
              "
          >
              <li
                  v-for="(item, idx) in modelPickerItems"
                  :key="item.key"
              >
                  <AppButton ui
                      type="button"
                      class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:outline-none dark:hover:bg-slate-900"
                      :class="
                          idx === modelPickerHighlightedIndex
                              ? 'bg-slate-50 dark:bg-slate-900'
                              : ''
                      "
                      @click="onModelPickerClick(item)"
                      @mousemove="modelPickerHighlightedIndex = idx"
                  >
                      <span class="min-w-0">
                          <span
                              class="block truncate font-medium text-slate-900 dark:text-slate-50"
                          >
                              {{ item.label }}
                          </span>
                          <span
                              v-if="item.hint"
                              class="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400"
                          >
                              {{ item.hint }}
                          </span>
                      </span>
                      <span
                          class="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400"
                      >
                          {{ item.actionLabel }}
                      </span>
                  </AppButton>
              </li>
              <li
                  v-if="modelPickerItems.length === 0"
                  class="px-3 py-3 text-sm text-slate-600 dark:text-slate-300"
              >
                  {{ t("nav.noResults") }}
              </li>
          </ul>
      </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/src/composables/language"
import type { AiProviderId as ProviderId } from "~/src/composables/ai/ids"
import type { AiProviderCatalogItem as ProviderOption, AiProviderModelCatalogItem as ModelOption } from "~/src/composables/ai/registry/types"

const props = defineProps<{
  open: boolean
  providers: ProviderOption[]
  models: Record<ProviderId, ModelOption[]>
  providerLabel: (id: string) => string
}>()
const emit = defineEmits<{
  close: []
  select: [id: string]
}>()
const { t } = useAppLanguage()

const modelPickerSearchEl = ref<{ inputRef: HTMLInputElement } | null>(null)
const modelPickerStep = ref<'providers' | 'models'>('providers')
const modelPickerQuery = ref('')
const activeProviderId = ref<ProviderId | null>(null)
const modelPickerHighlightedIndex = ref(0)

const activeProviderLabel = computed(() => {
  const id = activeProviderId.value
  if (!id) return ''
  return props.providerLabel(id)
})

type ModelPickerItem = {
  key: string
  label: string
  hint: string | null
  actionLabel: string
  kind: 'provider' | 'model'
  providerId?: ProviderId
  modelId?: string
}

function normalizeQuery(q: string) {
  return q.trim().toLowerCase()
}

const modelPickerItems = computed<ModelPickerItem[]>(() => {
  const q = normalizeQuery(modelPickerQuery.value)

  if (modelPickerStep.value === 'providers') {
    const providers = props.providers.filter((p) => {
      if (!q) return true
      return (
        p.label.toLowerCase().includes(q) ||
        p.id.includes(q) ||
        p.hint.toLowerCase().includes(q)
      )
    })

    return providers.map((p) => ({
      key: `provider:${p.id}`,
      label: props.providerLabel(p.id),
      hint: p.id === 'openai_compat' ? t('settings.advanced') : p.hint,
      actionLabel: t('common.choose'),
      kind: 'provider',
      providerId: p.id
    }))
  }

  const providerId = activeProviderId.value
  if (!providerId) return []
  const models = props.models[providerId]
  const filtered = models.filter((m) => {
    if (!q) return true
    return (
      m.label.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      (m.hint ?? '').toLowerCase().includes(q)
    )
  })

  return filtered.map((m) => ({
    key: `model:${providerId}:${m.id}`,
    label: m.id === 'configured' ? t('settings.configured') : m.label,
    hint: m.id === 'configured' ? t('settings.advanced') : (m.hint ?? null),
    actionLabel: t('common.select'),
    kind: 'model',
    providerId,
    modelId: m.id
  }))
})

watch(
  () => modelPickerItems.value.length,
  () => {
    modelPickerHighlightedIndex.value = 0
  }
)

const modelPickerEnterDisabled = computed(() => modelPickerItems.value.length === 0)

function backToProviders() {
  modelPickerStep.value = 'providers'
  modelPickerQuery.value = ''
  activeProviderId.value = null
  modelPickerHighlightedIndex.value = 0
  nextTick(() => modelPickerSearchEl.value?.inputRef?.focus())
}

function clampIndex(next: number) {
  const total = modelPickerItems.value.length
  if (total <= 0) return 0
  return Math.min(Math.max(next, 0), total - 1)
}

function moveHighlight(delta: number) {
  modelPickerHighlightedIndex.value = clampIndex(modelPickerHighlightedIndex.value + delta)
}

function onModelPickerKeydown(e: KeyboardEvent) {
  if (!props.open) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    moveHighlight(1)
    return
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    moveHighlight(-1)
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    onModelPickerEnter()
    return
  }
}

function onModelPickerClick(item: ModelPickerItem) {
  if (item.kind === 'provider' && item.providerId) {
    activeProviderId.value = item.providerId
    modelPickerStep.value = 'models'
    modelPickerQuery.value = ''
    modelPickerHighlightedIndex.value = 0
    nextTick(() => modelPickerSearchEl.value?.inputRef?.focus())
    return
  }

  if (item.kind === 'model' && item.providerId && item.modelId) {
    emit('select', `${item.providerId}:${item.modelId}`)
  }
}

function onModelPickerEnter() {
  const idx = modelPickerHighlightedIndex.value
  const item = modelPickerItems.value[idx]
  if (!item) return
  onModelPickerClick(item)
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    modelPickerStep.value = 'providers'
    modelPickerQuery.value = ''
    activeProviderId.value = null
    modelPickerHighlightedIndex.value = 0
    nextTick(() => modelPickerSearchEl.value?.inputRef?.focus())
  }
)
</script>

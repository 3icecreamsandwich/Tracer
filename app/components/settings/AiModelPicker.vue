<template>
  <BaseModal
      :open="open"
      :title="'Add AI model'"
      panel-class="max-w-2xl"
      :close-label="t('common.close')"
      @close="emit('close')"
  >
      <div>
          <label class="sr-only" for="model-picker-search">{{
              t("nav.search")
          }}</label>
          <UInput
              id="model-picker-search"
              ref="modelPickerSearchEl"
              v-model="modelPickerQuery"
              type="search"
              autocomplete="off"
              @keydown="onModelPickerKeydown"
              placeholder="Search for models..."
              class="w-full"
          />
      </div>
      <div class="mt-4">
          <div
              class="flex flex-wrap items-center justify-between gap-3"
          >
              <AppButton ui
                  v-if="modelPickerStep === 'models' && !modelPickerQuery.trim()"
                  type="button"
                  class="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50"
                  @click="backToProviders"
              >
                  <ArrowLeft :size="16" /> {{ t("settings.backToProviders") }}
              </AppButton>
          </div>
          <ul ref="choices"
              class="mt-3 divide-y divide-default max-h-[42dvh] overflow-auto rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
              :aria-label="
                  showProviders
                      ? 'Providers'
                      : 'Models'
              "
          >
              <li
                  v-for="(item, idx) in modelPickerItems"
                  :key="item.key"
              >
                  <button
                      type="button"
                      class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-muted focus-visible:ring-inset"
                      :class="
                          idx === modelPickerHighlightedIndex
                              ? 'bg-muted'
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
                          <ChevronRight v-if="showProviders" :size="17" /><template v-else>{{ item.actionLabel }}</template>
                      </span>
                  </button>
              </li>
              <li
                  v-if="modelPickerItems.length === 0"
                  class="px-3 py-3 text-sm text-slate-600 dark:text-slate-300"
              >
                  {{ t("nav.noResults") }}
              </li>
          </ul>
      </div>
      <div class="mt-5 flex justify-end gap-2">
          <AppButton color="secondary" @click="emit('close')">{{ t('common.cancel') }}</AppButton>
          <AppButton :disabled="modelPickerEnterDisabled" @click="onModelPickerEnter">{{ showProviders ? 'Next' : 'Add model' }}</AppButton>
      </div>
  </BaseModal>
</template>

<script setup lang="ts">
import ChevronRight from "@lucide/vue/dist/esm/icons/chevron-right.mjs"
import ArrowLeft from "@lucide/vue/dist/esm/icons/arrow-left.mjs"
import { useAppLanguage } from "~/composables/language"
import type { AiProviderId as ProviderId } from "~/composables/ai/ids"
import type { AiProviderCatalogItem as ProviderOption, AiProviderModelCatalogItem as ModelOption } from "~/composables/ai/registry/types"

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

const showProviders = computed(() => modelPickerStep.value === 'providers' && !modelPickerQuery.value.trim())
const modelPickerItems = computed<ModelPickerItem[]>(() => {
  const q = normalizeQuery(modelPickerQuery.value)

  if (showProviders.value) {
    const providers = props.providers
    return providers.map((p) => ({
      key: `provider:${p.id}`,
      label: props.providerLabel(p.id),
      hint: p.id === 'openai_compat' ? t('settings.advanced') : p.hint,
      actionLabel: t('common.choose'),
      kind: 'provider',
      providerId: p.id
    }))
  }

  return props.providers.flatMap(({ id }) => {
    if (!q && id !== activeProviderId.value) return []
    return props.models[id]
      .filter(m => !q || normalizeQuery(m.label).includes(q) || normalizeQuery(m.id).includes(q))
      .map(m => ({
        key: `model:${id}:${m.id}`,
        label: m.id === 'configured' ? t('settings.configured') : m.label,
        hint: q ? props.providerLabel(id) : (m.hint ?? null),
        actionLabel: t('common.select'),
        kind: 'model' as const,
        providerId: id,
        modelId: m.id
      }))
  })
})

watch(
  () => modelPickerItems.value,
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

const choices = ref<HTMLUListElement | null>(null)
function moveHighlight(delta: number) {
  modelPickerHighlightedIndex.value = clampIndex(modelPickerHighlightedIndex.value + delta)
  choices.value?.children[modelPickerHighlightedIndex.value]?.scrollIntoView({ block: "nearest" })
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

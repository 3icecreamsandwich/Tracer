<template>
    <BaseModal
      :open="open"
      :title="source ? 'Import from ' + source : 'Import cards'"
      title-class="text-3xl font-semibold"
      panel-class="max-w-2xl"
      :close-label="t('common.close')"
      @close="open = false"
    >
      <div class="mt-3">
        <p v-if="source" class="mb-3 text-sm text-muted">Paste your {{ source }} text export with a tab between the front and back and one card per line. Set links aren’t supported.</p>
        <label class="sr-only" for="import-cards">{{ t('create.cards') }} · {{ t('common.import') }}</label>
        <UTextarea
          id="import-cards"
          ref="importTextareaEl"
          v-model="importText" @update:model-value="importError = null"
          :rows="10"
          :placeholder="'term\tdefinition\nterm\tdefinition'"
          class="w-full"
        />
      </div>
      <p v-if="importError" class="mt-3 text-sm text-red-700 dark:text-red-300">
        {{ importError }}
      </p>
      <div v-else-if="importPreview" class="mt-3 rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <p class="font-medium text-slate-900 dark:text-white">{{ importPreview.rows.length }} card{{ importPreview.rows.length === 1 ? '' : 's' }} ready to import</p>
        <ul class="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
          <li v-for="row in importPreview.rows.slice(0, 3)" :key="`${row.front}\u0000${row.back}`" class="truncate">
            <span class="font-medium">{{ row.front }}</span><span aria-hidden="true"> — </span>{{ row.back }}
          </li>
        </ul>
      </div>
      <div class="mt-4 flex flex-wrap gap-2">
        <AppButton ui
          type="button"
          class="inline-flex items-center bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
          :disabled="busy || !importText.trim()"
          @click="importFromText"
        >
          {{ t('common.import') }} {{ t('create.cards') }}
        </AppButton>
      </div>
    </BaseModal>
</template>

<script setup lang="ts">
import { parseTermsDelimited, type TermInput } from '~/composables/db/validators'
import { useAppLanguage } from '~/composables/language'
import { toErrorMessage } from '~/utils/error-message'

const props = defineProps<{ source?: string, busy?: boolean }>()
const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ import: [rows: TermInput[]] }>()
const { t } = useAppLanguage()
const importTextareaEl = ref<{ textareaRef: HTMLTextAreaElement } | null>(null)
watch(open, async value => {
  importError.value = null
  if (value) {
    await nextTick()
    importTextareaEl.value?.textareaRef?.focus()
  }
})
watch(() => props.source, () => { importText.value = '' })
const importText = ref('')
function parseImport(raw: string) {
  if (/^https?:\/\/\S+$/i.test(raw.trim())) throw new Error('Paste the exported cards instead of a link.')
  const text = props.source === 'Anki' ? raw.replace(/^#(?:separator|html|tags column|columns|notetype column|deck column|guid column):.*$/gmi, '') : raw
  return parseTermsDelimited(text, { delimiter: 'auto' })
}
const importError = ref<string | null>(null)

const importPreview = computed(() => {
  const raw = importText.value.trim()
  if (!raw) return null
  try {
    return { rows: parseImport(raw) }
  } catch {
    return null
  }
})

function importFromText() {
  try {
    emit('import', parseImport(importText.value))
    importText.value = ''
    open.value = false
  } catch (e) {
    importError.value = toErrorMessage(e, 'Failed to import cards.')
  }
}
</script>

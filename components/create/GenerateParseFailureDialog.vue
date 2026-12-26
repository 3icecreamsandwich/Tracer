<template>
  <BaseModal
    :open="open"
    :title="(t('create.files')) + &quot;·&quot; + (t('common.invalid'))"
    panel-class="max-w-lg"
    :close-label="t('common.close')"
    @close="emit('close')"
  >
    <div>
      <p v-if="canContinue" class="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Tracer can continue with the files that were parsed successfully, or abort without generating.
      </p>
      <p v-else class="mt-1 text-sm text-slate-600 dark:text-slate-300">
        None of the selected files produced readable text. Generation was not started.
      </p>
    </div>
    <ul class="mt-4 max-h-64 space-y-2 overflow-auto rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
      <li v-for="failure in failures" :key="failure.id" class="grid gap-1">
        <span class="font-medium text-slate-900 dark:text-slate-50">{{ failure.filename }}</span>
        <span class="text-slate-600 dark:text-slate-300">{{ failure.reason }}</span>
      </li>
    </ul>
    <div class="mt-4 flex flex-wrap justify-end gap-2">
      <AppButton ui
        v-if="canContinue"
        type="button"
        class="inline-flex items-center bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
        :disabled="busy"
        @click="emit('continue')"
      >
        {{ t('common.continue') }}
      </AppButton>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/src/composables/language"
import type { FailedGenerateSource } from "~/src/composables/generate/source-extraction"

defineProps<{
  open: boolean
  failures: FailedGenerateSource[]
  canContinue: boolean
  busy: boolean
}>()
const emit = defineEmits<{ close: []; continue: [] }>()
const { t } = useAppLanguage()
</script>

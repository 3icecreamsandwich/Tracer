<template>
  <section
    v-if="busy || response"
    class="rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950"
    :aria-label="t('factCheck.title')"
  >
    <div>
      <p class="text-xl font-semibold text-slate-900 dark:text-slate-50">
        {{ t('factCheck.title') }}
      </p>
    </div>

    <div
      class="mt-4 max-h-[420px] overflow-y-auto rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50"
      role="log"
      aria-live="polite"
    >
      <div class="flex justify-start">
        <div
          class="max-w-[85%] rounded-[var(--tracer-radius-surface)] px-3 py-2"
          :class="busy && !response
            ? ''
            : 'border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-700 dark:bg-slate-900'"
        >
          <LoadingSpinner
            v-if="busy && !response"
            :label="t('factCheck.loading')"
            :show-label="false"
          />
          <MarkdownRenderer v-else :markdown="renderedResponse" variant="compact" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import MarkdownRenderer from '~/components/content/MarkdownRenderer.vue'
import { useAppLanguage } from '~/src/composables/language'

const props = defineProps<{ busy: boolean; response: string }>()

const { t } = useAppLanguage()

// Preserve the prompt's one-suggestion-per-line format as visible Markdown line breaks.
const renderedResponse = computed(() => props.response.replace(/\n/g, '  \n'))
</script>

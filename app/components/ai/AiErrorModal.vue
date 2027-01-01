<template>
  <AppDialog seamless :open="open" :title="error?.title ?? 'Something went wrong'" :description="error?.message" :close-label="t('common.close')" @close="$emit('close')">
      <div class="flex flex-wrap justify-end gap-2">
        <AppButton v-if="settingsHref" color="secondary" @click="$emit('close')">{{ t('common.cancel') }}</AppButton>
        <AppButton ui variant="solid"
          v-if="settingsHref"
          :to="settingsHref"
          class=""
          @click="$emit('close')"
        >
          {{ t('nav.settings') }}
        </AppButton>

        <AppButton ui
          v-if="showRetry"
          type="button"

          @click="$emit('retry')"
         size="md">
          {{ t('common.retry') }}
        </AppButton>
      </div>
  </AppDialog>
</template>

<script setup lang="ts">
import type { AiErrorUx } from '~/composables/ai/ux-errors'
import { aiErrorSettingsReason } from '~/composables/ai/ux-errors'
import { useAppLanguage } from '~/composables/language'

const { t } = useAppLanguage()

const props = defineProps<{ open: boolean; error: AiErrorUx | null; from?: string; showRetry?: boolean }>()

defineEmits<{ (e: 'close'): void; (e: 'retry'): void }>()

const settingsHref = computed(() => {
  const err = props.error
  if (!props.open || !err) return null
  if (!err.showGoToSettings) return null
  const reason = aiErrorSettingsReason(err.key)
  if (!reason) return '/settings'
  const from = props.from?.trim() ? props.from!.trim() : undefined
  return { path: '/settings', query: { reason, ...(from ? { from } : {}) } }
})

const showRetry = computed(() => {
  if (!props.open) return false
  if (!props.showRetry) return false
  const key = props.error?.key
  if (!key) return false
  return key !== 'missing_default_model' && key !== 'missing_credentials' && key !== 'oauth_not_authenticated'
})
</script>

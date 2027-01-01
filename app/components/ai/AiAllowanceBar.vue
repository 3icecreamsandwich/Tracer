<template>
    <div class="mt-4 space-y-2">
      <div class="flex items-center justify-between gap-3 text-xs text-muted"><span>{{ t('ai.monthlyAllowance') }}</span><span>{{ allowance ? `${remaining} / ${allowance.limit}` : t('ai.unavailable') }}</span></div>
      <UProgress :get-value-label="() => t('ai.monthlyAllowance')" :get-value-text="() => allowance ? t('ai.remaining', { remaining, limit: allowance.limit, date: resetDate }) : t('ai.allowanceUnavailable')" :model-value="remaining" :max="allowance?.limit || 65" color="primary" size="sm" :class="{ 'opacity-40': !allowance }" />
    </div>
</template>
<script setup lang="ts">
import type { BuiltinUsage } from '~/composables/ai/builtin/types'
import { useAppLanguage } from '~/composables/language'
defineProps<{ allowance: BuiltinUsage | null; remaining: number; resetDate: string }>()
const { t } = useAppLanguage()
</script>

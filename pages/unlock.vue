<template>
  <main>
    <div class="tracer-page mx-auto max-w-md p-8">
      <h1 class="tracer-page-title">{{ t('auth.unlockTitle') }}</h1>

      <form class="mt-6 space-y-4" @submit.prevent="onUnlock">
        <div>
          <label class="block text-sm font-medium">{{ t('auth.password') }}</label>
          <UInput
            v-model="password"
            type="password"
            autocomplete="current-password"
            class="w-full mt-1"
          />
        </div>

        <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>

        <AppButton ui
          type="submit"
          class="w-full bg-slate-900 px-4 py-2 text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          :disabled="busy"
        >
          <LoadingSpinner v-if="busy" size="sm" />
          <template v-else>{{ t('auth.unlock') }}</template>
        </AppButton>
      </form>

      <AppButton ui
        class="mt-6 w-full border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
        :disabled="busy"
        @click="openResetConfirmation"
      >
        {{ t('settings.resetTracer') }}
      </AppButton>
    </div>

    <ResetTracerDialog
      :open="showResetConfirmation"
      :busy="busy"
      :error="resetError"
      @cancel="closeResetConfirmation"
      @confirm="onConfirmReset"
    />
  </main>
</template>

<script setup lang="ts">
import { toErrorMessage } from '~/src/utils/error-message'
definePageMeta({ hideNavbar: true })

import { lockResetTracer, lockUnlock } from '../src/composables/lock'
import { useLockSession } from '../src/composables/lock-session'
import { useAppLanguage } from '../src/composables/language'

const router = useRouter()
const { markLocked, markUnlocked } = useLockSession()
const { t } = useAppLanguage()

const password = ref('')
const error = ref<string | null>(null)
const resetError = ref<string | null>(null)
const busy = ref(false)
const showResetConfirmation = ref(false)

async function onUnlock() {
  error.value = null
  busy.value = true
  try {
    await lockUnlock(password.value)
    markUnlocked()
    await router.replace('/')
  } catch (e: unknown) {
    markLocked()
    error.value = toErrorMessage(e, 'Failed to unlock')
  } finally {
    busy.value = false
  }
}

function openResetConfirmation() {
  resetError.value = null
  showResetConfirmation.value = true
}

function closeResetConfirmation() {
  if (busy.value) return
  showResetConfirmation.value = false
  resetError.value = null
}

async function onConfirmReset() {
  resetError.value = null
  busy.value = true
  try {
    await lockResetTracer()
    markLocked()
    await router.replace('/first-run')
  } catch (e: unknown) {
    resetError.value = toErrorMessage(e, 'Failed to reset')
  } finally {
    busy.value = false
  }
}
</script>

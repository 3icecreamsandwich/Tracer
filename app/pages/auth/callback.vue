<template>
  <main class="tracer-page mx-auto max-w-md px-5 py-16">
    <PasswordChangeForm v-if="recovery" recovery @saved="finishRecovery" />
    <template v-else>
      <h1 class="tracer-page-title">{{ t('auth.firstRunTitle') }}</h1>
      <p v-if="error" class="mt-4 text-sm text-red-700 dark:text-red-300" role="alert">{{ error }}</p>
      <LoadingSpinner v-else screen />
      <NuxtLink v-if="error" to="/first-run" class="mt-5 inline-block underline">{{ t('auth.signInEmail') }}</NuxtLink>
    </template>
  </main>
</template>
<script setup lang="ts">
import { getSupabaseClient, loadSupabaseRuntimeConfig } from '~/composables/auth/client'
import { appUrl, browserStorageKey } from '~/composables/platform/web'
import { useAppLanguage } from '~/composables/language'
definePageMeta({ hideNavbar: true, hideFloatingChat: true, hideBackButton: true })
const { t } = useAppLanguage()
const error = ref('')
const recovery = ref(false)
async function finishRecovery() {
  // End the recovery session so future edits require the current password.
  try {
    const { error: failure } = await getSupabaseClient().auth.signOut()
    if (failure) throw failure
    location.replace(appUrl('first-run'))
  } catch {
    recovery.value = false
    error.value = 'Password updated, but sign-out failed. Please sign out in Settings.'
  }
}

function finishSignIn() {
  sessionStorage.setItem(browserStorageKey('complete-signin'), '1')
  location.replace(appUrl('first-run'))
}
onMounted(async () => {
  try {
    const params = new URLSearchParams(location.search)
    history.replaceState(null, '', appUrl('auth/callback'))
    const code = params.get('code')
    if (params.has('error') || !code) throw new Error('This link is invalid or expired. Request a fresh link.')
    if (!await loadSupabaseRuntimeConfig()) throw new Error(t('auth.notConfigured'))
    const { data, error: exchangeError } = await getSupabaseClient().auth.exchangeCodeForSession(code)
    if (exchangeError || !data.session) throw new Error('This link could not be verified. Request a fresh link and open it in the same browser.')
    if ('redirectType' in data && data.redirectType === 'recovery') {
      recovery.value = true
      return
    }
    finishSignIn()
  } catch (input) { error.value = input instanceof Error ? input.message : t('auth.errorUnknown') }
})
</script>

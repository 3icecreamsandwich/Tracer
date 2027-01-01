<template>
  <form class="w-full max-w-md space-y-4" @submit.prevent="save">
    <h2 class="text-xl font-bold">{{ recovery ? 'Reset password' : 'Change password' }}</h2>
    <template v-if="!saved">
      <label v-if="!recovery" class="block text-sm font-semibold">
        Current password
        <UInput v-model="current" type="password" autocomplete="current-password" required class="mt-1 w-full" />
      </label>
      <div class="space-y-1">
        <label for="new-password" class="block text-sm font-semibold">New password</label>
        <UInput id="new-password" v-model="password" type="password" autocomplete="new-password"
          required minlength="8" aria-describedby="password-hint" class="w-full" />
        <p id="password-hint" class="text-sm text-muted">Use at least 8 characters.</p>
      </div>
      <label class="block text-sm font-semibold">
        Confirm new password
        <UInput v-model="confirmation" type="password" autocomplete="new-password" required class="mt-1 w-full" />
      </label>
      <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    </template>
    <p v-else role="status">Password updated.</p>
    <div class="flex gap-2">
      <AppButton v-if="!saved" ui variant="solid" type="submit" :disabled="busy">Save password</AppButton>
      <AppButton v-if="!recovery" color="secondary" type="button" :disabled="busy" @click="emit('cancel')">{{ saved ? 'Done' : 'Cancel' }}</AppButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { getSupabaseClient } from '~/composables/auth/client'

const props = defineProps<{ recovery?: boolean }>()
const emit = defineEmits(['saved', 'cancel'])
const current = ref('')
const password = ref('')
const confirmation = ref('')
const error = ref('')
const busy = ref(false)
const saved = ref(false)

async function save() {
  if (busy.value || saved.value || (!props.recovery && !current.value)) return
  if (password.value.length < 8 || password.value !== confirmation.value) {
    error.value = password.value.length < 8 ? 'Use at least 8 characters.' : 'Passwords do not match.'
    return
  }
  busy.value = true
  error.value = ''
  try {
    const { error: failure } = await getSupabaseClient().auth.updateUser({
      password: password.value,
      ...(props.recovery ? {} : { current_password: current.value }),
    })
    if (failure) {
      error.value = failure.message
      return
    }
    password.value = confirmation.value = ''
    saved.value = true
    emit('saved')
  } catch {
    error.value = 'Unable to update your password. Please try again.'
  } finally {
    current.value = ''
    busy.value = false
  }
}
</script>
